# utils/pdf.py
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, HRFlowable
from reportlab.lib.enums import TA_CENTER, TA_RIGHT, TA_LEFT
from datetime import datetime
import os, tempfile

PRIMARY = colors.HexColor("#f59e0b")
DARK = colors.HexColor("#0f172a")
LIGHT_GRAY = colors.HexColor("#f1f5f9")
MID_GRAY = colors.HexColor("#94a3b8")
WHITE = colors.white


def generate_delivery_invoice(delivery: dict, lines: list) -> str:
    """Generate PDF invoice for a delivery order. Returns temp file path."""
    
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".pdf", prefix=f"INV_{delivery['reference']}_")
    doc = SimpleDocTemplate(
        tmp.name, pagesize=A4,
        leftMargin=15*mm, rightMargin=15*mm,
        topMargin=15*mm, bottomMargin=15*mm
    )
    
    styles = getSampleStyleSheet()
    story = []
    
    # ── Header ──────────────────────────────────────────────────────────────
    header_data = [
        [
            Paragraph("<font size='22' color='#f59e0b'><b>CoreInventory</b></font>", styles["Normal"]),
            Paragraph(f"<font size='10' color='#64748b'>DELIVERY INVOICE</font><br/>"
                      f"<font size='18' color='#0f172a'><b>{delivery['reference']}</b></font>", styles["Normal"]),
        ]
    ]
    header_table = Table(header_data, colWidths=[90*mm, 85*mm])
    header_table.setStyle(TableStyle([
        ("ALIGN", (0, 0), (0, 0), "LEFT"),
        ("ALIGN", (1, 0), (1, 0), "RIGHT"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]))
    story.append(header_table)
    story.append(HRFlowable(width="100%", thickness=2, color=PRIMARY))
    story.append(Spacer(1, 8*mm))
    
    # ── Bill To / Details ────────────────────────────────────────────────────
    now = datetime.now().strftime("%d %b %Y %H:%M")
    validated = delivery.get("validated_at", now)
    
    info_data = [
        [
            Paragraph(f"<b>BILL TO</b><br/>"
                      f"{delivery.get('customer_name', 'N/A')}<br/>"
                      f"{delivery.get('customer_email', '')}<br/>"
                      f"{delivery.get('customer_phone', '')}", styles["Normal"]),
            Paragraph(f"<b>DATE</b><br/>{now}<br/><br/>"
                      f"<b>STATUS</b><br/>{delivery.get('status', '').upper()}", styles["Normal"]),
        ]
    ]
    info_table = Table(info_data, colWidths=[110*mm, 65*mm])
    info_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), LIGHT_GRAY),
        ("PADDING", (0, 0), (-1, -1), 8),
        ("ALIGN", (1, 0), (1, 0), "RIGHT"),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("ROUNDEDCORNERS", [4]),
    ]))
    story.append(info_table)
    story.append(Spacer(1, 6*mm))
    
    # ── Items Table ──────────────────────────────────────────────────────────
    table_data = [["#", "Product", "SKU", "Qty", "Unit Price", "Total"]]
    grand_total = 0
    
    for i, line in enumerate(lines, 1):
        qty = line.get("delivered_qty", line.get("requested_qty", 0))
        price = line.get("unit_price", 0)
        total = qty * price
        grand_total += total
        table_data.append([
            str(i),
            line.get("product_name", ""),
            line.get("sku", ""),
            f"{qty}",
            f"₹{price:,.2f}",
            f"₹{total:,.2f}",
        ])
    
    # Total row
    table_data.append(["", "", "", "", "TOTAL", f"₹{grand_total:,.2f}"])
    
    col_widths = [10*mm, 65*mm, 25*mm, 15*mm, 25*mm, 28*mm]
    items_table = Table(table_data, colWidths=col_widths)
    items_table.setStyle(TableStyle([
        # Header
        ("BACKGROUND", (0, 0), (-1, 0), DARK),
        ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, 0), 9),
        ("ALIGN", (0, 0), (-1, 0), "CENTER"),
        # Body
        ("FONTSIZE", (0, 1), (-1, -2), 9),
        ("ROWBACKGROUNDS", (0, 1), (-1, -2), [WHITE, LIGHT_GRAY]),
        ("ALIGN", (3, 1), (-1, -1), "RIGHT"),
        ("ALIGN", (0, 1), (0, -1), "CENTER"),
        # Total row
        ("BACKGROUND", (0, -1), (-1, -1), PRIMARY),
        ("TEXTCOLOR", (0, -1), (-1, -1), DARK),
        ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
        ("FONTSIZE", (0, -1), (-1, -1), 11),
        ("ALIGN", (-2, -1), (-1, -1), "RIGHT"),
        # Grid
        ("GRID", (0, 0), (-1, -2), 0.5, MID_GRAY),
        ("LINEBELOW", (0, -2), (-1, -2), 1, DARK),
        ("PADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(items_table)
    story.append(Spacer(1, 8*mm))
    
    # ── Footer ───────────────────────────────────────────────────────────────
    story.append(HRFlowable(width="100%", thickness=1, color=MID_GRAY))
    story.append(Spacer(1, 4*mm))
    story.append(Paragraph(
        "<font size='8' color='#94a3b8'>Generated by CoreInventory IMS • "
        "This is a system-generated document and does not require a signature.</font>",
        ParagraphStyle("footer", alignment=TA_CENTER)
    ))
    
    doc.build(story)
    return tmp.name


def generate_receipt_pdf(receipt: dict, lines: list) -> str:
    """Generate PDF for a receipt/GRN"""
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".pdf", prefix=f"GRN_{receipt['reference']}_")
    doc = SimpleDocTemplate(tmp.name, pagesize=A4, leftMargin=15*mm, rightMargin=15*mm, topMargin=15*mm, bottomMargin=15*mm)
    
    styles = getSampleStyleSheet()
    story = []
    
    # Header
    story.append(Paragraph(f"<font size='22' color='#f59e0b'><b>CoreInventory</b></font> &nbsp;&nbsp; "
                            f"<font size='14' color='#64748b'>Goods Receipt Note (GRN)</font>", styles["Normal"]))
    story.append(HRFlowable(width="100%", thickness=2, color=PRIMARY))
    story.append(Spacer(1, 6*mm))
    
    story.append(Paragraph(f"<b>Reference:</b> {receipt['reference']} &nbsp;&nbsp; "
                            f"<b>Supplier:</b> {receipt.get('supplier', 'N/A')} &nbsp;&nbsp; "
                            f"<b>Date:</b> {datetime.now().strftime('%d %b %Y')}", styles["Normal"]))
    story.append(Spacer(1, 6*mm))
    
    table_data = [["Product", "SKU", "Expected Qty", "Received Qty", "Unit Price", "Value"]]
    total = 0
    for line in lines:
        value = line.get("received_qty", 0) * line.get("unit_price", 0)
        total += value
        table_data.append([
            line.get("product_name", ""),
            line.get("sku", ""),
            str(line.get("expected_qty", 0)),
            str(line.get("received_qty", 0)),
            f"₹{line.get('unit_price', 0):,.2f}",
            f"₹{value:,.2f}",
        ])
    table_data.append(["", "", "", "", "TOTAL", f"₹{total:,.2f}"])
    
    t = Table(table_data, colWidths=[60*mm, 25*mm, 25*mm, 25*mm, 25*mm, 28*mm])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), DARK),
        ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -2), [WHITE, LIGHT_GRAY]),
        ("BACKGROUND", (0, -1), (-1, -1), PRIMARY),
        ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
        ("ALIGN", (2, 0), (-1, -1), "RIGHT"),
        ("GRID", (0, 0), (-1, -2), 0.5, MID_GRAY),
        ("PADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(t)
    doc.build(story)
    return tmp.name
