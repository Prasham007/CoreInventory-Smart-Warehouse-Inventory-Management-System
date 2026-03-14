"""
Seed script — run once after first startup to populate demo data.
Usage: python seed.py
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))

from database import SessionLocal, engine, Base
from models import *
from auth import get_password_hash
from datetime import datetime, timedelta
import random

Base.metadata.create_all(bind=engine)
db = SessionLocal()

print("🌱 Seeding CoreInventory demo data...")

# ── Users ──────────────────────────────────────────────────────────────────────
admin = User(
    full_name="Admin User", email="admin@coreinventory.com",
    hashed_password=get_password_hash("admin123"),
    role=UserRole.ADMIN, phone="+919876543210"
)
manager = User(
    full_name="Inventory Manager", email="manager@coreinventory.com",
    hashed_password=get_password_hash("manager123"),
    role=UserRole.MANAGER, phone="+919876543211"
)
staff = User(
    full_name="Warehouse Staff", email="staff@coreinventory.com",
    hashed_password=get_password_hash("staff123"),
    role=UserRole.STAFF
)
db.add_all([admin, manager, staff])
db.commit()
print("  ✅ Users created")

# ── Warehouses ─────────────────────────────────────────────────────────────────
wh_main = Warehouse(name="Main Warehouse", code="WH01", address="Plot 12, Industrial Area, Ahmedabad")
wh_prod = Warehouse(name="Production Floor", code="WH02", address="Plot 12, Industrial Area, Ahmedabad")
wh_cold = Warehouse(name="Cold Storage", code="WH03", address="Unit 5, GIDC Estate, Gandhinagar")
db.add_all([wh_main, wh_prod, wh_cold])
db.commit()
print("  ✅ Warehouses created")

# ── Locations ──────────────────────────────────────────────────────────────────
locations = [
    Location(warehouse_id=wh_main.id, name="Rack A", code="WH01-A", capacity=500),
    Location(warehouse_id=wh_main.id, name="Rack B", code="WH01-B", capacity=500),
    Location(warehouse_id=wh_main.id, name="Rack C", code="WH01-C", capacity=300),
    Location(warehouse_id=wh_main.id, name="Shelf D1", code="WH01-D1", capacity=200),
    Location(warehouse_id=wh_prod.id, name="Assembly Line 1", code="WH02-AL1", capacity=100),
    Location(warehouse_id=wh_prod.id, name="Assembly Line 2", code="WH02-AL2", capacity=100),
    Location(warehouse_id=wh_cold.id, name="Cold Bay 1", code="WH03-CB1", capacity=400),
    Location(warehouse_id=wh_cold.id, name="Cold Bay 2", code="WH03-CB2", capacity=400),
]
db.add_all(locations)
db.commit()
print("  ✅ Locations created")

# ── Suppliers ──────────────────────────────────────────────────────────────────
sup1 = Supplier(name="Steel Plus Pvt Ltd", contact_person="Ramesh Shah", email="ramesh@steelplus.com", phone="+912345678901", lead_time_days=3)
sup2 = Supplier(name="National Hardware Co", contact_person="Priya Mehta", email="priya@nathardware.com", phone="+912345678902", lead_time_days=1)
sup3 = Supplier(name="Fasteners World", contact_person="Suresh Kumar", email="suresh@fastenersworld.com", phone="+912345678903", lead_time_days=2)
db.add_all([sup1, sup2, sup3])
db.commit()
print("  ✅ Suppliers created")

# ── Categories ─────────────────────────────────────────────────────────────────
cat_raw = Category(name="Raw Materials", description="Primary production materials")
cat_hw = Category(name="Hardware & Fasteners", description="Bolts, nuts, screws")
cat_tools = Category(name="Tools & Equipment", description="Workshop tools")
cat_pkg = Category(name="Packaging", description="Boxes, tapes, labels")
cat_elec = Category(name="Electrical", description="Wires, switches, fittings")
db.add_all([cat_raw, cat_hw, cat_tools, cat_pkg, cat_elec])
db.commit()
print("  ✅ Categories created")

# ── Products ───────────────────────────────────────────────────────────────────
products_data = [
    dict(name="Steel Rod 10mm", sku="STL-ROD-10", category_id=cat_raw.id, unit_of_measure="kg", unit_price=65.0, min_stock_level=50, reorder_point=100, reorder_quantity=500),
    dict(name="Steel Sheet 2mm", sku="STL-SHT-2", category_id=cat_raw.id, unit_of_measure="kg", unit_price=72.0, min_stock_level=30, reorder_point=60, reorder_quantity=200),
    dict(name="Hex Bolt M10", sku="HW-BOLT-M10", barcode="8901234567890", category_id=cat_hw.id, unit_of_measure="pcs", unit_price=2.5, min_stock_level=200, reorder_point=500, reorder_quantity=2000),
    dict(name="Hex Nut M10", sku="HW-NUT-M10", barcode="8901234567891", category_id=cat_hw.id, unit_of_measure="pcs", unit_price=1.5, min_stock_level=200, reorder_point=500, reorder_quantity=2000),
    dict(name="Flat Washer M10", sku="HW-WASH-M10", category_id=cat_hw.id, unit_of_measure="pcs", unit_price=0.8, min_stock_level=500, reorder_point=1000, reorder_quantity=5000),
    dict(name="Allen Key Set 8pc", sku="TOOL-AK-8", category_id=cat_tools.id, unit_of_measure="set", unit_price=250.0, min_stock_level=5, reorder_point=10, reorder_quantity=20),
    dict(name="Cardboard Box 30x20", sku="PKG-BOX-30", category_id=cat_pkg.id, unit_of_measure="pcs", unit_price=12.0, min_stock_level=100, reorder_point=200, reorder_quantity=500),
    dict(name="BOPP Tape 48mm", sku="PKG-TAPE-48", category_id=cat_pkg.id, unit_of_measure="roll", unit_price=28.0, min_stock_level=20, reorder_point=50, reorder_quantity=100),
    dict(name="Copper Wire 2.5sqmm", sku="ELEC-CW-25", category_id=cat_elec.id, unit_of_measure="m", unit_price=45.0, min_stock_level=100, reorder_point=200, reorder_quantity=500),
    dict(name="MCB 32A Single Pole", sku="ELEC-MCB-32", category_id=cat_elec.id, unit_of_measure="pcs", unit_price=180.0, min_stock_level=10, reorder_point=20, reorder_quantity=50),
]
products = []
for pd in products_data:
    p = Product(**pd)
    db.add(p)
    products.append(p)
db.commit()
print("  ✅ Products created")

# ── Initial Stock ──────────────────────────────────────────────────────────────
stock_levels = [
    (0, wh_main.id, locations[0].id, 350),   # Steel Rod
    (0, wh_prod.id, locations[4].id, 80),    # Steel Rod (prod floor)
    (1, wh_main.id, locations[1].id, 15),    # Steel Sheet - LOW!
    (2, wh_main.id, locations[0].id, 1200),  # Hex Bolt
    (3, wh_main.id, locations[0].id, 1800),  # Hex Nut
    (4, wh_main.id, locations[1].id, 3200),  # Flat Washer
    (5, wh_main.id, locations[2].id, 8),     # Allen Key
    (6, wh_main.id, locations[3].id, 85),    # Cardboard Box
    (7, wh_main.id, locations[3].id, 65),    # BOPP Tape
    (8, wh_cold.id, locations[6].id, 320),   # Copper Wire
    (9, wh_main.id, locations[2].id, 0),     # MCB - OUT OF STOCK!
]
for prod_idx, wh_id, loc_id, qty in stock_levels:
    db.add(StockItem(
        product_id=products[prod_idx].id,
        warehouse_id=wh_id,
        location_id=loc_id,
        quantity=qty
    ))
db.commit()
print("  ✅ Initial stock set")

# ── Sample Receipts (completed) ───────────────────────────────────────────────
receipt1 = Receipt(
    reference="REC-0001", supplier_id=sup1.id, warehouse_id=wh_main.id,
    status=DocumentStatus.DONE, created_by=admin.id, validated_by=manager.id,
    validated_at=datetime.utcnow() - timedelta(days=5),
    created_at=datetime.utcnow() - timedelta(days=5)
)
db.add(receipt1)
db.flush()
db.add(ReceiptLine(receipt_id=receipt1.id, product_id=products[0].id, expected_qty=500, received_qty=500, unit_price=65.0))
db.add(ReceiptLine(receipt_id=receipt1.id, product_id=products[1].id, expected_qty=100, received_qty=100, unit_price=72.0))

receipt2 = Receipt(
    reference="REC-0002", supplier_id=sup2.id, warehouse_id=wh_main.id,
    status=DocumentStatus.DRAFT, created_by=staff.id,
    scheduled_date=datetime.utcnow() + timedelta(days=2),
)
db.add(receipt2)
db.flush()
db.add(ReceiptLine(receipt_id=receipt2.id, product_id=products[2].id, expected_qty=2000, unit_price=2.5))
db.add(ReceiptLine(receipt_id=receipt2.id, product_id=products[9].id, expected_qty=30, unit_price=180.0))
db.commit()
print("  ✅ Sample receipts created")

# ── Sample Deliveries ─────────────────────────────────────────────────────────
delivery1 = Delivery(
    reference="DEL-0001", customer_name="Rajesh Industries Pvt Ltd",
    customer_email="purchase@rajeshindustries.com", customer_phone="+919988776655",
    warehouse_id=wh_main.id, status=DocumentStatus.DONE,
    created_by=manager.id, validated_by=manager.id,
    validated_at=datetime.utcnow() - timedelta(days=3)
)
db.add(delivery1)
db.flush()
db.add(DeliveryLine(delivery_id=delivery1.id, product_id=products[0].id, requested_qty=100, delivered_qty=100))
db.add(DeliveryLine(delivery_id=delivery1.id, product_id=products[2].id, requested_qty=500, delivered_qty=500))

delivery2 = Delivery(
    reference="DEL-0002", customer_name="Metro Construction Co",
    customer_email="orders@metroconstruction.com",
    warehouse_id=wh_main.id, status=DocumentStatus.READY,
    created_by=staff.id, scheduled_date=datetime.utcnow() + timedelta(days=1)
)
db.add(delivery2)
db.flush()
db.add(DeliveryLine(delivery_id=delivery2.id, product_id=products[3].id, requested_qty=200))
db.add(DeliveryLine(delivery_id=delivery2.id, product_id=products[4].id, requested_qty=300))
db.commit()
print("  ✅ Sample deliveries created")

# ── Sample Stock Movements (ledger entries) ────────────────────────────────────
movements = [
    StockMovement(movement_type=MovementType.RECEIPT, reference_id=receipt1.id, reference_code="REC-0001",
                  product_id=products[0].id, warehouse_id=wh_main.id,
                  quantity_change=500, quantity_before=0, quantity_after=500,
                  performed_by=manager.id, created_at=datetime.utcnow()-timedelta(days=5)),
    StockMovement(movement_type=MovementType.DELIVERY, reference_id=delivery1.id, reference_code="DEL-0001",
                  product_id=products[0].id, warehouse_id=wh_main.id,
                  quantity_change=-100, quantity_before=500, quantity_after=400,
                  performed_by=manager.id, created_at=datetime.utcnow()-timedelta(days=3)),
    StockMovement(movement_type=MovementType.RECEIPT, reference_id=receipt1.id, reference_code="REC-0001",
                  product_id=products[1].id, warehouse_id=wh_main.id,
                  quantity_change=100, quantity_before=0, quantity_after=100,
                  performed_by=manager.id, created_at=datetime.utcnow()-timedelta(days=5)),
    StockMovement(movement_type=MovementType.DELIVERY, reference_id=delivery1.id, reference_code="DEL-0001",
                  product_id=products[2].id, warehouse_id=wh_main.id,
                  quantity_change=-500, quantity_before=1700, quantity_after=1200,
                  performed_by=manager.id, created_at=datetime.utcnow()-timedelta(days=3)),
    StockMovement(movement_type=MovementType.TRANSFER, reference_id=1, reference_code="TRF-0001",
                  product_id=products[0].id, warehouse_id=wh_main.id,
                  quantity_change=-80, quantity_before=430, quantity_after=350,
                  performed_by=staff.id, created_at=datetime.utcnow()-timedelta(days=1)),
    StockMovement(movement_type=MovementType.ADJUSTMENT, reference_id=1, reference_code="ADJ-0001",
                  product_id=products[1].id, warehouse_id=wh_main.id,
                  quantity_change=-85, quantity_before=100, quantity_after=15,
                  performed_by=manager.id, notes="Physical count - damage found",
                  created_at=datetime.utcnow()-timedelta(hours=6)),
]
db.add_all(movements)
db.commit()
print("  ✅ Stock movement ledger populated")

print()
print("=" * 50)
print("✅  Seed complete! Demo accounts:")
print("   admin@coreinventory.com  /  admin123  (Admin)")
print("   manager@coreinventory.com  /  manager123  (Manager)")
print("   staff@coreinventory.com  /  staff123  (Staff)")
print()
print("🚀  Start the backend: uvicorn main:socket_app --reload")
print("📊  API docs: http://localhost:8000/docs")
print("=" * 50)

db.close()
