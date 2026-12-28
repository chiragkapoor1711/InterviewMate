from fastapi.testclient import TestClient

from app.core.database import SessionLocal
from app.main import app
from app.seeds.seed_questions import ALL_SEED_QUESTIONS, seed_questions

client = TestClient(app)


def test_seed_dataset_uniqueness_and_idempotency() -> None:
    assert len(ALL_SEED_QUESTIONS) >= 200
    unique_texts = {q["question_text"] for q in ALL_SEED_QUESTIONS}
    assert len(unique_texts) == len(ALL_SEED_QUESTIONS)

    with SessionLocal() as db:
        inserted, total = seed_questions(db)
        assert inserted == 0
        assert total >= 200


def test_list_questions_pagination() -> None:
    res = client.get("/api/v1/questions?page=1&page_size=10")
    assert res.status_code == 200
    data = res.json()
    assert data["total"] >= 200
    assert data["page"] == 1
    assert data["page_size"] == 10
    assert len(data["items"]) == 10
    assert data["total_pages"] >= 20

    page2 = client.get("/api/v1/questions?page=2&page_size=10")
    assert page2.status_code == 200
    assert page2.json()["items"][0]["id"] != data["items"][0]["id"]


def test_question_filtering_and_search() -> None:
    by_role = client.get("/api/v1/questions", params={"role": "Python Developer", "page_size": 50})
    assert by_role.status_code == 200
    role_data = by_role.json()
    assert role_data["total"] == 20
    assert all(q["role"] == "Python Developer" for q in role_data["items"])

    by_cat = client.get("/api/v1/questions", params={"category": "Coding", "page_size": 50})
    assert by_cat.status_code == 200
    cat_data = by_cat.json()
    assert cat_data["total"] == 40
    assert all(q["category"] == "Coding" for q in cat_data["items"])

    by_diff = client.get("/api/v1/questions", params={"difficulty": "Hard", "page_size": 50})
    assert by_diff.status_code == 200
    assert all(q["difficulty"] == "Hard" for q in by_diff.json()["items"])

    by_search = client.get("/api/v1/questions", params={"search": "Global Interpreter Lock"})
    assert by_search.status_code == 200
    assert by_search.json()["total"] >= 1

    empty_search = client.get("/api/v1/questions", params={"search": "zzzz-nonexistent-query-999"})
    assert empty_search.status_code == 200
    assert empty_search.json()["total"] == 0
    assert empty_search.json()["items"] == []


def test_question_detail_and_not_found() -> None:
    listing = client.get("/api/v1/questions?page=1&page_size=1")
    first_id = listing.json()["items"][0]["id"]

    detail = client.get(f"/api/v1/questions/{first_id}")
    assert detail.status_code == 200
    data = detail.json()
    assert data["id"] == first_id
    assert len(data["expected_concepts"]) >= 1
    assert len(data["evaluation_keywords"]) >= 1
    assert len(data["sample_answer"]) > 20

    missing = client.get("/api/v1/questions/999999")
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "question_not_found"


def test_roles_and_categories_endpoints() -> None:
    roles_res = client.get("/api/v1/roles")
    assert roles_res.status_code == 200
    roles = roles_res.json()["items"]
    assert len(roles) == 10

    cats_res = client.get("/api/v1/categories")
    assert cats_res.status_code == 200
    cats = cats_res.json()["items"]
    assert {c["name"] for c in cats} == {
        "Technical",
        "HR",
        "Behavioral",
        "Coding",
        "Role-based",
    }
