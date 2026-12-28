from collections import Counter
from datetime import datetime, timezone
from fastapi import status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import AppException
from app.models.interview import Interview
from app.models.question import Question
from app.models.roadmap import LearningRoadmap, LearningTask
from app.schemas.roadmap import LearningRoadmapResponse, LearningTaskResponse


def _to_roadmap_response(rm: LearningRoadmap) -> LearningRoadmapResponse:
    tasks = [LearningTaskResponse.model_validate(t) for t in rm.tasks]
    total = len(tasks)
    completed = sum(1 for t in tasks if t.is_completed)
    pct = round((completed / total) * 100.0, 1) if total > 0 else 0.0
    return LearningRoadmapResponse(
        id=rm.id,
        title=rm.title,
        target_role=rm.target_role,
        weak_topics=rm.weak_topics,
        completed_tasks=completed,
        total_tasks=total,
        completion_pct=pct,
        tasks=tasks,
        created_at=rm.created_at,
    )


def generate_personalized_roadmap(
    db: Session, *, user_id: int, target_role: str
) -> LearningRoadmapResponse:
    """Analyze past interviews to identify weak topics and create a 5-day roadmap."""
    interviews = db.scalars(
        select(Interview)
        .options(selectinload(Interview.session_questions))
        .where(Interview.user_id == user_id)
        .order_by(desc(Interview.created_at))
        .limit(15)
    ).all()

    missing_counter: Counter[str] = Counter()
    for iv in interviews:
        for sq in iv.session_questions:
            for concept in sq.missing_concepts or []:
                missing_counter[concept] += 1

    if missing_counter:
        weak_topics = [topic for topic, _ in missing_counter.most_common(5)]
    else:
        weak_topics = [
            "Core Technical Fundamentals",
            "Problem Decomposition & Edge Cases",
            "System Trade-offs & Scalability",
            "STAR Behavioral Storytelling",
            "Timed Mock Rehearsal",
        ]

    # Recommend relevant questions from MySQL Question Bank
    role_questions = db.scalars(
        select(Question)
        .where(Question.is_active.is_(True), Question.role == target_role)
        .limit(15)
    ).all()
    if len(role_questions) < 5:
        role_questions = db.scalars(
            select(Question).where(Question.is_active.is_(True)).limit(15)
        ).all()

    q_ids = [q.id for q in role_questions]

    roadmap = LearningRoadmap(
        user_id=user_id,
        title=f"{target_role} — 5-Day Focused Preparation Plan",
        target_role=target_role,
        weak_topics=weak_topics,
    )
    db.add(roadmap)
    db.flush()

    for day_idx in range(1, 6):
        topic = weak_topics[(day_idx - 1) % len(weak_topics)]
        rec_slice = q_ids[(day_idx - 1) * 2 : (day_idx - 1) * 2 + 2] or q_ids[:2]
        db.add(
            LearningTask(
                roadmap_id=roadmap.id,
                user_id=user_id,
                day_number=day_idx,
                topic=topic,
                title=f"Day {day_idx}: Master {topic}",
                description=(
                    f"Review core principles of '{topic}' and practice the recommended "
                    f"Question Bank prompts for {target_role}."
                ),
                recommended_question_ids=rec_slice,
                is_completed=False,
            )
        )

    db.commit()
    created = db.scalar(
        select(LearningRoadmap)
        .options(selectinload(LearningRoadmap.tasks))
        .where(LearningRoadmap.id == roadmap.id)
    )
    return _to_roadmap_response(created)


def get_latest_roadmap(db: Session, user_id: int) -> LearningRoadmapResponse | None:
    rm = db.scalar(
        select(LearningRoadmap)
        .options(selectinload(LearningRoadmap.tasks))
        .where(LearningRoadmap.user_id == user_id)
        .order_by(desc(LearningRoadmap.created_at), desc(LearningRoadmap.id))
    )
    if rm is None:
        return None
    return _to_roadmap_response(rm)


def toggle_roadmap_task(
    db: Session, *, user_id: int, task_id: int, is_completed: bool
) -> LearningTaskResponse:
    task = db.scalar(
        select(LearningTask).where(
            LearningTask.id == task_id, LearningTask.user_id == user_id
        )
    )
    if task is None:
        raise AppException(
            message="Roadmap task not found.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="task_not_found",
        )
    task.is_completed = is_completed
    task.completed_at = datetime.now(timezone.utc) if is_completed else None
    db.commit()
    db.refresh(task)
    return LearningTaskResponse.model_validate(task)
