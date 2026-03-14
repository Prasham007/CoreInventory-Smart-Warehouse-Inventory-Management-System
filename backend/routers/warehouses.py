from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from database import get_db
from models import Warehouse, Location, Supplier, User, UserRole
from auth import get_current_user, require_role

# ─── WAREHOUSES ───────────────────────────────────────────────────────────────

warehouses_router = APIRouter(prefix="/api/warehouses", tags=["Warehouses"])


class WarehouseCreate(BaseModel):
    name: str
    code: str
    address: Optional[str] = None


class LocationCreate(BaseModel):
    name: str
    code: Optional[str] = None
    capacity: Optional[float] = None


@warehouses_router.get("")
async def list_warehouses(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    warehouses = db.query(Warehouse).filter(Warehouse.is_active == True).all()
    return [
        {
            "id": w.id, "name": w.name, "code": w.code,
            "address": w.address, "is_active": w.is_active,
            "location_count": len(w.locations),
        }
        for w in warehouses
    ]


@warehouses_router.post("")
async def create_warehouse(
    data: WarehouseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.MANAGER))
):
    existing = db.query(Warehouse).filter(Warehouse.code == data.code.upper()).first()
    if existing:
        raise HTTPException(status_code=400, detail="Warehouse code already exists")

    wh = Warehouse(name=data.name, code=data.code.upper(), address=data.address)
    db.add(wh)
    db.commit()
    db.refresh(wh)
    return {"id": wh.id, "name": wh.name, "code": wh.code}


@warehouses_router.get("/{warehouse_id}/locations")
async def list_locations(
    warehouse_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    locs = db.query(Location).filter(
        Location.warehouse_id == warehouse_id,
        Location.is_active == True
    ).all()
    return [
        {
            "id": l.id, "name": l.name, "code": l.code,
            "capacity": l.capacity, "warehouse_id": l.warehouse_id,
        }
        for l in locs
    ]


@warehouses_router.post("/{warehouse_id}/locations")
async def create_location(
    warehouse_id: int,
    data: LocationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.MANAGER))
):
    wh = db.query(Warehouse).filter(Warehouse.id == warehouse_id).first()
    if not wh:
        raise HTTPException(status_code=404, detail="Warehouse not found")

    loc = Location(
        warehouse_id=warehouse_id,
        name=data.name, code=data.code, capacity=data.capacity
    )
    db.add(loc)
    db.commit()
    db.refresh(loc)
    return {"id": loc.id, "name": loc.name}


@warehouses_router.delete("/{warehouse_id}")
async def deactivate_warehouse(
    warehouse_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.ADMIN))
):
    wh = db.query(Warehouse).filter(Warehouse.id == warehouse_id).first()
    if not wh:
        raise HTTPException(status_code=404, detail="Not found")
    wh.is_active = False
    db.commit()
    return {"message": "Warehouse deactivated"}


# ─── SUPPLIERS ────────────────────────────────────────────────────────────────

suppliers_router = APIRouter(prefix="/api/suppliers", tags=["Suppliers"])


class SupplierCreate(BaseModel):
    name: str
    contact_person: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    lead_time_days: int = 1


@suppliers_router.get("")
async def list_suppliers(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    suppliers = db.query(Supplier).filter(Supplier.is_active == True).all()
    return [
        {
            "id": s.id, "name": s.name, "contact_person": s.contact_person,
            "email": s.email, "phone": s.phone,
            "lead_time_days": s.lead_time_days, "is_active": s.is_active,
        }
        for s in suppliers
    ]


@suppliers_router.post("")
async def create_supplier(
    data: SupplierCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.MANAGER))
):
    supplier = Supplier(
        name=data.name, contact_person=data.contact_person,
        email=data.email, phone=data.phone, address=data.address,
        lead_time_days=data.lead_time_days
    )
    db.add(supplier)
    db.commit()
    db.refresh(supplier)
    return {"id": supplier.id, "name": supplier.name}


@suppliers_router.put("/{supplier_id}")
async def update_supplier(
    supplier_id: int,
    data: SupplierCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.MANAGER))
):
    supplier = db.query(Supplier).filter(Supplier.id == supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Not found")
    for field, value in data.model_dump().items():
        setattr(supplier, field, value)
    db.commit()
    return {"message": "Supplier updated"}


@suppliers_router.delete("/{supplier_id}")
async def delete_supplier(
    supplier_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.ADMIN))
):
    supplier = db.query(Supplier).filter(Supplier.id == supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Not found")
    supplier.is_active = False
    db.commit()
    return {"message": "Supplier removed"}
