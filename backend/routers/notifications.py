from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from typing import Optional
from database import get_db
from auth import get_current_user, require_role
from models import User, UserRole

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])


class TestEmailRequest(BaseModel):
    to_email: EmailStr


class TestWhatsAppRequest(BaseModel):
    to_phone: str


@router.post("/test-email")
async def test_email(
    data: TestEmailRequest,
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.MANAGER))
):
    """Send a test email to verify email configuration."""
    try:
        from utils.email import send_email, _is_email_configured
        if not _is_email_configured():
            raise HTTPException(
                status_code=400,
                detail="Email not configured. Set MAIL_USERNAME, MAIL_PASSWORD, MAIL_FROM in your .env file."
            )
        send_email(
            data.to_email,
            "✅ CoreInventory — Email Test",
            """
            <div style="font-family:Arial; max-width:500px; margin:40px auto;
                        background:#1e293b; border-radius:16px; overflow:hidden;">
              <div style="background:#22c55e; padding:24px;">
                <h2 style="margin:0; color:#fff;">✅ Email is Working!</h2>
              </div>
              <div style="padding:24px; color:#e2e8f0;">
                <p>Your CoreInventory email configuration is set up correctly.</p>
                <p style="color:#94a3b8; font-size:13px;">
                  You will now receive:<br>
                  • OTP password reset emails<br>
                  • Low stock alert emails<br>
                  • Delivery completion confirmations<br>
                  • Stock receipt notifications
                </p>
              </div>
            </div>
            """
        )
        return {"success": True, "message": f"Test email sent to {data.to_email}"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/test-whatsapp")
async def test_whatsapp(
    data: TestWhatsAppRequest,
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.MANAGER))
):
    """Send a test WhatsApp message to verify Twilio configuration."""
    try:
        from utils.whatsapp import send_whatsapp_alert, _is_whatsapp_configured
        if not _is_whatsapp_configured():
            raise HTTPException(
                status_code=400,
                detail="WhatsApp not configured. Set TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN in your .env file."
            )
        send_whatsapp_alert(
            data.to_phone,
            "✅ *CoreInventory WhatsApp Test*\n\n"
            "Your WhatsApp alerts are configured correctly!\n\n"
            "You will receive:\n"
            "• ⚠️ Low stock alerts\n"
            "• 📦 Delivery confirmations\n\n"
            "_CoreInventory IMS_"
        )
        return {"success": True, "message": f"Test WhatsApp sent to {data.to_phone}"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/status")
async def notification_status(
    current_user: User = Depends(get_current_user)
):
    """Check which notification channels are configured."""
    from utils.email import _is_email_configured
    from utils.whatsapp import _is_whatsapp_configured

    return {
        "email": {
            "configured": _is_email_configured(),
            "server": __import__("config").settings.MAIL_SERVER or "Not set",
            "from": __import__("config").settings.MAIL_FROM or "Not set",
        },
        "whatsapp": {
            "configured": _is_whatsapp_configured(),
            "from": __import__("config").settings.TWILIO_WHATSAPP_FROM or "Not set",
        }
    }
