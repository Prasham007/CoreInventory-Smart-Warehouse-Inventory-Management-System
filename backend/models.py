from sqlalchemy import (
    Column, Integer, String, Float, Boolean, DateTime, 
    ForeignKey, Text, Enum, JSON
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from database import Base


# ─── ENUMS ───────────────────────────────────────────────────────────────────

class UserRole(str, enum.Enum):
    ADMIN = "admin"
    MANAGER = "manager"
    STAFF = "staff"

class DocumentStatus(str, enum.Enum):
    DRAFT = "draft"
    WAITING = "waiting"
    READY = "ready"
    DONE = "done"
    CANCELLED = "cancelled"

class MovementType(str, enum.Enum):
    RECEIPT = "receipt"
    DELIVERY = "delivery"
    TRANSFER = "transfer"
    ADJUSTMENT = "adjustment"


# ─── USERS ───────────────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    phone = Column(String(20), nullable=True)
    hashed_password = Column(String(255), nullable=False)
    role = Column(Enum(UserRole), default=UserRole.STAFF)
    is_active = Column(Boolean, default=True)
    otp_code = Column(String(6), nullable=True)
    otp_expiry = Column(DateTime, nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, onupdate=func.now())

    audit_logs = relationship("AuditLog", back_populates="user")


# ─── WAREHOUSES & LOCATIONS ──────────────────────────────────────────────────

class Warehouse(Base):
    __tablename__ = "warehouses"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    code = Column(String(20), unique=True, nullable=False)
    address = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())

    locations = relationship("Location", back_populates="warehouse")
    stock_items = relationship("StockItem", back_populates="warehouse")


class Location(Base):
    __tablename__ = "locations"

    id = Column(Integer, primary_key=True, index=True)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False)
    name = Column(String(100), nullable=False)  # Rack A, Shelf B-2
    code = Column(String(30), nullable=True)
    capacity = Column(Float, nullable=True)
    is_active = Column(Boolean, default=True)

    warehouse = relationship("Warehouse", back_populates="locations")
    stock_items = relationship("StockItem", back_populates="location")


# ─── PRODUCTS ────────────────────────────────────────────────────────────────

class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    products = relationship("Product", back_populates="category")


class Supplier(Base):
    __tablename__ = "suppliers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    contact_person = Column(String(100), nullable=True)
    email = Column(String(150), nullable=True)
    phone = Column(String(20), nullable=True)
    address = Column(Text, nullable=True)
    lead_time_days = Column(Integer, default=1)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())

    receipts = relationship("Receipt", back_populates="supplier")


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    sku = Column(String(50), unique=True, nullable=False)
    barcode = Column(String(100), nullable=True)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=True)
    unit_of_measure = Column(String(30), default="pcs")
    description = Column(Text, nullable=True)
    min_stock_level = Column(Float, default=0)   # for low stock alert
    reorder_point = Column(Float, default=0)
    reorder_quantity = Column(Float, default=0)
    unit_price = Column(Float, default=0)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, onupdate=func.now())

    category = relationship("Category", back_populates="products")
    stock_items = relationship("StockItem", back_populates="product")
    movement_lines = relationship("MovementLine", back_populates="product")


class StockItem(Base):
    """Current stock levels per product per location"""
    __tablename__ = "stock_items"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False)
    location_id = Column(Integer, ForeignKey("locations.id"), nullable=True)
    quantity = Column(Float, default=0)
    reserved_quantity = Column(Float, default=0)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    product = relationship("Product", back_populates="stock_items")
    warehouse = relationship("Warehouse", back_populates="stock_items")
    location = relationship("Location", back_populates="stock_items")


# ─── RECEIPTS (INCOMING) ─────────────────────────────────────────────────────

class Receipt(Base):
    __tablename__ = "receipts"

    id = Column(Integer, primary_key=True, index=True)
    reference = Column(String(50), unique=True, nullable=False)  # REC-0001
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=True)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False)
    status = Column(Enum(DocumentStatus), default=DocumentStatus.DRAFT)
    scheduled_date = Column(DateTime, nullable=True)
    validated_at = Column(DateTime, nullable=True)
    validated_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    notes = Column(Text, nullable=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, server_default=func.now())

    supplier = relationship("Supplier", back_populates="receipts")
    lines = relationship("ReceiptLine", back_populates="receipt", cascade="all, delete-orphan")


