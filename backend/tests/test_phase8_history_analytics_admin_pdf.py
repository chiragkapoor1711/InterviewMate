from datetime import date
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import delete, update

from app.core.database import SessionLocal
from app.main import app
from app.models.user import User

client = TestClient(app)


def _create_user(role: str = "user") -> tuple[str, int, dict[str, str]]:
    email = f"p8-{uuid4().hex[:10]}@example.com"
    res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": f"Phase8 {role.title()}",
            "email": email,
            "password": "TestPassword123",
            "confirm_password": "TestPassword123",
        },
    )
    assert res.status_code == 201
    data = res.json()
    user_id = data["user"]["id"]
    if role == "admin":
        with SessionLocal() as db:
            db.execute(
                update(User).where(User.id == user_id).values(role="admin")
            )
            db.commit()
    return email, user_id, {"Authorization": f"Bearer {data['access_token']}"}


def _cleanup_user(email: str) -> None:
    with SessionLocal() as db:
        db.execute(delete(User).where(User.email == email))
        db.commit()


def test_history_analytics_pdf_and_user_isolation() -> None:
    email_a, _, headers_a = _create_user("user")
    email_b, _, headers_b = _create_user("user")
    try:
        # User A creates & completes an interview
        create_res = client.post(
            "/api/v1/interviews",
            headers=headers_a,
            json={
                "job_role": "Python Developer",
                "experience_level": "1-3 years",
                "interview_type": "Technical",
                "difficulty": "Medium",
                "question_count": 5,
                "answer_mode": "Text",
                "duration_minutes": 20,
            },
        )
        assert create_res.status_code == 201
        session = create_res.json()
        interview_id = session["id"]

        for q in session["questions"]:
            ans = client.post(
                f"/api/v1/interviews/{interview_id}/answers",
                headers=headers_a,
                json={
                    "order_index": q["order_index"],
                    "answer_text": "Python memory management, GIL, and asyncio trade-offs explained with examples.",
                },
            )
            assert ans.status_code == 200

        comp = client.post(
            f"/api/v1/interviews/{interview_id}/complete",
            headers=headers_a,
            json={"abandoned": False},
        )
        assert comp.status_code == 200

        # Isolation: User B cannot view, download PDF, or delete User A's interview
        assert client.get(f"/api/v1/interviews/{interview_id}", headers=headers_b).status_code == 404
        assert client.get(f"/api/v1/interviews/{interview_id}/report/pdf", headers=headers_b).status_code == 404
        assert client.delete(f"/api/v1/interviews/{interview_id}", headers=headers_b).status_code == 404

        # User A history filtering
        today_str = date.today().isoformat()
        hist = client.get(
            "/api/v1/interviews/history",
            headers=headers_a,
            params={
                "role": "Python Developer",
                "category": "Technical",
                "date_from": today_str,
                "date_to": today_str,
                "page": 1,
                "page_size": 10,
            },
        )
        assert hist.status_code == 200
        assert hist.json()["total"] == 1

        # User A performance analytics
        analytics = client.get("/api/v1/analytics/performance", headers=headers_a)
        assert analytics.status_code == 200
        a_data = analytics.json()
        assert a_data["total_interviews"] == 1
        assert a_data["completed_interviews"] == 1
        assert a_data["average_score"] is not None
        assert len(a_data["score_progression"]) == 1
        assert len(a_data["category_performance"]) >= 1

        # User A PDF report download
        pdf_res = client.get(
            f"/api/v1/interviews/{interview_id}/report/pdf",
            headers=headers_a,
        )
        assert pdf_res.status_code == 200
        assert pdf_res.headers["content-type"] == "application/pdf"
        assert pdf_res.content.startswith(b"%PDF-")

        # User A deletes own interview
        del_res = client.delete(f"/api/v1/interviews/{interview_id}", headers=headers_a)
        assert del_res.status_code == 200
        assert client.get(f"/api/v1/interviews/{interview_id}", headers=headers_a).status_code == 404
    finally:
        _cleanup_user(email_a)
        _cleanup_user(email_b)


