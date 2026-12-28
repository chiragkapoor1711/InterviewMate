from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import delete

from app.ai.ai_factory import get_ai_provider
from app.ai.gemini_provider import GeminiProvider
from app.ai.mock_ai import MockAIProvider
from app.core.config import get_settings
from app.core.database import SessionLocal
from app.main import app
from app.models.user import User

client = TestClient(app)


def _create_user_headers() -> tuple[str, dict[str, str]]:
    email = f"eval-{uuid4().hex[:10]}@example.com"
    res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Eval Tester",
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


def test_ai_factory_returns_configured_provider() -> None:
    provider = get_ai_provider()
    expected_name = get_settings().AI_PROVIDER.strip().lower()
    if expected_name == "gemini":
        assert isinstance(provider, GeminiProvider)
        assert provider.is_llm is True
    else:
        assert isinstance(provider, MockAIProvider)
        assert provider.is_llm is False


def test_mock_ai_scoring_model_bounds_and_empty_answer() -> None:
    provider = MockAIProvider()

    empty_res = provider.evaluate_answer(
        question_text="Explain Python GIL.",
        category="Technical",
        difficulty="Medium",
        expected_concepts=["CPython memory management", "I/O-bound vs CPU-bound"],
        evaluation_keywords=["GIL", "threading", "multiprocessing"],
        sample_answer="...",
        answer_text="",
    )
    assert empty_res.score == 0.0
    assert empty_res.matched_concepts == []
    assert len(empty_res.missing_concepts) == 2
    assert empty_res.evaluation_method == "rule_based"

    rich_answer = (
        "In CPython, the GIL protects memory management and reference counting so only one "
        "thread executes bytecode at a time. Therefore, threading still works well for I/O-bound "
        "workloads because threads release the GIL while waiting. However, for CPU-bound tasks, "
        "the trade-off is to use multiprocessing or ProcessPoolExecutor to achieve true parallelism "
        "across cores, for example in heavy numerical computation."
    )
    rich_res = provider.evaluate_answer(
        question_text="Explain Python GIL.",
        category="Technical",
        difficulty="Medium",
        expected_concepts=["CPython memory management", "I/O-bound vs CPU-bound"],
        evaluation_keywords=["GIL", "threading", "multiprocessing", "I/O-bound", "CPU-bound"],
        sample_answer="...",
        answer_text=rich_answer,
    )
    assert 0.0 <= rich_res.keyword_score <= 30.0
    assert 0.0 <= rich_res.completeness_score <= 25.0
    assert 0.0 <= rich_res.accuracy_score <= 25.0
    assert 0.0 <= rich_res.clarity_score <= 20.0
    assert rich_res.score >= 75.0
    assert "Rule-based evaluation" in rich_res.feedback


def test_end_to_end_evaluation_and_report_api() -> None:
    email, headers = _create_user_headers()
    try:
        create_res = client.post(
            "/api/v1/interviews",
            headers=headers,
            json={
                "job_role": "Backend Developer",
                "experience_level": "1-3 years",
                "interview_type": "Technical",
                "difficulty": "Medium",
                "question_count": 5,
                "answer_mode": "Voice",
                "duration_minutes": 20,
            },
        )
        assert create_res.status_code == 201
        session = create_res.json()
        interview_id = session["id"]
        assert session["answer_mode"] == "Voice"

        # Report unavailable before completion
        premature = client.get(
            f"/api/v1/interviews/{interview_id}/report",
            headers=headers,
        )
        assert premature.status_code == 400
        assert premature.json()["error"]["code"] == "interview_not_completed"

        # Submit answers + follow-ups for all 5 questions
        for q in session["questions"]:
            ans = client.post(
                f"/api/v1/interviews/{interview_id}/answers",
                headers=headers,
                json={
                    "order_index": q["order_index"],
                    "answer_text": (
                        "First, we consider database indexing, ACID transactions, and query latency. "
                        "Because trade-offs exist between read speed and write overhead, we measure with EXPLAIN."
                    ),
                },
            )
            assert ans.status_code == 200
            updated_q = next(
                item for item in ans.json()["questions"] if item["order_index"] == q["order_index"]
            )
            if updated_q.get("follow_up_question"):
                fu = client.post(
                    f"/api/v1/interviews/{interview_id}/follow-up",
                    headers=headers,
                    json={
                        "order_index": q["order_index"],
                        "follow_up_answer": "We also add connection pooling, timeouts, and composite indexes.",
                    },
                )
                assert fu.status_code == 200

        comp = client.post(
            f"/api/v1/interviews/{interview_id}/complete",
            headers=headers,
            json={"abandoned": False},
        )
        assert comp.status_code == 200

        report_res = client.get(
            f"/api/v1/interviews/{interview_id}/report",
            headers=headers,
        )
        assert report_res.status_code == 200
        report = report_res.json()
        assert report["interview_id"] == interview_id
        assert 0.0 <= report["overall_score"] <= 100.0
        assert len(report["category_scores"]) >= 1
        assert len(report["questions"]) == 5
        assert len(report["strengths"]) >= 1
        assert len(report["improvement_tips"]) >= 1

        # Dashboard overview reflects the real evaluated average score
        ov = client.get("/api/v1/dashboard/overview", headers=headers).json()
        assert ov["completed_interviews"] == 1
        assert ov["average_score"] == report["overall_score"]
    finally:
        _cleanup_user(email)
