from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, desc
from datetime import datetime, timedelta
from typing import Optional
from pydantic import BaseModel
from database import get_db
from models import (
    Delivery, DeliveryLine, Transfer, TransferLine,
    StockAdjustment, AdjustmentLine, StockItem, StockMovement,
    MovementType, DocumentStatus, Product, Warehouse, Receipt, AuditLog
)
from auth import get_current_user
from models import User
from utils.reference import next_reference
from utils.alerts import send_delivery_notifications, check_and_send_low_stock_alert

# ─── DELIVERIES ──────────────────────────────────────────────────────────────

deliveries_router = APIRouter(prefix="/api/deliveries", tags=["Deliveries"])

class DeliveryLineInput(BaseModel):
    product_id: int
    requested_qty: float
    location_id: int | None = None

class DeliveryCreate(BaseModel):
    customer_name: str | None = None
    customer_email: str | None = None
    customer_phone: str | None = None
    warehouse_id: int
    scheduled_date: datetime | None = None
    notes: str | None = None
    lines: list[DeliveryLineInput]


@deliveries_router.get("")
async def list_deliveries(
    status: Optional[str] = None,
    warehouse_id: Optional[int] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Delivery)
    if status:
        query = query.filter(Delivery.status == status)
    if warehouse_id:
        query = query.filter(Delivery.warehouse_id == warehouse_id)
    total = query.count()
    items = query.order_by(Delivery.created_at.desc()).offset((page-1)*limit).limit(limit).all()
    
    result = []
    for d in items:
        result.append({
            "id": d.id, "reference": d.reference,
            "customer_name": d.customer_name, "status": d.status,
            "warehouse_id": d.warehouse_id,
            "scheduled_date": d.scheduled_date, "created_at": d.created_at,
            "line_count": len(d.lines),
        })
    return {"items": result, "total": total}


@deliveries_router.post("")
async def create_delivery(
    data: DeliveryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Validate stock availability
    for line in data.lines:
        stock = db.query(func.sum(StockItem.quantity)).filter(
            StockItem.product_id == line.product_id,
            StockItem.warehouse_id == data.warehouse_id
        ).scalar() or 0
        if stock < line.requested_qty:
            product = db.query(Product).filter(Product.id == line.product_id).first()
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient stock for {product.name if product else line.product_id}. Available: {stock}"
            )
    
    ref = next_reference(db, "DEL", Delivery)
    delivery = Delivery(
        reference=ref, customer_name=data.customer_name,
        customer_email=data.customer_email, customer_phone=data.customer_phone,
        warehouse_id=data.warehouse_id, scheduled_date=data.scheduled_date,
        notes=data.notes, created_by=current_user.id, status=DocumentStatus.DRAFT,
    )
    db.add(delivery)
    db.flush()
    
    for line in data.lines:
        dl = DeliveryLine(
            delivery_id=delivery.id, product_id=line.product_id,
            requested_qty=line.requested_qty, location_id=line.location_id,
        )
        db.add(dl)
    
    db.commit()
    db.refresh(delivery)
    return {"id": delivery.id, "reference": delivery.reference}