def test_admin_rbac_and_crud_operations() -> None:
    user_email, user_id, user_headers = _create_user("user")
    admin_email, admin_id, admin_headers = _create_user("admin")
    try:
        # Non-admin blocked with 403
        assert client.get("/api/v1/admin/overview", headers=user_headers).status_code == 403
        assert client.get("/api/v1/admin/users", headers=user_headers).status_code == 403
        assert client.post(
            "/api/v1/admin/roles",
            headers=user_headers,
            json={"name": "Unauthorized Role"},
        ).status_code == 403

        # Admin overview
        ov = client.get("/api/v1/admin/overview", headers=admin_headers)
        assert ov.status_code == 200
        assert ov.json()["total_users"] >= 2
        assert ov.json()["total_questions"] >= 200

        # Admin search & user detail & deactivate/activate
        users = client.get(
            "/api/v1/admin/users",
            headers=admin_headers,
            params={"search": user_email},
        )
        assert users.status_code == 200
        assert users.json()["total"] == 1

        detail = client.get(f"/api/v1/admin/users/{user_id}", headers=admin_headers)
        assert detail.status_code == 200
        assert detail.json()["email"] == user_email

        # Cannot deactivate self
        self_deact = client.patch(
            f"/api/v1/admin/users/{admin_id}/status",
            headers=admin_headers,
            json={"is_active": False},
        )
        assert self_deact.status_code == 400

        # Deactivate and reactivate target user
        deact = client.patch(
            f"/api/v1/admin/users/{user_id}/status",
            headers=admin_headers,
            json={"is_active": False},
        )
        assert deact.status_code == 200
        assert deact.json()["is_active"] is False

        react = client.patch(
            f"/api/v1/admin/users/{user_id}/status",
            headers=admin_headers,
            json={"is_active": True},
        )
        assert react.status_code == 200
        assert react.json()["is_active"] is True

        # Admin role CRUD
        role_name = f"Test Role {uuid4().hex[:6]}"
        r_create = client.post(
            "/api/v1/admin/roles",
            headers=admin_headers,
            json={"name": role_name},
        )
        assert r_create.status_code == 201
        role_id = r_create.json()["id"]
        assert client.delete(f"/api/v1/admin/roles/{role_id}", headers=admin_headers).status_code == 200

        # Admin category CRUD
        cat_name = f"TestCat-{uuid4().hex[:6]}"
        c_create = client.post(
            "/api/v1/admin/categories",
            headers=admin_headers,
            json={"name": cat_name},
        )
        assert c_create.status_code == 201
        cat_id = c_create.json()["id"]
        assert client.delete(f"/api/v1/admin/categories/{cat_id}", headers=admin_headers).status_code == 200

        # Admin question CRUD
        q_create = client.post(
            "/api/v1/admin/questions",
            headers=admin_headers,
            json={
                "question_text": "What is a database transaction isolation anomaly?",
                "role": "Backend Developer",
                "category": "Technical",
                "difficulty": "Medium",
                "experience_level": "1-3 years",
                "expected_concepts": ["Dirty read", "Phantom read"],
                "evaluation_keywords": ["ACID", "isolation", "MVCC"],
                "sample_answer": "Transaction isolation prevents concurrent transactions from observing inconsistent intermediate states.",
                "is_active": True,
            },
        )
        assert q_create.status_code == 201
        q_id = q_create.json()["id"]

        q_edit = client.put(
            f"/api/v1/admin/questions/{q_id}",
            headers=admin_headers,
            json={"difficulty": "Hard"},
        )
        assert q_edit.status_code == 200
        assert q_edit.json()["difficulty"] == "Hard"

        q_del = client.delete(f"/api/v1/admin/questions/{q_id}", headers=admin_headers)
        assert q_del.status_code == 200
    finally:
        _cleanup_user(user_email)
        _cleanup_user(admin_email)
