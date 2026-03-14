# utils/email.py
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.base import MIMEBase
from email import encoders
import sys, os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import settings


def _is_email_configured() -> bool:
    """Return True only if all required email settings are filled in."""
    return bool(
        settings.MAIL_USERNAME and
        settings.MAIL_PASSWORD and
        settings.MAIL_FROM and
        settings.MAIL_SERVER
    )


def send_email(to_email: str, subject: str, html_body: str, attachment_path: str = None):
    """
    Core email sender. Silently skips if email is not configured in .env.
    """
    if not _is_email_configured():
        print(f"[EMAIL SKIPPED] Not configured. Would have sent '{subject}' to {to_email}")
        return

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = f"{settings.MAIL_FROM_NAME} <{settings.MAIL_FROM}>"
        msg["To"] = to_email
        msg.attach(MIMEText(html_body, "html"))

        if attachment_path and os.path.exists(attachment_path):
            with open(attachment_path, "rb") as f:
                part = MIMEBase("application", "octet-stream")
                part.set_payload(f.read())
                encoders.encode_base64(part)
                part.add_header(
                    "Content-Disposition",
                    f"attachment; filename={os.path.basename(attachment_path)}"
                )
                msg.attach(part)

        with smtplib.SMTP(settings.MAIL_SERVER, settings.MAIL_PORT) as server:
            server.ehlo()
            server.starttls()
            server.login(settings.MAIL_USERNAME, settings.MAIL_PASSWORD)
            server.send_message(msg)

        print(f"[EMAIL SENT] '{subject}' → {to_email}")

    except smtplib.SMTPAuthenticationError:
        print(f"[EMAIL ERROR] Authentication failed. Check MAIL_USERNAME and MAIL_PASSWORD in .env")
    except smtplib.SMTPException as e:
        print(f"[EMAIL ERROR] SMTP error: {e}")
    except Exception as e:
        print(f"[EMAIL ERROR] Unexpected error: {e}")


# ─── EMAIL TEMPLATES ──────────────────────────────────────────────────────────

def send_otp_email(to_email: str, name: str, otp: str):
    """Send password reset OTP to user."""
    html = f"""
    <!DOCTYPE html>
    <html>
    <body style="margin:0; padding:0; background:#0f172a; font-family: Arial, sans-serif;">
      <div style="max-width:520px; margin:40px auto; background:#1e293b; border-radius:16px; overflow:hidden;">

        <!-- Header -->
        <div style="background:#f59e0b; padding:24px 32px;">
          <h1 style="margin:0; color:#0f172a; font-size:22px; font-weight:800;">
            📦 CoreInventory
          </h1>
        </div>

        <!-- Body -->
        <div style="padding:32px;">
          <p style="color:#e2e8f0; font-size:16px; margin-top:0;">
            Hello <strong>{name}</strong>,
          </p>
          <p style="color:#94a3b8; font-size:14px;">
            You requested a password reset. Use this OTP to continue:
          </p>

          <!-- OTP Box -->
          <div style="background:#0f172a; border:2px solid #f59e0b; border-radius:12px;
                      text-align:center; padding:24px; margin:24px 0;">
            <p style="margin:0 0 8px; color:#94a3b8; font-size:12px; text-transform:uppercase; letter-spacing:2px;">
              Your OTP Code
            </p>
            <p style="margin:0; color:#f59e0b; font-size:40px; font-weight:900;
                      letter-spacing:16px; font-family: monospace;">
              {otp}
            </p>
          </div>

          <p style="color:#64748b; font-size:13px;">
            ⏱️ This OTP expires in <strong>10 minutes</strong>.
          </p>
          <p style="color:#64748b; font-size:13px;">
            If you didn't request this, you can safely ignore this email.
          </p>
        </div>

        <!-- Footer -->
        <div style="background:#0f172a; padding:16px 32px; text-align:center;">
          <p style="margin:0; color:#475569; font-size:12px;">
            CoreInventory • Inventory Management System
          </p>
        </div>
      </div>
    </body>
    </html>
    """
    send_email(to_email, "CoreInventory — Password Reset OTP", html)


