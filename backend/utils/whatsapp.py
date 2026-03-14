# utils/whatsapp.py
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import settings


def _is_whatsapp_configured() -> bool:
    """Return True only if all required Twilio settings are filled in."""
    return bool(
        settings.TWILIO_ACCOUNT_SID and
        settings.TWILIO_AUTH_TOKEN and
        settings.TWILIO_ACCOUNT_SID != "ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    )


def send_whatsapp_alert(to_phone: str, message: str):
    """
    Send a WhatsApp message via Twilio.
    Silently skips if Twilio is not configured in .env.
    to_phone should be in international format e.g. +919876543210
    """
    if not _is_whatsapp_configured():
        print(f"[WHATSAPP SKIPPED] Twilio not configured. Would have sent to {to_phone}:\n{message}")
        return

    if not to_phone or not to_phone.strip():
        return

    # Ensure phone is in correct format
    phone = to_phone.strip()
    if not phone.startswith("+"):
        phone = "+" + phone

    try:
        from twilio.rest import Client

        client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        msg = client.messages.create(
            from_=settings.TWILIO_WHATSAPP_FROM,
            to=f"whatsapp:{phone}",
            body=message
        )
        print(f"[WHATSAPP SENT] SID={msg.sid} → {phone}")

    except ImportError:
        print("[WHATSAPP ERROR] twilio package not installed. Run: pip install twilio")
    except Exception as e:
        print(f"[WHATSAPP ERROR] {e}")
