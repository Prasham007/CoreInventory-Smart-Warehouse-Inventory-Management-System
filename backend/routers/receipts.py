from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional
from datetime import datetime
from pydantic import BaseModel
from database import get_db
from models import Receipt, ReceiptLine, StockItem, StockMovement, MovementType, DocumentStatus, Product, AuditLog
from auth import get_current_user
from models import User
from utils.alerts import check_and_send_low_stock_alert
from utils.email import send_receipt_confirmed_email
from utils.reference import next_reference

router = APIRouter(prefix="/api/receipts", tags=["Receipts"])


class ReceiptLineInput(BaseModel):
    product_id: int
    expected_qty: float
    unit_price: float = 0
    location_id: int | None = None

class ReceiptCreate(BaseModel):
    supplier_id: int | None = None
    warehouse_id: int
    scheduled_date: datetime | None = None
    notes: str | None = None
    lines: list[ReceiptLineInput]

class ReceiptLineReceive(BaseModel):
    line_id: int
    received_qty: float


def serialize_receipt(r: Receipt, db: Session) -> dict:
    return {
        "id": r.id,
        "reference": r.reference,
        "supplier": r.supplier.name if r.supplier else None,
        "supplier_id": r.supplier_id,
        "warehouse_id": r.warehouse_id,
        "status": r.status,
        "scheduled_date": r.scheduled_date,
        "validated_at": r.validated_at,
        "notes": r.notes,
        "created_at": r.created_at,
        "lines": [
            {
                "id": l.id,
                "product_id": l.product_id,
                "product_name": l.product.name if l.product else None,
                "sku": l.product.sku if l.product else None,
                "expected_qty": l.expected_qty,
                "received_qty": l.received_qty,
                "unit_price": l.unit_price,
                "location_id": l.location_id,
            }
            for l in r.lines
        ]
    }


@router.get("")
async def list_receipts(
    status: Optional[str] = None,
    warehouse_id: Optional[int] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Receipt)
    if status:
        query = query.filter(Receipt.status == status)
    if warehouse_id:
        query = query.filter(Receipt.warehouse_id == warehouse_id)
    if search:
        query = query.filter(Receipt.reference.ilike(f"%{search}%"))
    
    total = query.count()
    receipts = query.order_by(Receipt.created_at.desc()).offset((page-1)*limit).limit(limit).all()
    return {"items": [serialize_receipt(r, db) for r in receipts], "total": total}


@router.post("")
async def create_receipt(
    data: ReceiptCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    ref = next_reference(db, "REC", Receipt)
    receipt = Receipt(
        reference=ref,
        supplier_id=data.supplier_id,
        warehouse_id=data.warehouse_id,
        scheduled_date=data.scheduled_date,
        notes=data.notes,
        created_by=current_user.id,
        status=DocumentStatus.DRAFT,
    )
    db.add(receipt)
    db.flush()
    
    for line in data.lines:
        rl = ReceiptLine(
            receipt_id=receipt.id,
            product_id=line.product_id,
            expected_qty=line.expected_qty,
            unit_price=line.unit_price,
            location_id=line.location_id,
        )
        db.add(rl)
    
    db.commit()
    db.refresh(receipt)
    return serialize_receipt(receipt, db)


@router.get("/{receipt_id}")
async def get_receipt(
    receipt_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    receipt = db.query(Receipt).filter(Receipt.id == receipt_id).first()
    if not receipt:
        raise HTTPException(status_code=404, detail="Receipt not found")
    return serialize_receipt(receipt, db)


@router.post("/{receipt_id}/validate")
async def validate_receipt(
    receipt_id: int,
    quantities: list[ReceiptLineReceive],
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    receipt = db.query(Receipt).filter(Receipt.id == receipt_id).first()
    if not receipt:
        raise HTTPException(status_code=404, detail="Receipt not found")
    if receipt.status == DocumentStatus.DONE:
        raise HTTPException(status_code=400, detail="Receipt already validated")
    
    qty_map = {q.line_id: q.received_qty for q in quantities}
    
    for line in receipt.lines:
        received = qty_map.get(line.id, line.expected_qty)
        line.received_qty = received
        
        # Update stock
        stock = db.query(StockItem).filter(
            StockItem.product_id == line.product_id,
            StockItem.warehouse_id == receipt.warehouse_id,
        ).first()
        
        before_qty = stock.quantity if stock else 0
        
        if not stock:
            stock = StockItem(
                product_id=line.product_id,
                warehouse_id=receipt.warehouse_id,
                location_id=line.location_id,
                quantity=0
            )
            db.add(stock)
            db.flush()
        
        stock.quantity += received
        
        # Log movement
        movement = StockMovement(
            movement_type=MovementType.RECEIPT,
            reference_id=receipt.id,
            reference_code=receipt.reference,
            product_id=line.product_id,
            warehouse_id=receipt.warehouse_id,
            location_id=line.location_id,
            quantity_change=received,
            quantity_before=before_qty,
            quantity_after=before_qty + received,
            performed_by=current_user.id,
        )
        db.add(movement)
        
        # Check low stock alert (after receiving - usually fine, but check anyway)
        background_tasks.add_task(check_and_send_low_stock_alert, line.product_id, db)
    
    receipt.status = DocumentStatus.DONE
    receipt.validated_at = datetime.utcnow()
    receipt.validated_by = current_user.id

    # Audit log
    log = AuditLog(
        user_id=current_user.id,
        action="VALIDATE_RECEIPT",
        entity_type="receipt",
        entity_id=receipt.id,
        details={"reference": receipt.reference}
    )
    db.add(log)
    db.commit()

    # Background: notify managers that stock was received
    from models import User
    managers = db.query(User).filter(
        User.role.in_(["admin", "manager"]),
        User.is_active == True
    ).all()
    manager_emails = [u.email for u in managers if u.email]
    background_tasks.add_task(
        send_receipt_confirmed_email,
        manager_emails,
        receipt.supplier.name if receipt.supplier else "Unknown Supplier",
        receipt.reference,
        len(receipt.lines)
    )

    return {"message": f"Receipt {receipt.reference} validated. Stock updated.", "reference": receipt.reference}


@router.delete("/{receipt_id}")
async def cancel_receipt(
    receipt_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    receipt = db.query(Receipt).filter(Receipt.id == receipt_id).first()
    if not receipt:
        raise HTTPException(status_code=404, detail="Not found")
    if receipt.status == DocumentStatus.DONE:
        raise HTTPException(status_code=400, detail="Cannot cancel a validated receipt")
    receipt.status = DocumentStatus.CANCELLED
    db.commit()
    return {"message": "Receipt cancelled"}