def send_low_stock_email(to_emails: list, product_name: str, sku: str,
                          current_stock: float, unit: str):
    """Send low stock warning to all managers and admins."""
    html = f"""
    <!DOCTYPE html>
    <html>
    <body style="margin:0; padding:0; background:#0f172a; font-family: Arial, sans-serif;">
      <div style="max-width:520px; margin:40px auto; background:#1e293b; border-radius:16px; overflow:hidden;">

        <!-- Header -->
        <div style="background:#ef4444; padding:24px 32px;">
          <h1 style="margin:0; color:#fff; font-size:20px; font-weight:800;">
            ⚠️ Low Stock Alert
          </h1>
          <p style="margin:6px 0 0; color:#fecaca; font-size:13px;">
            Immediate attention required
          </p>
        </div>

        <!-- Body -->
        <div style="padding:32px;">
          <p style="color:#e2e8f0; margin-top:0;">
            The following product has dropped to or below the minimum stock level:
          </p>

          <!-- Product Info -->
          <table style="width:100%; border-collapse:collapse; margin:16px 0; border-radius:8px; overflow:hidden;">
            <tr>
              <td style="padding:12px 16px; background:#0f172a; color:#94a3b8; font-size:13px; width:40%;">
                Product Name
              </td>
              <td style="padding:12px 16px; background:#1e293b; color:#e2e8f0; font-size:13px; border-left:1px solid #334155;">
                <strong>{product_name}</strong>
              </td>
            </tr>
            <tr>
              <td style="padding:12px 16px; background:#0f172a; color:#94a3b8; font-size:13px;">
                SKU
              </td>
              <td style="padding:12px 16px; background:#1e293b; color:#f59e0b; font-size:13px; font-family:monospace; border-left:1px solid #334155;">
                {sku}
              </td>
            </tr>
            <tr>
              <td style="padding:12px 16px; background:#0f172a; color:#94a3b8; font-size:13px;">
                Current Stock
              </td>
              <td style="padding:12px 16px; background:#1e293b; border-left:1px solid #334155;">
                <span style="color:#ef4444; font-size:20px; font-weight:900;">
                  {current_stock} {unit}
                </span>
              </td>
            </tr>
          </table>

          <div style="background:#1a0505; border:1px solid #ef4444; border-radius:10px; padding:16px; margin-top:16px;">
            <p style="margin:0; color:#fca5a5; font-size:13px;">
              💡 <strong>Action required:</strong> Please log in to CoreInventory and create
              a new purchase order or receipt to replenish this item.
            </p>
          </div>
        </div>

        <!-- Footer -->
        <div style="background:#0f172a; padding:16px 32px; text-align:center;">
          <p style="margin:0; color:#475569; font-size:12px;">
            CoreInventory • Automated Stock Alert
          </p>
        </div>
      </div>
    </body>
    </html>
    """
    for email in to_emails:
        send_email(email, f"⚠️ Low Stock Alert: {product_name} ({sku})", html)


