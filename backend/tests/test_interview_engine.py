from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import delete

from app.core.database import SessionLocal
from app.main import app
from app.models.user import User

client = TestClient(app)


def _create_user_headers() -> tuple[str, dict[str, str]]:
    email = f"engine-{uuid4().hex[:10]}@example.com"
    res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Engine Tester",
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


def test_full_interview_create_answer_resume_complete_flow() -> None:
    email, headers = _create_user_headers()
    try:
        # 1. Create & start interview
        create_res = client.post(
            "/api/v1/interviews",
            headers=headers,
            json={
                "job_role": "Python Developer",
                "experience_level": "1-3 years",
                "interview_type": "Technical",
                "difficulty": "Medium",
                "question_count": 5,
                "answer_mode": "Text",
                "duration_minutes": 20,
                "save_as_default": False,
            },
        )
        assert create_res.status_code == 201
        session = create_res.json()
        interview_id = session["id"]
        assert session["status"] == "in_progress"
        assert session["question_count"] == 5
        assert len(session["questions"]) == 5
        assert session["score"] is None
        assert session["started_at"] is not None
        assert session["expires_at"] is not None

        # 2. Reject out-of-sequence submission
        oob = client.post(
            f"/api/v1/interviews/{interview_id}/answers",
            headers=headers,
            json={"order_index": 2, "answer_text": "Skipping ahead"},
        )
        assert oob.status_code == 400
        assert oob.json()["error"]["code"] == "invalid_question_sequence"

        # 3. Submit answer 1
        a1 = client.post(
            f"/api/v1/interviews/{interview_id}/answers",
            headers=headers,
            json={
                "order_index": 1,
                "answer_text": "Python uses reference counting plus cyclic GC.",
            },
        )
        assert a1.status_code == 200
        assert a1.json()["answered_count"] == 1
        assert a1.json()["current_question_index"] == 1

        # 4. Prevent duplicate submission for question 1
        dup = client.post(
            f"/api/v1/interviews/{interview_id}/answers",
            headers=headers,
            json={"order_index": 1, "answer_text": "Duplicate attempt"},
        )
        assert dup.status_code == 409
        assert dup.json()["error"]["code"] == "duplicate_answer"

        # 5. Submit remaining answers 2..5
        for idx in range(2, 6):
            ans = client.post(
                f"/api/v1/interviews/{interview_id}/answers",
                headers=headers,
                json={
                    "order_index": idx,
                    "answer_text": f"Detailed structured answer for question {idx}.",
                },
            )
            assert ans.status_code == 200
            assert ans.json()["answered_count"] == idx

        # 6. Simulate page refresh / resume via GET
        resumed = client.get(
            f"/api/v1/interviews/{interview_id}",
            headers=headers,
        )
        assert resumed.status_code == 200
        resumed_data = resumed.json()
        assert resumed_data["answered_count"] == 5
        assert all(q["is_submitted"] for q in resumed_data["questions"])

        # 7. Complete interview (triggers Phase 7 rule-based evaluation)
        comp = client.post(
            f"/api/v1/interviews/{interview_id}/complete",
            headers=headers,
            json={"abandoned": False},
        )
        assert comp.status_code == 200
        comp_data = comp.json()
        assert comp_data["status"] == "completed"
        assert comp_data["completed_at"] is not None
        assert comp_data["elapsed_seconds"] >= 0
        assert isinstance(comp_data["score"], float)
        assert 0.0 <= comp_data["score"] <= 100.0

        # 8. Prevent answers after completion
        after = client.post(
            f"/api/v1/interviews/{interview_id}/answers",
            headers=headers,
            json={"order_index": 5, "answer_text": "Late edit"},
        )
        assert after.status_code == 400
        assert after.json()["error"]["code"] == "interview_not_in_progress"
    finally:
        _cleanup_user(email)


def test_abandoned_interview_session() -> None:
    email, headers = _create_user_headers()
    try:
        create_res = client.post(
            "/api/v1/interviews",
            headers=headers,
            json={
                "job_role": "React Developer",
                "experience_level": "1-3 years",
                "interview_type": "Mixed",
                "difficulty": "Easy",
                "question_count": 5,
                "answer_mode": "Text",
                "duration_minutes": 10,
            },
        )
        assert create_res.status_code == 201
        interview_id = create_res.json()["id"]

        abandon = client.post(
            f"/api/v1/interviews/{interview_id}/complete",
            headers=headers,
            json={"abandoned": True},
        )
        assert abandon.status_code == 200
        assert abandon.json()["status"] == "abandoned"
        assert isinstance(abandon.json()["score"], float)
    finally:
        _cleanup_user(email)
