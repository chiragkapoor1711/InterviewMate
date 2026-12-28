import io
from uuid import uuid4

from docx import Document as DocxDocument
from fastapi.testclient import TestClient
from sqlalchemy import delete

from app.core.database import SessionLocal
from app.main import app
from app.models.user import User

client = TestClient(app)


def _create_user() -> tuple[str, dict[str, str]]:
    email = f"adv-{uuid4().hex[:10]}@example.com"
    res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Advanced Tester",
            "email": email,
            "password": "TestPassword123",
            "confirm_password": "TestPassword123",
        },
    )
    assert res.status_code == 201
    token = res.json()["access_token"]
    return email, {"Authorization": f"Bearer {token}"}


def _cleanup_user(email: str) -> None:
    with SessionLocal() as db:
        db.execute(delete(User).where(User.email == email))
        db.commit()


def _make_docx_bytes(paragraphs: list[str]) -> bytes:
    doc = DocxDocument()
    for p in paragraphs:
        doc.add_paragraph(p)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def test_resume_analyzer_and_jd_matching() -> None:
    email_a, headers_a = _create_user()
    email_b, headers_b = _create_user()
    try:
        # Reject invalid file type
        bad = client.post(
            "/api/v1/resumes/upload",
            headers=headers_a,
            files={"file": ("notes.txt", b"plain text", "text/plain")},
        )
        assert bad.status_code == 400

        docx_bytes = _make_docx_bytes([
            "Aarav Patel | aarav@example.com | github.com/aarav",
            "Skills",
            "Python, FastAPI, React, MySQL, Docker, REST API",
            "Experience",
            "Backend Developer: Built microservices and reduced API latency by 35%.",
            "Education",
            "B.Tech in Computer Science",
            "Projects",
            "InterviewMate: Designed an interview preparation platform.",
        ])
        up = client.post(
            "/api/v1/resumes/upload",
            headers=headers_a,
            files={
                "file": (
                    "resume.docx",
                    docx_bytes,
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        assert up.status_code == 201
        resume_id = up.json()["id"]
        assert "python" in up.json()["parsed_sections"]["skills"]

        # Cross-user isolation
        assert client.get(f"/api/v1/resumes/{resume_id}", headers=headers_b).status_code == 404

        # Analyze against JD
        ana = client.post(
            f"/api/v1/resumes/{resume_id}/analyze",
            headers=headers_a,
            json={
                "job_title": "Backend Engineer",
                "company": "Acme Corp",
                "job_description_text": "Looking for Python, FastAPI, MySQL, Docker, and Kubernetes experience.",
            },
        )
        assert ana.status_code == 200
        data = ana.json()
        assert 0.0 <= data["ats_score"] <= 100.0
        assert "python" in data["matched_skills"]
        assert "kubernetes" in data["missing_keywords"]
        assert len(data["suggestions"]) >= 1

        # Delete resume
        assert client.delete(f"/api/v1/resumes/{resume_id}", headers=headers_a).status_code == 200
    finally:
        _cleanup_user(email_a)
        _cleanup_user(email_b)


def test_rag_pipeline_and_user_isolation() -> None:
    email_a, headers_a = _create_user()
    email_b, headers_b = _create_user()
    try:
        docx_bytes = _make_docx_bytes([
            "Distributed Rate Limiting Guide",
            "A token bucket rate limiter allows controlled bursts while enforcing an average request rate using Redis atomic Lua scripts.",
            "Consistent hashing maps servers and keys onto a hash ring to minimize key remapping during node scaling.",
        ])
        up = client.post(
            "/api/v1/rag/documents/upload",
            headers=headers_a,
            data={"title": "System Design Notes", "role_tag": "Backend Developer"},
            files={
                "file": (
                    "notes.docx",
                    docx_bytes,
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        assert up.status_code == 201
        doc_id = up.json()["id"]
        assert up.json()["status"] == "ready"
        assert up.json()["chunk_count"] >= 1

        # User A retrieves answer with citations
        ask_a = client.post(
            "/api/v1/rag/ask",
            headers=headers_a,
            json={"question": "How does a token bucket rate limiter work with Redis?"},
        )
        assert ask_a.status_code == 200
        assert ask_a.json()["sufficient_context"] is True
        assert len(ask_a.json()["sources"]) >= 1

        # User B must NOT see User A's private document
        ask_b = client.post(
            "/api/v1/rag/ask",
            headers=headers_b,
            json={"question": "How does a token bucket rate limiter work with Redis?"},
        )
        assert ask_b.status_code == 200
        assert ask_b.json()["sufficient_context"] is False
        assert ask_b.json()["sources"] == []

        assert client.delete(f"/api/v1/rag/documents/{doc_id}", headers=headers_a).status_code == 200
    finally:
        _cleanup_user(email_a)
        _cleanup_user(email_b)


def test_live_coding_sandbox_and_security() -> None:
    email, headers = _create_user()
    try:
        q_list = client.get("/api/v1/coding/questions", headers=headers)
        assert q_list.status_code == 200
        two_sum = next(q for q in q_list.json() if q["slug"] == "two-sum")

        # Unsafe code blocked
        unsafe = client.post(
            f"/api/v1/coding/questions/{two_sum['id']}/submit",
            headers=headers,
            json={"language": "python", "code": "import os\ndef solve(a, b):\n    return os.listdir('.')"},
        )
        assert unsafe.status_code == 400
        assert unsafe.json()["error"]["code"] == "unsafe_code_blocked"

        # Valid Python solution passes all test cases
        good = client.post(
            f"/api/v1/coding/questions/{two_sum['id']}/submit",
            headers=headers,
            json={
                "language": "python",
                "code": (
                    "def solve(nums, target):\n"
                    "    seen = {}\n"
                    "    for i, x in enumerate(nums):\n"
                    "        if target - x in seen:\n"
                    "            return [seen[target - x], i]\n"
                    "        seen[x] = i\n"
                    "    return []\n"
                ),
            },
        )
        assert good.status_code == 200
        assert good.json()["status"] == "accepted"
        assert good.json()["passed_count"] == good.json()["total_count"]
    finally:
        _cleanup_user(email)


def test_roadmap_job_tracker_and_multilingual_interview() -> None:
    email, headers = _create_user()
    try:
        # 1. Roadmap generation & task completion
        rm = client.post(
            "/api/v1/roadmap/generate",
            headers=headers,
            json={"target_role": "Backend Developer"},
        )
        assert rm.status_code == 201
        tasks = rm.json()["tasks"]
        assert len(tasks) == 5

        toggled = client.patch(
            f"/api/v1/roadmap/tasks/{tasks[0]['id']}",
            headers=headers,
            json={"is_completed": True},
        )
        assert toggled.status_code == 200
        assert toggled.json()["is_completed"] is True

        latest_rm = client.get("/api/v1/roadmap", headers=headers)
        assert latest_rm.status_code == 200
        assert latest_rm.json()["completed_tasks"] == 1

        # 2. Job Application Tracker
        app_create = client.post(
            "/api/v1/applications",
            headers=headers,
            json={
                "company": "Razorpay",
                "role": "Backend Engineer",
                "status": "Applied",
                "applied_date": "2026-12-28",
                "notes": "Referral submitted",
            },
        )
        assert app_create.status_code == 201
        app_id = app_create.json()["id"]

        app_upd = client.put(
            f"/api/v1/applications/{app_id}",
            headers=headers,
            json={"status": "Interview Scheduled", "interview_date": "2027-01-05"},
        )
        assert app_upd.status_code == 200
        assert app_upd.json()["status"] == "Interview Scheduled"

        apps_list = client.get("/api/v1/applications", headers=headers)
        assert apps_list.status_code == 200
        assert apps_list.json()["counts_by_status"]["Interview Scheduled"] == 1

        assert client.delete(f"/api/v1/applications/{app_id}", headers=headers).status_code == 200

        # 3. Multilingual (Hindi) interview creation
        hi_iv = client.post(
            "/api/v1/interviews",
            headers=headers,
            json={
                "job_role": "Software Engineer",
                "experience_level": "1-3 years",
                "interview_type": "Technical",
                "difficulty": "Medium",
                "question_count": 5,
                "answer_mode": "Both",
                "language": "hi",
                "duration_minutes": 20,
            },
        )
        assert hi_iv.status_code == 201
        assert hi_iv.json()["language"] == "hi"
        assert hi_iv.json()["current_difficulty"] == "Medium"
    finally:
        _cleanup_user(email)
