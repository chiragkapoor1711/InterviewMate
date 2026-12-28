"""Idempotent seed script for the InterviewMate question bank."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.question import Question
from app.seeds.data_part1 import QUESTIONS_PART_1
from app.seeds.data_part2 import QUESTIONS_PART_2

ALL_SEED_QUESTIONS = QUESTIONS_PART_1 + QUESTIONS_PART_2


def seed_questions(db: Session) -> tuple[int, int]:
    """Insert unique seed questions into the database idempotently.

    Returns (inserted_count, total_count).
    """
    existing_texts = set(db.scalars(select(Question.question_text)).all())

    inserted = 0
    for item in ALL_SEED_QUESTIONS:
        if item["question_text"] in existing_texts:
            continue
        db.add(
            Question(
                question_text=item["question_text"],
                role=item["role"],
                category=item["category"],
                difficulty=item["difficulty"],
                experience_level=item["experience_level"],
                expected_concepts=item["expected_concepts"],
                evaluation_keywords=item["evaluation_keywords"],
                sample_answer=item["sample_answer"],
                is_active=True,
            )
        )
        existing_texts.add(item["question_text"])
        inserted += 1

    if inserted > 0:
        db.commit()

    total = len(existing_texts)
    return inserted, total


def main() -> None:
    with SessionLocal() as db:
        inserted, total = seed_questions(db)
        print(f"Seed complete: inserted={inserted}, total_questions={total}")


if __name__ == "__main__":
    main()