@deliveries_router.get("/{delivery_id}")
async def get_delivery(delivery_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    d = db.query(Delivery).filter(Delivery.id == delivery_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Not found")
    return {
        "id": d.id, "reference": d.reference, "customer_name": d.customer_name,
        "customer_email": d.customer_email, "customer_phone": d.customer_phone,
        "warehouse_id": d.warehouse_id, "status": d.status,
        "scheduled_date": d.scheduled_date, "validated_at": d.validated_at,
        "notes": d.notes, "created_at": d.created_at,
        "lines": [{
            "id": l.id, "product_id": l.product_id,
            "product_name": l.product.name if l.product else None,
            "sku": l.product.sku if l.product else None,
            "requested_qty": l.requested_qty, "delivered_qty": l.delivered_qty,
        } for l in d.lines]
    }


@deliveries_router.post("/{delivery_id}/validate")
async def validate_delivery(
    delivery_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    d = db.query(Delivery).filter(Delivery.id == delivery_id).first()
    if not d or d.status == DocumentStatus.DONE:
        raise HTTPException(status_code=400, detail="Invalid or already completed")

    for line in d.lines:
        line.delivered_qty = line.requested_qty
        stock = db.query(StockItem).filter(
            StockItem.product_id == line.product_id,
            StockItem.warehouse_id == d.warehouse_id
        ).first()
        if stock:
            before = stock.quantity
            stock.quantity -= line.requested_qty
            if stock.quantity < 0:
                stock.quantity = 0
            movement = StockMovement(
                movement_type=MovementType.DELIVERY,
                reference_id=d.id, reference_code=d.reference,
                product_id=line.product_id, warehouse_id=d.warehouse_id,
                quantity_change=-line.requested_qty, quantity_before=before,
                quantity_after=stock.quantity, performed_by=current_user.id,
            )
            db.add(movement)

    d.status = DocumentStatus.DONE
    d.validated_at = datetime.utcnow()
    d.validated_by = current_user.id

    # Audit log
    log = AuditLog(
        user_id=current_user.id,
        action="VALIDATE_DELIVERY",
        entity_type="delivery",
        entity_id=d.id,
        details={"reference": d.reference, "customer": d.customer_name}
    )
    db.add(log)
    db.commit()

    # Background: send customer email + WhatsApp + trigger low stock checks
    background_tasks.add_task(send_delivery_notifications, d.id, db)

    return {"message": f"Delivery {d.reference} validated"}


# ─── TRANSFERS ────────────────────────────────────────────────────────────────

transfers_router = APIRouter(prefix="/api/transfers", tags=["Transfers"])

class TransferLineInput(BaseModel):
    product_id: int
    quantity: float

class TransferCreate(BaseModel):
    from_warehouse_id: int
    to_warehouse_id: int
    from_location_id: int | None = None
    to_location_id: int | None = None
    scheduled_date: datetime | None = None
    notes: str | None = None
    lines: list[TransferLineInput]


@transfers_router.get("")
async def list_transfers(
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Transfer)
    if status:
        query = query.filter(Transfer.status == status)
    total = query.count()
    items = query.order_by(Transfer.created_at.desc()).offset((page-1)*limit).limit(limit).all()
    return {"items": [{"id": t.id, "reference": t.reference, "status": t.status,
                       "from_warehouse_id": t.from_warehouse_id, "to_warehouse_id": t.to_warehouse_id,
                       "created_at": t.created_at} for t in items], "total": total}


@transfers_router.post("")
async def create_transfer(
    data: TransferCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if data.from_warehouse_id == data.to_warehouse_id:
        raise HTTPException(status_code=400, detail="Source and destination must be different")
    
    ref = next_reference(db, "TRF", Transfer)
    transfer = Transfer(
        reference=ref, from_warehouse_id=data.from_warehouse_id,
        to_warehouse_id=data.to_warehouse_id, from_location_id=data.from_location_id,
        to_location_id=data.to_location_id, scheduled_date=data.scheduled_date,
        notes=data.notes, created_by=current_user.id, status=DocumentStatus.DRAFT,
    )
    db.add(transfer)
    db.flush()
    for line in data.lines:
        tl = TransferLine(transfer_id=transfer.id, product_id=line.product_id, quantity=line.quantity)
        db.add(tl)
    db.commit()
    return {"id": transfer.id, "reference": transfer.reference}


@transfers_router.post("/{transfer_id}/validate")
async def validate_transfer(
    transfer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    t = db.query(Transfer).filter(Transfer.id == transfer_id).first()
    if not t or t.status == DocumentStatus.DONE:
        raise HTTPException(status_code=400, detail="Invalid or already completed")
    
    for line in t.lines:
        # Decrease from source
        src = db.query(StockItem).filter(
            StockItem.product_id == line.product_id,
            StockItem.warehouse_id == t.from_warehouse_id
        ).first()
        if src:
            src.quantity -= line.quantity
        
        # Increase at destination
        dst = db.query(StockItem).filter(
            StockItem.product_id == line.product_id,
            StockItem.warehouse_id == t.to_warehouse_id
        ).first()
        if not dst:
            dst = StockItem(product_id=line.product_id, warehouse_id=t.to_warehouse_id, quantity=0)
            db.add(dst)
            db.flush()
        dst.quantity += line.quantity
        
        db.add(StockMovement(
            movement_type=MovementType.TRANSFER, reference_id=t.id, reference_code=t.reference,
            product_id=line.product_id, warehouse_id=t.from_warehouse_id,
            quantity_change=-line.quantity, quantity_before=(src.quantity + line.quantity) if src else 0,
            quantity_after=src.quantity if src else 0, performed_by=current_user.id,
        ))
        line.done_qty = line.quantity
    
    t.status = DocumentStatus.DONE
    t.validated_at = datetime.utcnow()
    t.validated_by = current_user.id
    db.commit()
    return {"message": f"Transfer {t.reference} completed"}


# ─── ADJUSTMENTS ─────────────────────────────────────────────────────────────

adjustments_router = APIRouter(prefix="/api/adjustments", tags=["Adjustments"])

class AdjLineInput(BaseModel):
    product_id: int
    location_id: int | None = None
    counted_qty: float

class AdjCreate(BaseModel):
    warehouse_id: int
    reason: str | None = None
    lines: list[AdjLineInput]


@adjustments_router.post("")
async def create_adjustment(
    data: AdjCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    ref = next_reference(db, "ADJ", StockAdjustment)
    adj = StockAdjustment(
        reference=ref, warehouse_id=data.warehouse_id, reason=data.reason,
        status=DocumentStatus.DRAFT, created_by=current_user.id,
    )
    db.add(adj)
    db.flush()
    
    for line in data.lines:
        stock = db.query(StockItem).filter(
            StockItem.product_id == line.product_id,
            StockItem.warehouse_id == data.warehouse_id
        ).first()
        recorded = stock.quantity if stock else 0
        diff = line.counted_qty - recorded
        al = AdjustmentLine(
            adjustment_id=adj.id, product_id=line.product_id,
            location_id=line.location_id, recorded_qty=recorded,
            counted_qty=line.counted_qty, difference=diff,
        )
        db.add(al)
    
    db.commit()
    return {"id": adj.id, "reference": adj.reference}


@adjustments_router.post("/{adj_id}/validate")
async def validate_adjustment(
    adj_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    adj = db.query(StockAdjustment).filter(StockAdjustment.id == adj_id).first()
    if not adj or adj.status == DocumentStatus.DONE:
        raise HTTPException(status_code=400, detail="Invalid or already validated")
    
    for line in adj.lines:
        stock = db.query(StockItem).filter(
            StockItem.product_id == line.product_id,
            StockItem.warehouse_id == adj.warehouse_id
        ).first()
        if not stock:
            stock = StockItem(product_id=line.product_id, warehouse_id=adj.warehouse_id, quantity=0)
            db.add(stock)
            db.flush()
        before = stock.quantity
        stock.quantity = line.counted_qty
        db.add(StockMovement(
            movement_type=MovementType.ADJUSTMENT, reference_id=adj.id, reference_code=adj.reference,
            product_id=line.product_id, warehouse_id=adj.warehouse_id,
            quantity_change=line.difference, quantity_before=before,
            quantity_after=line.counted_qty, performed_by=current_user.id,
        ))
    
    adj.status = DocumentStatus.DONE
    adj.validated_at = datetime.utcnow()
    adj.validated_by = current_user.id
    db.commit()
    return {"message": f"Adjustment {adj.reference} validated"}


@adjustments_router.get("")
async def list_adjustments(
    page: int = Query(1, ge=1), limit: int = Query(20),
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
):
    query = db.query(StockAdjustment)
    total = query.count()
    items = query.order_by(StockAdjustment.created_at.desc()).offset((page-1)*limit).limit(limit).all()
    return {"items": [{"id": a.id, "reference": a.reference, "status": a.status,
                       "reason": a.reason, "created_at": a.created_at} for a in items], "total": total}


# ─── MOVE HISTORY ─────────────────────────────────────────────────────────────

history_router = APIRouter(prefix="/api/movements", tags=["Move History"])

@history_router.get("")
async def get_move_history(
    product_id: Optional[int] = None,
    warehouse_id: Optional[int] = None,
    movement_type: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(50),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(StockMovement)
    if product_id:
        query = query.filter(StockMovement.product_id == product_id)
    if warehouse_id:
        query = query.filter(StockMovement.warehouse_id == warehouse_id)
    if movement_type:
        query = query.filter(StockMovement.movement_type == movement_type)
    
    total = query.count()
    items = query.order_by(StockMovement.created_at.desc()).offset((page-1)*limit).limit(limit).all()
    
    return {"items": [{
        "id": m.id, "movement_type": m.movement_type,
        "reference_code": m.reference_code,
        "product_name": m.product.name if m.product else None,
        "product_sku": m.product.sku if m.product else None,
        "warehouse_id": m.warehouse_id,
        "quantity_change": m.quantity_change,
        "quantity_before": m.quantity_before,
        "quantity_after": m.quantity_after,
        "created_at": m.created_at,
    } for m in items], "total": total}


# ─── DASHBOARD ────────────────────────────────────────────────────────────────

dashboard_router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

@dashboard_router.get("")
async def get_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    from models import Product, StockItem, Receipt, Delivery, Transfer

    total_products = db.query(Product).filter(Product.is_active == True).count()

    # Low stock
    products = db.query(Product).filter(Product.is_active == True, Product.min_stock_level > 0).all()
    low_stock_count = 0
    out_of_stock_count = 0
    for p in products:
        stock = db.query(func.sum(StockItem.quantity)).filter(StockItem.product_id == p.id).scalar() or 0
        if stock <= 0:
            out_of_stock_count += 1
        elif stock <= p.min_stock_level:
            low_stock_count += 1

    pending_receipts = db.query(Receipt).filter(Receipt.status.in_(["draft", "waiting", "ready"])).count()
    pending_deliveries = db.query(Delivery).filter(Delivery.status.in_(["draft", "waiting", "ready"])).count()
    pending_transfers = db.query(Transfer).filter(Transfer.status.in_(["draft", "waiting", "ready"])).count()

    # Recent movements (last 10)
    recent = db.query(StockMovement).order_by(StockMovement.created_at.desc()).limit(10).all()
    recent_movements = [{
        "movement_type": m.movement_type, "reference_code": m.reference_code,
        "product_name": m.product.name if m.product else None,
        "quantity_change": m.quantity_change, "created_at": m.created_at,
    } for m in recent]

    return {
        "kpis": {
            "total_products": total_products,
            "low_stock_items": low_stock_count,
            "out_of_stock_items": out_of_stock_count,
            "pending_receipts": pending_receipts,
            "pending_deliveries": pending_deliveries,
            "pending_transfers": pending_transfers,
        },
        "recent_movements": recent_movements,
    }


# ─── ANALYTICS ────────────────────────────────────────────────────────────────

analytics_router = APIRouter(prefix="/api/analytics", tags=["Analytics"])

@analytics_router.get("/stock-movement-chart")
async def stock_movement_chart(
    days: int = Query(30),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    since = datetime.utcnow() - timedelta(days=days)
    movements = db.query(StockMovement).filter(StockMovement.created_at >= since).all()
    
    daily = {}
    for m in movements:
        day = m.created_at.strftime("%Y-%m-%d")
        if day not in daily:
            daily[day] = {"date": day, "incoming": 0, "outgoing": 0}
        if m.quantity_change > 0:
            daily[day]["incoming"] += m.quantity_change
        else:
            daily[day]["outgoing"] += abs(m.quantity_change)
    
    return sorted(daily.values(), key=lambda x: x["date"])


@analytics_router.get("/top-products")
async def top_products(
    limit: int = Query(10),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    from sqlalchemy import text
    rows = db.execute(text("""
        SELECT p.name, p.sku, SUM(ABS(sm.quantity_change)) as total_movement
        FROM stock_movements sm
        JOIN products p ON sm.product_id = p.id
        GROUP BY p.id, p.name, p.sku
        ORDER BY total_movement DESC
        LIMIT :limit
    """), {"limit": limit}).fetchall()
    return [{"name": r[0], "sku": r[1], "total_movement": r[2]} for r in rows]


@analytics_router.get("/warehouse-distribution")
async def warehouse_distribution(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    warehouses = db.query(Warehouse).filter(Warehouse.is_active == True).all()
    result = []
    for w in warehouses:
        total = db.query(func.sum(StockItem.quantity)).filter(StockItem.warehouse_id == w.id).scalar() or 0
        result.append({"warehouse": w.name, "stock": total})
    return result


@analytics_router.get("/heatmap")
async def warehouse_heatmap(
    warehouse_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    from models import Location
    locations = db.query(Location).filter(Location.warehouse_id == warehouse_id).all()
    result = []
    for loc in locations:
        stock = db.query(func.sum(StockItem.quantity)).filter(
            StockItem.location_id == loc.id
        ).scalar() or 0
        capacity = loc.capacity or 100
        utilization = min((stock / capacity) * 100, 100) if capacity > 0 else 0
        result.append({
            "location_id": loc.id,
            "location_name": loc.name,
            "stock": stock,
            "capacity": capacity,
            "utilization_pct": round(utilization, 1),
            "level": "high" if utilization > 70 else ("medium" if utilization > 30 else "low")
        })
    return result


@analytics_router.get("/demand-forecast")
async def demand_forecast(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Simple moving average forecast based on last 30 days outgoing"""
    import numpy as np
    since = datetime.utcnow() - timedelta(days=30)
    movements = db.query(StockMovement).filter(
        StockMovement.product_id == product_id,
        StockMovement.movement_type == MovementType.DELIVERY,
        StockMovement.created_at >= since,
    ).all()
    
    if not movements:
        return {"daily_avg": 0, "forecast_30_days": 0, "suggested_reorder": 0}
    
    total_out = sum(abs(m.quantity_change) for m in movements)
    daily_avg = total_out / 30
    forecast_30 = daily_avg * 30
    
    product = db.query(Product).filter(Product.id == product_id).first()
    current_stock = db.query(func.sum(StockItem.quantity)).filter(
        StockItem.product_id == product_id
    ).scalar() or 0
    
    days_remaining = (current_stock / daily_avg) if daily_avg > 0 else 999
    
    return {
        "product_name": product.name if product else None,
        "daily_avg_usage": round(daily_avg, 2),
        "forecast_30_days": round(forecast_30, 2),
        "current_stock": current_stock,
        "days_remaining": round(days_remaining, 1),
        "suggested_reorder": max(0, round(forecast_30 - current_stock, 2)),
    }