class ReceiptLine(Base):
    __tablename__ = "receipt_lines"

    id = Column(Integer, primary_key=True, index=True)
    receipt_id = Column(Integer, ForeignKey("receipts.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    expected_qty = Column(Float, default=0)
    received_qty = Column(Float, default=0)
    unit_price = Column(Float, default=0)
    location_id = Column(Integer, ForeignKey("locations.id"), nullable=True)

    receipt = relationship("Receipt", back_populates="lines")
    product = relationship("Product")
    location = relationship("Location")


# ─── DELIVERIES (OUTGOING) ───────────────────────────────────────────────────

class Delivery(Base):
    __tablename__ = "deliveries"

    id = Column(Integer, primary_key=True, index=True)
    reference = Column(String(50), unique=True, nullable=False)  # DEL-0001
    customer_name = Column(String(150), nullable=True)
    customer_email = Column(String(150), nullable=True)
    customer_phone = Column(String(20), nullable=True)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False)
    status = Column(Enum(DocumentStatus), default=DocumentStatus.DRAFT)
    scheduled_date = Column(DateTime, nullable=True)
    picked_at = Column(DateTime, nullable=True)
    packed_at = Column(DateTime, nullable=True)
    validated_at = Column(DateTime, nullable=True)
    validated_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    notes = Column(Text, nullable=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, server_default=func.now())

    lines = relationship("DeliveryLine", back_populates="delivery", cascade="all, delete-orphan")


class DeliveryLine(Base):
    __tablename__ = "delivery_lines"

    id = Column(Integer, primary_key=True, index=True)
    delivery_id = Column(Integer, ForeignKey("deliveries.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    requested_qty = Column(Float, default=0)
    delivered_qty = Column(Float, default=0)
    location_id = Column(Integer, ForeignKey("locations.id"), nullable=True)

    delivery = relationship("Delivery", back_populates="lines")
    product = relationship("Product")
    location = relationship("Location")


# ─── INTERNAL TRANSFERS ───────────────────────────────────────────────────────

class Transfer(Base):
    __tablename__ = "transfers"

    id = Column(Integer, primary_key=True, index=True)
    reference = Column(String(50), unique=True, nullable=False)  # TRF-0001
    from_warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False)
    to_warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False)
    from_location_id = Column(Integer, ForeignKey("locations.id"), nullable=True)
    to_location_id = Column(Integer, ForeignKey("locations.id"), nullable=True)
    status = Column(Enum(DocumentStatus), default=DocumentStatus.DRAFT)
    scheduled_date = Column(DateTime, nullable=True)
    validated_at = Column(DateTime, nullable=True)
    validated_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    notes = Column(Text, nullable=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, server_default=func.now())

    lines = relationship("TransferLine", back_populates="transfer", cascade="all, delete-orphan")


class TransferLine(Base):
    __tablename__ = "transfer_lines"

    id = Column(Integer, primary_key=True, index=True)
    transfer_id = Column(Integer, ForeignKey("transfers.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    quantity = Column(Float, default=0)
    done_qty = Column(Float, default=0)

    transfer = relationship("Transfer", back_populates="lines")
    product = relationship("Product")


# ─── STOCK ADJUSTMENTS ───────────────────────────────────────────────────────

class StockAdjustment(Base):
    __tablename__ = "stock_adjustments"

    id = Column(Integer, primary_key=True, index=True)
    reference = Column(String(50), unique=True, nullable=False)  # ADJ-0001
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False)
    reason = Column(String(200), nullable=True)
    status = Column(Enum(DocumentStatus), default=DocumentStatus.DRAFT)
    validated_at = Column(DateTime, nullable=True)
    validated_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, server_default=func.now())

    lines = relationship("AdjustmentLine", back_populates="adjustment", cascade="all, delete-orphan")


class AdjustmentLine(Base):
    __tablename__ = "adjustment_lines"

    id = Column(Integer, primary_key=True, index=True)
    adjustment_id = Column(Integer, ForeignKey("stock_adjustments.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    location_id = Column(Integer, ForeignKey("locations.id"), nullable=True)
    recorded_qty = Column(Float, default=0)   # system quantity
    counted_qty = Column(Float, default=0)    # physical count
    difference = Column(Float, default=0)     # counted - recorded

    adjustment = relationship("StockAdjustment", back_populates="lines")
    product = relationship("Product")
    location = relationship("Location")


# ─── STOCK LEDGER (MOVE HISTORY) ─────────────────────────────────────────────

class StockMovement(Base):
    """Master ledger — every stock change is logged here"""
    __tablename__ = "stock_movements"

    id = Column(Integer, primary_key=True, index=True)
    movement_type = Column(Enum(MovementType), nullable=False)
    reference_id = Column(Integer, nullable=False)       # receipt/delivery/transfer/adjustment ID
    reference_code = Column(String(50), nullable=False)  # REC-0001 etc
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False)
    location_id = Column(Integer, ForeignKey("locations.id"), nullable=True)
    quantity_change = Column(Float, nullable=False)       # +50 or -20
    quantity_before = Column(Float, nullable=False)
    quantity_after = Column(Float, nullable=False)
    performed_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    product = relationship("Product")


# ─── AUDIT LOG ────────────────────────────────────────────────────────────────

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    action = Column(String(100), nullable=False)   # CREATE_RECEIPT, VALIDATE_DELIVERY etc
    entity_type = Column(String(50), nullable=False)
    entity_id = Column(Integer, nullable=True)
    details = Column(JSON, nullable=True)
    ip_address = Column(String(45), nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    user = relationship("User", back_populates="audit_logs")


# ─── MOVEMENT LINES (for analytics) ─────────────────────────────────────────

class MovementLine(Base):
    """Denormalized for analytics queries"""
    __tablename__ = "movement_lines"

    id = Column(Integer, primary_key=True, index=True)
    movement_type = Column(Enum(MovementType), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False)
    quantity = Column(Float, nullable=False)
    created_at = Column(DateTime, server_default=func.now())

    product = relationship("Product", back_populates="movement_lines")
