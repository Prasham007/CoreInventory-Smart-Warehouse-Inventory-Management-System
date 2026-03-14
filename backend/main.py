from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
import socketio
import redis.asyncio as aioredis
from contextlib import asynccontextmanager

try:
    from .database import engine, Base
    from .config import settings
    from .routers.auth import router as auth_router
    from .routers.products import router as products_router
    from .routers.receipts import router as receipts_router
    from .routers.operations import (
        deliveries_router, transfers_router, adjustments_router,
        history_router, dashboard_router, analytics_router
    )
    from .routers.warehouses import warehouses_router, suppliers_router
    from .routers.profile import router as profile_router, users_router
    from .routers.notifications import router as notifications_router
    from .models import *
except ImportError:
    from database import engine, Base
    from config import settings
    from routers.auth import router as auth_router
    from routers.products import router as products_router
    from routers.receipts import router as receipts_router
    from routers.operations import (
        deliveries_router, transfers_router, adjustments_router,
        history_router, dashboard_router, analytics_router
    )
    from routers.warehouses import warehouses_router, suppliers_router
    from routers.profile import router as profile_router, users_router
    from routers.notifications import router as notifications_router
    from models import *

# ─── SOCKET.IO SETUP ─────────────────────────────────────────────────────────

sio = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins=settings.FRONTEND_URL,
    logger=False,
)

@sio.event
async def connect(sid, environ):
    print(f"[WS] Client connected: {sid}")

@sio.event
async def disconnect(sid):
    print(f"[WS] Client disconnected: {sid}")

@sio.event
async def join_warehouse(sid, data):
    warehouse_id = data.get("warehouse_id")
    await sio.enter_room(sid, f"warehouse_{warehouse_id}")


async def broadcast_stock_update(warehouse_id: int, product_id: int, new_stock: float):
    """Call this after any stock change to push real-time updates"""
    await sio.emit("stock_updated", {
        "warehouse_id": warehouse_id,
        "product_id": product_id,
        "new_stock": new_stock,
    }, room=f"warehouse_{warehouse_id}")


# ─── APP SETUP ────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create all tables
    Base.metadata.create_all(bind=engine)
    print("✅ Database tables created")
    yield
    print("👋 Shutting down")

app = FastAPI(
    title="CoreInventory API",
    description="Modular Inventory Management System",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── ROUTERS ─────────────────────────────────────────────────────────────────

app.include_router(auth_router)
app.include_router(products_router)
app.include_router(receipts_router)
app.include_router(deliveries_router)
app.include_router(transfers_router)
app.include_router(adjustments_router)
app.include_router(history_router)
app.include_router(dashboard_router)
app.include_router(analytics_router)
app.include_router(warehouses_router)
app.include_router(suppliers_router)
app.include_router(profile_router)
app.include_router(users_router)
app.include_router(notifications_router)


# ─── INVOICE DOWNLOAD ENDPOINTS ──────────────────────────────────────────────

from fastapi import HTTPException
from sqlalchemy.orm import Session

try:
    from .database import get_db
    from .models import Delivery, Receipt
    from .utils.pdf import generate_delivery_invoice, generate_receipt_pdf
    from .auth import get_current_user
except ImportError:
    from database import get_db
    from models import Delivery, Receipt
    from utils.pdf import generate_delivery_invoice, generate_receipt_pdf
    from auth import get_current_user

@app.get("/api/invoices/delivery/{delivery_id}")
async def download_delivery_invoice(
    delivery_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    d = db.query(Delivery).filter(Delivery.id == delivery_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Delivery not found")
    
    delivery_dict = {
        "reference": d.reference, "customer_name": d.customer_name,
        "customer_email": d.customer_email, "customer_phone": d.customer_phone,
        "status": d.status, "validated_at": str(d.validated_at),
    }
    lines = [{
        "product_name": l.product.name if l.product else "",
        "sku": l.product.sku if l.product else "",
        "requested_qty": l.requested_qty, "delivered_qty": l.delivered_qty,
        "unit_price": l.product.unit_price if l.product else 0,
    } for l in d.lines]
    
    pdf_path = generate_delivery_invoice(delivery_dict, lines)
    return FileResponse(pdf_path, media_type="application/pdf", filename=f"{d.reference}.pdf")


@app.get("/api/invoices/receipt/{receipt_id}")
async def download_receipt_pdf(
    receipt_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    r = db.query(Receipt).filter(Receipt.id == receipt_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Receipt not found")
    
    receipt_dict = {
        "reference": r.reference,
        "supplier": r.supplier.name if r.supplier else "N/A",
    }
    lines = [{
        "product_name": l.product.name if l.product else "",
        "sku": l.product.sku if l.product else "",
        "expected_qty": l.expected_qty, "received_qty": l.received_qty,
        "unit_price": l.unit_price,
    } for l in r.lines]
    
    pdf_path = generate_receipt_pdf(receipt_dict, lines)
    return FileResponse(pdf_path, media_type="application/pdf", filename=f"GRN_{r.reference}.pdf")


# ─── HEALTH CHECK ────────────────────────────────────────────────────────────

@app.get("/api/health")
async def health():
    return {"status": "ok", "app": settings.APP_NAME}


# ─── WRAP WITH SOCKET.IO ──────────────────────────────────────────────────────

socket_app = socketio.ASGIApp(sio, app)
