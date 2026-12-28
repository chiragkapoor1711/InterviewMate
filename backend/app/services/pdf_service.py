from io import BytesIO
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.models.user import User
from app.schemas.interview import InterviewReportResponse


def _format_duration(seconds: int) -> str:
    mins = seconds // 60
    secs = seconds % 60
    return f"{mins}m {secs:02d}s"


def generate_interview_report_pdf(
    report: InterviewReportResponse, user: User
) -> bytes:
    """Render a downloadable PDF performance report using ReportLab."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=LETTER,
        leftMargin=0.65 * inch,
        rightMargin=0.65 * inch,
        topMargin=0.65 * inch,
        bottomMargin=0.65 * inch,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "IMTitle",
        parent=styles["Heading1"],
        fontSize=18,
        textColor=colors.HexColor("#0E1318"),
        spaceAfter=6,
    )
    subtitle_style = ParagraphStyle(
        "IMSubtitle",
        parent=styles["Normal"],
        fontSize=10,
        textColor=colors.HexColor("#434C57"),
        spaceAfter=12,
    )
    section_style = ParagraphStyle(
        "IMSection",
        parent=styles["Heading2"],
        fontSize=12,
        textColor=colors.HexColor("#1D4ED8"),
        spaceBefore=12,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "IMBody",
        parent=styles["Normal"],
        fontSize=9.5,
        leading=13,
        textColor=colors.HexColor("#11161C"),
    )

    story = []

    # Header
    story.append(Paragraph("InterviewMate — Performance Report", title_style))
    story.append(
        Paragraph(
            escape(f"{report.title} ({report.experience_level})"),
            subtitle_style,
        )
    )

    date_str = (
        report.completed_at.strftime("%Y-%m-%d %H:%M UTC")
        if report.completed_at
        else "N/A"
    )
    meta_data = [
        ["Candidate", f"{user.full_name} ({user.email})"],
        ["Interview Role", report.effective_role],
        ["Date", date_str],
        ["Overall Score", f"{report.overall_score}% ({report.evaluation_method})"],
        ["Total Duration", _format_duration(report.total_duration_seconds)],
        ["Questions Answered", f"{report.answered_count} / {report.question_count}"],
    ]
    meta_table = Table(meta_data, colWidths=[1.7 * inch, 5.2 * inch])
    meta_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#F7F6F2")),
                ("TEXTCOLOR", (0, 0), (-1, -1), colors.HexColor("#11161C")),
                ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E0D8")),
                ("PADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    story.append(meta_table)
    story.append(Spacer(1, 8))
    story.append(Paragraph(escape(report.disclaimer), subtitle_style))

    # Strengths, Weaknesses, Tips
    story.append(Paragraph("Strengths", section_style))
    for item in report.strengths:
        story.append(Paragraph(f"• {escape(item)}", body_style))

    story.append(Paragraph("Weaknesses & Gaps", section_style))
    if report.weaknesses:
        for item in report.weaknesses:
            story.append(Paragraph(f"• {escape(item)}", body_style))
    else:
        story.append(Paragraph("• No major weaknesses flagged.", body_style))

    story.append(Paragraph("Improvement Suggestions", section_style))
    for item in report.improvement_tips:
        story.append(Paragraph(f"• {escape(item)}", body_style))

    # Individual Question Scores
    story.append(Paragraph("Individual Question Scores", section_style))
    q_rows = [["#", "Category", "Difficulty", "Score", "Question & Feedback"]]
    for q in report.questions:
        summary_cell = Paragraph(
            f"<b>{escape(q.question_text)}</b><br/>"
            f"<font size='8' color='#434C57'>{escape(q.feedback)}</font>",
            body_style,
        )
        q_rows.append(
            [
                f"Q{q.order_index}",
                q.category,
                q.difficulty,
                f"{q.score}/100",
                summary_cell,
            ]
        )

    q_table = Table(
        q_rows,
        colWidths=[0.45 * inch, 0.95 * inch, 0.8 * inch, 0.8 * inch, 3.9 * inch],
        repeatRows=1,
    )
    q_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0E1318")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E0D8")),
                ("PADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    story.append(q_table)

    doc.build(story)
    return buffer.getvalue()
