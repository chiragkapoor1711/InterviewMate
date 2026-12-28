from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import delete

from app.core.database import SessionLocal
from app.main import app
from app.models.user import User

client = TestClient(app)


def _create_test_user_headers() -> tuple[str, dict[str, str]]:
    email = f"dash-{uuid4().hex[:10]}@example.com"
    res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Dashboard Tester",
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


def test_interview_options_endpoint() -> None:
    res = client.get("/api/v1/interviews/options")
    assert res.status_code == 200
    data = res.json()
    assert len(data["job_roles"]) == 10
    assert "Custom Role" in data["job_roles"]
    assert data["experience_levels"] == [
        "Fresher",
        "0-1 years",
        "1-3 years",
        "3-5 years",
        "5+ years",
    ]
    assert data["interview_types"] == [
        "Technical",
        "HR",
        "Behavioral",
        "Coding",
        "Mixed",
    ]
    assert data["difficulties"] == ["Easy", "Medium", "Hard"]
    assert data["question_counts"] == [5, 10, 15]
    assert data["answer_modes"] == ["Text", "Voice", "Both"]
    assert data["durations"] == [10, 20, 30]


def test_dashboard_and_preferences_require_auth() -> None:
    assert client.get("/api/v1/dashboard/overview").status_code == 401
    assert client.get("/api/v1/interviews/preferences").status_code == 401
    assert client.get("/api/v1/interviews").status_code == 401


def test_new_user_overview_and_configuration_flow() -> None:
    email, headers = _create_test_user_headers()
    try:
        # 1. Empty state overview
        ov1 = client.get("/api/v1/dashboard/overview", headers=headers)
        assert ov1.status_code == 200
        ov1_data = ov1.json()
        assert ov1_data["total_interviews"] == 0
        assert ov1_data["completed_interviews"] == 0
        assert ov1_data["average_score"] is None
        assert len(ov1_data["practice_activity"]) == 7
        assert ov1_data["recent_interviews"] == []
        assert len(ov1_data["recommended_areas"]) == 3

        # 2. Custom role validation rejects empty custom_role
        bad_pref = client.put(
            "/api/v1/interviews/preferences",
            headers=headers,
            json={
                "job_role": "Custom Role",
                "custom_role": "",
                "experience_level": "1-3 years",
                "interview_type": "Technical",
                "difficulty": "Medium",
                "question_count": 10,
                "answer_mode": "Both",
                "duration_minutes": 20,
            },
        )
        assert bad_pref.status_code == 422

        # 3. Save valid custom role preferences
        good_pref = client.put(
            "/api/v1/interviews/preferences",
            headers=headers,
            json={
                "job_role": "Custom Role",
                "custom_role": "Site Reliability Engineer",
                "experience_level": "3-5 years",
                "interview_type": "Technical",
                "difficulty": "Hard",
                "question_count": 10,
                "answer_mode": "Voice",
                "duration_minutes": 30,
            },
        )
        assert good_pref.status_code == 200
        assert good_pref.json()["has_saved_preferences"] is True
        assert good_pref.json()["custom_role"] == "Site Reliability Engineer"

        # 4. Configure interview
        conf = client.post(
            "/api/v1/interviews/configure",
            headers=headers,
            json={
                "job_role": "Backend Developer",
                "experience_level": "1-3 years",
                "interview_type": "Coding",
                "difficulty": "Medium",
                "question_count": 5,
                "answer_mode": "Text",
                "duration_minutes": 20,
                "save_as_default": False,
            },
        )
        assert conf.status_code == 201
        conf_data = conf.json()
        assert conf_data["status"] == "configured"
        assert conf_data["effective_role"] == "Backend Developer"

        # 5. Overview now reflects 1 interview
        ov2 = client.get("/api/v1/dashboard/overview", headers=headers)
        assert ov2.status_code == 200
        ov2_data = ov2.json()
        assert ov2_data["total_interviews"] == 1
        assert len(ov2_data["recent_interviews"]) == 1

        # 6. List interviews returns the configured session
        lst = client.get("/api/v1/interviews", headers=headers)
        assert lst.status_code == 200
        assert len(lst.json()) == 1
    finally:
        _cleanup_user(email)