def send_delivery_complete_email(customer_email: str, customer_name: str, reference: str):
    """Send delivery completion confirmation to the customer."""
    html = f"""
    <!DOCTYPE html>
    <html>
    <body style="margin:0; padding:0; background:#0f172a; font-family: Arial, sans-serif;">
      <div style="max-width:520px; margin:40px auto; background:#1e293b; border-radius:16px; overflow:hidden;">

        <!-- Header -->
        <div style="background:#22c55e; padding:24px 32px;">
          <h1 style="margin:0; color:#fff; font-size:20px; font-weight:800;">
            📦 Delivery Completed
          </h1>
          <p style="margin:6px 0 0; color:#bbf7d0; font-size:13px;">
            Your order has been dispatched
          </p>
        </div>

        <!-- Body -->
        <div style="padding:32px;">
          <p style="color:#e2e8f0; margin-top:0;">
            Hello <strong>{customer_name}</strong>,
          </p>
          <p style="color:#94a3b8; font-size:14px;">
            Great news! Your delivery order has been completed and dispatched.
          </p>

          <!-- Reference Box -->
          <div style="background:#0f172a; border:2px solid #22c55e; border-radius:12px;
                      text-align:center; padding:20px; margin:24px 0;">
            <p style="margin:0 0 6px; color:#94a3b8; font-size:11px; text-transform:uppercase; letter-spacing:2px;">
              Order Reference
            </p>
            <p style="margin:0; color:#22c55e; font-size:28px; font-weight:900;
                      font-family: monospace; letter-spacing:4px;">
              {reference}
            </p>
          </div>

          <p style="color:#64748b; font-size:13px;">
            If you have any questions about your delivery, please contact us with the
            reference number above.
          </p>
          <p style="color:#64748b; font-size:13px;">
            Thank you for your business! 🙏
          </p>
        </div>

        <!-- Footer -->
        <div style="background:#0f172a; padding:16px 32px; text-align:center;">
          <p style="margin:0; color:#475569; font-size:12px;">
            CoreInventory • Inventory Management System
          </p>
        </div>
      </div>
    </body>
    </html>
    """
    send_email(
        customer_email,
        f"✅ Your Delivery {reference} Has Been Dispatched",
        html
    )


def send_receipt_confirmed_email(to_emails: list, supplier_name: str,
                                  reference: str, total_items: int):
    """Notify managers when a receipt (GRN) is validated."""
    html = f"""
    <!DOCTYPE html>
    <html>
    <body style="margin:0; padding:0; background:#0f172a; font-family: Arial, sans-serif;">
      <div style="max-width:520px; margin:40px auto; background:#1e293b; border-radius:16px; overflow:hidden;">

        <!-- Header -->
        <div style="background:#3b82f6; padding:24px 32px;">
          <h1 style="margin:0; color:#fff; font-size:20px; font-weight:800;">
            ✅ Stock Received
          </h1>
          <p style="margin:6px 0 0; color:#bfdbfe; font-size:13px;">
            Goods receipt validated successfully
          </p>
        </div>

        <!-- Body -->
        <div style="padding:32px;">
          <table style="width:100%; border-collapse:collapse; margin:16px 0; border-radius:8px; overflow:hidden;">
            <tr>
              <td style="padding:12px 16px; background:#0f172a; color:#94a3b8; font-size:13px; width:40%;">Reference</td>
              <td style="padding:12px 16px; background:#1e293b; color:#f59e0b; font-family:monospace; border-left:1px solid #334155;">{reference}</td>
            </tr>
            <tr>
              <td style="padding:12px 16px; background:#0f172a; color:#94a3b8; font-size:13px;">Supplier</td>
              <td style="padding:12px 16px; background:#1e293b; color:#e2e8f0; border-left:1px solid #334155;">{supplier_name}</td>
            </tr>
            <tr>
              <td style="padding:12px 16px; background:#0f172a; color:#94a3b8; font-size:13px;">Items Received</td>
              <td style="padding:12px 16px; background:#1e293b; color:#4ade80; font-weight:bold; border-left:1px solid #334155;">{total_items} product lines</td>
            </tr>
          </table>
          <p style="color:#64748b; font-size:13px;">Stock levels have been updated in CoreInventory.</p>
        </div>

        <div style="background:#0f172a; padding:16px 32px; text-align:center;">
          <p style="margin:0; color:#475569; font-size:12px;">CoreInventory • Automated Notification</p>
        </div>
      </div>
    </body>
    </html>
    """
    for email in to_emails:
        send_email(email, f"✅ Stock Received: {reference} from {supplier_name}", html)
