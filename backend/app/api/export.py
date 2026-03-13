from fastapi import APIRouter, Query
from fastapi.responses import StreamingResponse
from app.db.supabase import fetch_all
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas
import io
import json
import re

router = APIRouter()


def build_question_paper_pdf(
    subject: str,
    part_a: list,
    part_b: list,
    difficulty: str = "Unknown",
    time: str = "3 Hours",
    max_marks: int = 75,
) -> bytes:
    """Generate a formatted question paper PDF using reportlab."""
    buffer = io.BytesIO()
    c = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4

    y = height - 40 * mm

    # Title
    c.setFont("Helvetica-Bold", 16)
    c.drawCentredString(width / 2, y, "University Examination")
    y -= 10 * mm

    # Divider
    c.setLineWidth(1.5)
    c.line(30 * mm, y, width - 30 * mm, y)
    y -= 8 * mm

    # Subject / Time / Marks / Difficulty
    c.setFont("Helvetica-Bold", 11)
    c.drawString(30 * mm, y, f"Subject: {subject}")
    c.drawCentredString(width / 2, y, f"Time: {time}")
    c.drawRightString(width - 30 * mm, y, f"Maximum Marks: {max_marks}")
    y -= 6 * mm
    c.drawString(30 * mm, y, f"Difficulty Level: {difficulty}")
    y -= 6 * mm
    c.line(30 * mm, y, width - 30 * mm, y)
    y -= 12 * mm

    # PART A
    five_count = len(part_a)
    c.setFont("Helvetica-Bold", 13)
    c.drawCentredString(width / 2, y, f"PART A (5 × 5 = 25 Marks)")
    y -= 4 * mm
    c.setFont("Helvetica-Oblique", 9)
    c.drawCentredString(width / 2, y, "Answer any 5 questions")
    y -= 10 * mm

    c.setFont("Helvetica", 11)
    for i, q_obj in enumerate(part_a, 1):
        q_text = q_obj.get("text", "") if isinstance(q_obj, dict) else str(q_obj)
        # Remove bloom level tags and marks indicators
        q_text = re.sub(r'\s*[\(\[]\s*L[1-6]\s*[\)\]]', '', q_text, flags=re.IGNORECASE)
        q_text = re.sub(r'^\s*L[1-6]\s*[-:.]\s*', '', q_text, flags=re.IGNORECASE)
        q_text = re.sub(r'\s*[\(\[]\s*\d+\s*marks?\s*[\)\]]', '', q_text, flags=re.IGNORECASE)
        q_text = q_text.strip()
        
        # Wrap long questions
        lines = _wrap_text(q_text, 85)
        for j, line in enumerate(lines):
            if y < 25 * mm:
                c.showPage()
                y = height - 25 * mm
                c.setFont("Helvetica", 11)
            if j == 0:
                c.drawString(30 * mm, y, f"{i}. {line}")
                c.setFont("Helvetica", 11)
            else:
                c.drawString(37 * mm, y, f"   {line}")
            y -= 6 * mm
        y -= 3 * mm

    y -= 8 * mm

    # PART B
    fifteen_count = len(part_b)
    if y < 40 * mm:
        c.showPage()
        y = height - 25 * mm

    c.setFont("Helvetica-Bold", 13)
    c.drawCentredString(width / 2, y, f"PART B ({fifteen_count} × 15 = {fifteen_count * 15} Marks)")
    y -= 4 * mm
    c.setFont("Helvetica-Oblique", 9)
    c.drawCentredString(width / 2, y, "Answer ALL questions")
    y -= 10 * mm

    c.setFont("Helvetica", 11)
    start_num = five_count + 1
    for i, q_obj in enumerate(part_b, start_num):
        # Handle both dict and string for robustness
        q_text = q_obj.get("text", "") if isinstance(q_obj, dict) else str(q_obj)
        # Convert literal \n and split A)/B) options onto separate lines
        q_text = q_text.replace("\\n", "\n")
        q_text = re.sub(r'\s*\bOR\b\s*(B\))', r'\n\nOR\n\n\1', q_text, flags=re.IGNORECASE)
        q_bloom = q_obj.get("bloom", "L1") if isinstance(q_obj, dict) else "L1"
        
        lines = _wrap_text(q_text, 85)
        for j, line in enumerate(lines):
            if y < 25 * mm:
                c.showPage()
                y = height - 25 * mm
                c.setFont("Helvetica", 11)
            if j == 0:
                c.drawString(30 * mm, y, f"{i}. {line}")
                c.setFont("Helvetica", 11)
            else:
                c.drawString(37 * mm, y, f"   {line}")
            y -= 6 * mm
        y -= 3 * mm


    # Footer
    y -= 10 * mm
    if y < 25 * mm:
        c.showPage()
        y = height - 25 * mm
    c.setFont("Helvetica-Bold", 10)
    c.drawCentredString(width / 2, y, "*** End of Question Paper ***")

    c.save()
    buffer.seek(0)
    return buffer.read()


def _wrap_text(text: str, max_chars: int) -> list:
    """Simple word-level text wrapping that preserves explicit newlines."""
    lines_out = []
    for explicit_line in text.splitlines():
        if not explicit_line.strip():
            lines_out.append("")
            continue
            
        words = explicit_line.split()
        current = ""
        for word in words:
            if len(current) + len(word) + 1 > max_chars:
                lines_out.append(current)
                current = word
            else:
                current = f"{current} {word}".strip()
        if current:
            lines_out.append(current)
            
    return lines_out or [""]


@router.post("/export")
def export_pdf(data: dict):
    """
    Accept questions JSON and return a formatted PDF.
    Expected body: { "subject": "...", "difficulty": "...", "PART_A": [...], "PART_B": [...] }
    """
    subject = data.get("subject", "Unknown Subject")
    difficulty = data.get("difficulty", "Unknown")
    part_a = data.get("PART_A", [])
    part_b = data.get("PART_B", [])

    max_marks = 25 + (len(part_b) * 15)
    pdf_bytes = build_question_paper_pdf(subject, part_a, part_b, difficulty, max_marks=max_marks)

    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=question_paper_{subject}.pdf"},
    )


@router.get("/analytics")
def get_analytics():
    """Return generation logs for analytics dashboard."""
    logs = fetch_all("generation_logs", {"order": "created_at.desc", "limit": "50"})
    return {"logs": logs if isinstance(logs, list) else []}
