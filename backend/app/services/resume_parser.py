import io
import re
from pathlib import Path
from uuid import uuid4

from docx import Document as DocxDocument
from fastapi import UploadFile, status
from pypdf import PdfReader

from app.core.exceptions import AppException

MAX_RESUME_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_EXTENSIONS = {".pdf", ".docx"}

STORAGE_ROOT = Path(__file__).resolve().parents[2] / "storage" / "resumes"

SKILL_TAXONOMY = [
    "python", "java", "javascript", "typescript", "react", "node.js", "nodejs",
    "fastapi", "django", "flask", "spring boot", "sql", "mysql", "postgresql",
    "mongodb", "redis", "docker", "kubernetes", "aws", "azure", "gcp", "git",
    "html", "css", "tailwind", "rest api", "graphql", "microservices",
    "machine learning", "pandas", "numpy", "scikit-learn", "langchain",
    "chromadb", "pytest", "junit", "ci/cd", "linux", "agile", "figma",
    "ui/ux", "system design", "data structures", "algorithms", "c++", "c#",
]


def extract_text_from_bytes(content: bytes, ext: str) -> str:
    """Extract readable text from PDF or DOCX bytes."""
    if ext == ".pdf":
        reader = PdfReader(io.BytesIO(content))
        pages = [page.extract_text() or "" for page in reader.pages]
        return "\n".join(pages).strip()
    if ext == ".docx":
        doc = DocxDocument(io.BytesIO(content))
        lines = [p.text for p in doc.paragraphs if p.text.strip()]
        for table in doc.tables:
            for row in table.rows:
                row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                if row_text:
                    lines.append(row_text)
        return "\n".join(lines).strip()
    return ""


def parse_resume_sections(text: str) -> dict[str, list[str]]:
    """Parse skills, education, experience, and projects from resume text."""
    lower = text.lower()
    skills = sorted(
        {
            skill
            for skill in SKILL_TAXONOMY
            if re.search(rf"(?<![a-z0-9]){re.escape(skill)}(?![a-z0-9])", lower)
        }
    )

    lines = [line.strip() for line in text.splitlines() if line.strip()]

    education: list[str] = []
    experience: list[str] = []
    projects: list[str] = []

    current_section: str | None = None
    for line in lines:
        heading = line.lower().strip(": ")
        if any(k in heading for k in ("education", "academic", "degree", "university")) and len(line) < 50:
            current_section = "education"
            continue
        if any(k in heading for k in ("experience", "employment", "work history", "internship")) and len(line) < 50:
            current_section = "experience"
            continue
        if any(k in heading for k in ("project", "portfolio")) and len(line) < 50:
            current_section = "projects"
            continue
        if any(k in heading for k in ("skill", "certification", "summary", "objective")) and len(line) < 50:
            current_section = None
            continue

        if current_section == "education" and len(education) < 6:
            education.append(line[:220])
        elif current_section == "experience" and len(experience) < 10:
            experience.append(line[:220])
        elif current_section == "projects" and len(projects) < 8:
            projects.append(line[:220])

    # Fallback heuristic if headings weren't cleanly separated
    if not education:
        education = [
            l[:220]
            for l in lines
            if any(w in l.lower() for w in ("b.tech", "b.e", "b.sc", "m.tech", "m.sc", "bachelor", "master", "university", "college"))
        ][:4]

    return {
        "skills": skills,
        "education": education,
        "experience": experience,
        "projects": projects,
    }


async def validate_and_store_resume(
    file: UploadFile, user_id: int
) -> tuple[str, str, str, int, str, dict[str, list[str]]]:
    """Validate uploaded PDF/DOCX, store securely, and extract structured sections."""
    filename = Path(file.filename or "resume").name
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise AppException(
            message="Only PDF (.pdf) and Word (.docx) resumes are supported.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="invalid_file_type",
        )

    content = await file.read()
    size = len(content)
    if size == 0:
        raise AppException(
            message="Uploaded file is empty.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="empty_file",
        )
    if size > MAX_RESUME_BYTES:
        raise AppException(
            message="File size exceeds the 5 MB limit.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="file_too_large",
        )

    # Magic bytes validation
    if ext == ".pdf" and not content.startswith(b"%PDF"):
        raise AppException(
            message="Invalid PDF file header.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="invalid_pdf",
        )
    if ext == ".docx" and not content.startswith(b"PK"):
        raise AppException(
            message="Invalid DOCX file header.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="invalid_docx",
        )

    try:
        extracted_text = extract_text_from_bytes(content, ext)
    except Exception as exc:
        raise AppException(
            message=f"Could not extract text from resume: {exc}",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="extraction_failed",
        ) from exc

    if len(extracted_text.strip()) < 20:
        raise AppException(
            message="Resume contains insufficient readable text. Scanned image PDFs are not supported without OCR.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="insufficient_text",
        )

    user_dir = STORAGE_ROOT / str(user_id)
    user_dir.mkdir(parents=True, exist_ok=True)
    stored_name = f"{uuid4().hex}{ext}"
    stored_path = user_dir / stored_name
    stored_path.write_bytes(content)

    parsed_sections = parse_resume_sections(extracted_text)
    return (
        filename,
        str(stored_path),
        ext.lstrip("."),
        size,
        extracted_text,
        parsed_sections,
    )
