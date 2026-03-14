from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from typing import Optional
from pydantic import BaseModel
from database import get_db
from models import Product, Category, StockItem, Warehouse
from auth import get_current_user, require_role
from models import User, UserRole

router = APIRouter(prefix="/api/products", tags=["Products"])


# ─── SCHEMAS ─────────────────────────────────────────────────────────────────

class ProductCreate(BaseModel):
    name: str
    sku: str
    barcode: str | None = None
    category_id: int | None = None
    unit_of_measure: str = "pcs"
    description: str | None = None
    min_stock_level: float = 0
    reorder_point: float = 0
    reorder_quantity: float = 0
    unit_price: float = 0
    initial_stock: float = 0
    warehouse_id: int | None = None

class ProductUpdate(BaseModel):
    name: str | None = None
    barcode: str | None = None
    category_id: int | None = None
    unit_of_measure: str | None = None
    description: str | None = None
    min_stock_level: float | None = None
    reorder_point: float | None = None
    reorder_quantity: float | None = None
    unit_price: float | None = None

class CategoryCreate(BaseModel):
    name: str
    description: str | None = None


# ─── HELPER ──────────────────────────────────────────────────────────────────

def get_stock_for_product(db: Session, product_id: int) -> float:
    result = db.query(func.sum(StockItem.quantity)).filter(
        StockItem.product_id == product_id
    ).scalar()
    return result or 0.0


# ─── ROUTES ──────────────────────────────────────────────────────────────────

@router.get("")
async def list_products(
    search: Optional[str] = Query(None),
    category_id: Optional[int] = Query(None),
    low_stock: Optional[bool] = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Product).filter(Product.is_active == True)
    
    if search:
        query = query.filter(
            (Product.name.ilike(f"%{search}%")) | 
            (Product.sku.ilike(f"%{search}%")) |
            (Product.barcode.ilike(f"%{search}%"))
        )
    if category_id:
        query = query.filter(Product.category_id == category_id)
    
    total = query.count()
    products = query.offset((page - 1) * limit).limit(limit).all()
    
    result = []
    for p in products:
        stock = get_stock_for_product(db, p.id)
        status = "out_of_stock" if stock <= 0 else ("low_stock" if stock <= p.min_stock_level else "in_stock")
        
        if low_stock is not None:
            if low_stock and status not in ["low_stock", "out_of_stock"]:
                continue
        
        result.append({
            "id": p.id,
            "name": p.name,
            "sku": p.sku,
            "barcode": p.barcode,
            "category": p.category.name if p.category else None,
            "category_id": p.category_id,
            "unit_of_measure": p.unit_of_measure,
            "unit_price": p.unit_price,
            "min_stock_level": p.min_stock_level,
            "reorder_point": p.reorder_point,
            "reorder_quantity": p.reorder_quantity,
            "current_stock": stock,
            "stock_status": status,
            "created_at": p.created_at,
        })
    
    return {"items": result, "total": total, "page": page, "limit": limit}


@router.post("")
async def create_product(
    data: ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.MANAGER))
):
    existing = db.query(Product).filter(Product.sku == data.sku).first()
    if existing:
        raise HTTPException(status_code=400, detail="SKU already exists")
    
    product = Product(
        name=data.name, sku=data.sku, barcode=data.barcode,
        category_id=data.category_id, unit_of_measure=data.unit_of_measure,
        description=data.description, min_stock_level=data.min_stock_level,
        reorder_point=data.reorder_point, reorder_quantity=data.reorder_quantity,
        unit_price=data.unit_price,
    )
    db.add(product)
    db.commit()
    db.refresh(product)
    
    # Create initial stock if provided
    if data.initial_stock > 0 and data.warehouse_id:
        stock = StockItem(
            product_id=product.id,
            warehouse_id=data.warehouse_id,
            quantity=data.initial_stock
        )
        db.add(stock)
        db.commit()
    
    return {"id": product.id, "message": "Product created successfully"}


@router.get("/{product_id}")
async def get_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    product = db.query(Product).filter(Product.id == product_id, Product.is_active == True).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Stock per warehouse
    stock_items = db.query(StockItem).filter(StockItem.product_id == product_id).all()
    stock_by_warehouse = []
    for si in stock_items:
        stock_by_warehouse.append({
            "warehouse_id": si.warehouse_id,
            "warehouse_name": si.warehouse.name if si.warehouse else None,
            "location": si.location.name if si.location else None,
            "quantity": si.quantity,
        })
    
    return {
        "id": product.id, "name": product.name, "sku": product.sku,
        "barcode": product.barcode, "category_id": product.category_id,
        "category": product.category.name if product.category else None,
        "unit_of_measure": product.unit_of_measure,
        "description": product.description,
        "min_stock_level": product.min_stock_level,
        "reorder_point": product.reorder_point,
        "reorder_quantity": product.reorder_quantity,
        "unit_price": product.unit_price,
        "total_stock": get_stock_for_product(db, product_id),
        "stock_by_warehouse": stock_by_warehouse,
        "created_at": product.created_at,
    }


@router.put("/{product_id}")
async def update_product(
    product_id: int,
    data: ProductUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.MANAGER))
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(product, field, value)
    db.commit()
    return {"message": "Product updated"}


@router.delete("/{product_id}")
async def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.ADMIN))
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    product.is_active = False
    db.commit()
    return {"message": "Product deactivated"}


# ─── CATEGORIES ──────────────────────────────────────────────────────────────

@router.get("/categories/all")
async def list_categories(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    cats = db.query(Category).all()
    return [{"id": c.id, "name": c.name, "description": c.description} for c in cats]


@router.post("/categories")
async def create_category(
    data: CategoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.MANAGER))
):
    cat = Category(name=data.name, description=data.description)
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return {"id": cat.id, "name": cat.name}


# ─── REORDER SUGGESTIONS ─────────────────────────────────────────────────────

@router.get("/reorder/suggestions")
async def reorder_suggestions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    products = db.query(Product).filter(Product.is_active == True, Product.reorder_point > 0).all()
    suggestions = []
    for p in products:
        stock = get_stock_for_product(db, p.id)
        if stock <= p.reorder_point:
            suggestions.append({
                "product_id": p.id,
                "product_name": p.name,
                "sku": p.sku,
                "current_stock": stock,
                "reorder_point": p.reorder_point,
                "suggested_order_qty": p.reorder_quantity,
                "unit": p.unit_of_measure,
                "urgency": "critical" if stock <= 0 else "low",
            })
    return suggestions
