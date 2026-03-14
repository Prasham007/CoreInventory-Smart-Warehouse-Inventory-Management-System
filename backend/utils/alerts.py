# utils/alerts.py
from sqlalchemy.orm import Session
from sqlalchemy import func


def check_and_send_low_stock_alert(product_id: int, db: Session):
    """
    Called as a background task after any stock change.
    Sends email + WhatsApp to all managers/admins if stock is at or below min level.
    """
    try:
        from models import Product, StockItem, User
        from utils.email import send_low_stock_email
        from utils.whatsapp import send_whatsapp_alert

        product = db.query(Product).filter(Product.id == product_id).first()
        if not product or product.min_stock_level <= 0:
            return

        stock = db.query(func.sum(StockItem.quantity)).filter(
            StockItem.product_id == product_id
        ).scalar() or 0

        if stock <= product.min_stock_level:
            # Collect all admin/manager emails and phones
            managers = db.query(User).filter(
                User.role.in_(["admin", "manager"]),
                User.is_active == True
            ).all()

            emails = [u.email for u in managers if u.email]
            phones = [u.phone for u in managers if u.phone]

            # Send email alerts
            if emails:
                send_low_stock_email(
                    emails,
                    product.name,
                    product.sku,
                    stock,
                    product.unit_of_measure
                )
                print(f"[EMAIL] Low stock alert sent for {product.name} → {emails}")

            # Send WhatsApp alerts
            for phone in phones:
                send_whatsapp_alert(
                    phone,
                    f"⚠️ *Low Stock Alert*\n"
                    f"Product: {product.name}\n"
                    f"SKU: {product.sku}\n"
                    f"Remaining: *{stock} {product.unit_of_measure}*\n"
                    f"Please create a purchase order."
                )
                print(f"[WHATSAPP] Low stock alert sent for {product.name} → {phone}")

    except Exception as e:
        print(f"[ALERT ERROR] {e}")


def send_delivery_notifications(delivery_id: int, db: Session):
    """
    Called as a background task after a delivery is validated.
    1. Sends delivery confirmation email to customer
    2. Sends delivery confirmation WhatsApp to customer
    3. Checks low stock for all delivered products
    """
    try:
        from models import Delivery
        from utils.email import send_delivery_complete_email
        from utils.whatsapp import send_whatsapp_alert

        delivery = db.query(Delivery).filter(Delivery.id == delivery_id).first()
        if not delivery:
            return

        # Email to customer
        if delivery.customer_email and delivery.customer_name:
            send_delivery_complete_email(
                delivery.customer_email,
                delivery.customer_name,
                delivery.reference
            )
            print(f"[EMAIL] Delivery confirmation sent to {delivery.customer_email}")

        # WhatsApp to customer phone
        if delivery.customer_phone:
            send_whatsapp_alert(
                delivery.customer_phone,
                f"📦 *Delivery Completed*\n"
                f"Hello {delivery.customer_name or 'Customer'},\n"
                f"Your order *{delivery.reference}* has been dispatched.\n"
                f"Thank you for your business!"
            )
            print(f"[WHATSAPP] Delivery confirmation sent to {delivery.customer_phone}")

        # Trigger low stock checks for all delivered products
        for line in delivery.lines:
            check_and_send_low_stock_alert(line.product_id, db)

    except Exception as e:
        print(f"[DELIVERY NOTIFICATION ERROR] {e}")
