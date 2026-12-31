import json
from collections import Counter
from datetime import datetime, timezone
from fastapi import status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session, selectinload

from app.ai.ai_factory import get_ai_provider
from app.core.exceptions import AppException
from app.models.interview import Interview
from app.models.question import Question
from app.models.roadmap import LearningRoadmap, LearningTask
from app.schemas.roadmap import LearningRoadmapResponse, LearningTaskResponse

_ROLE_DEFAULT_TOPICS: dict[str, list[str]] = {
    "Software Engineer": [
        "Data Structures & Complexity Analysis",
        "Database Indexing & Query Optimization",
        "REST API Design & Pagination Strategies",
        "Concurrency, Caching & System Design",
        "Behavioral STAR Stories & Code Walkthroughs",
    ],
    "Backend Developer": [
        "RESTful APIs, Auth & Rate Limiting",
        "SQL Joins, Indexing & Transactions",
        "Caching (Redis) & Async Job Queues",
        "Microservices, Concurrency & Error Handling",
        "System Design Trade-offs & Behavioral Prep",
    ],
    "Frontend Developer": [
        "JavaScript Event Loop, Closures & Async/Await",
        "React State, Hooks & Rendering Performance",
        "CSS Layout (Flexbox/Grid) & Responsive Design",
        "Web Accessibility, Security (XSS/CSRF) & Caching",
        "Component Architecture & Behavioral Prep",
    ],
    "Python Developer": [
        "Python Data Model, Generators & Decorators",
        "Concurrency (asyncio, Threading & Multiprocessing)",
        "FastAPI / Django ORM & Query Optimization",
        "Testing (Pytest), Typing & Packaging",
        "System Design & Behavioral STAR Prep",
    ],
}


def _fallback_day_topics(topic: str, target_role: str) -> str:
    lower = topic.lower()
    if "pagination" in lower:
        bullets = [
            "Offset/Limit vs. Cursor (Keyset) pagination trade-offs",
            "Designing consistent sort keys and handling concurrent inserts",
            "Response metadata (next_cursor, has_more, total_count costs)",
            "Indexing ORDER BY columns for fast page queries",
        ]
    elif "index" in lower or "query" in lower or "database" in lower or "sql" in lower:
        bullets = [
            "B-Tree vs. Hash indexes and composite index column order",
            "Reading EXPLAIN plans to spot full table scans",
            "Avoiding N+1 queries with joins and eager loading",
            "Transactions, isolation levels, and deadlock prevention",
        ]
    elif "rest" in lower or "api" in lower:
        bullets = [
            "Resource naming, HTTP methods, and idempotency",
            "Status codes, validation errors, and versioning strategies",
            "Authentication (JWT/OAuth2) and rate limiting patterns",
            "Payload design, filtering, sorting, and caching headers",
        ]
    elif "concurren" in lower or "async" in lower or "thread" in lower:
        bullets = [
            "Processes vs. threads vs. async event loops",
            "Race conditions, locks/mutexes, and atomic operations",
            "Thread pools, connection pools, and backpressure",
            "Debugging deadlocks and timeout handling",
        ]
    else:
        bullets = [
            f"Core concepts and mental models of {topic}",
            f"Common {target_role} real-world use cases and trade-offs",
            f"Edge cases, failure modes, and performance considerations",
            f"Walk through 2-3 practical examples aloud",
        ]
    return "\n".join(f"• {b}" for b in bullets)


def _generate_ai_day_plans(
    target_role: str, weak_topics: list[str]
) -> list[dict] | None:
    provider = get_ai_provider()
    if not (provider.is_llm and hasattr(provider, "_call_gemini")):
        return None
    prompt = (
        f"Create a practical 5-day interview study roadmap for a '{target_role}' candidate. "
        f"Focus on these priority topics: {', '.join(weak_topics)}.\n"
        "Return ONLY a JSON array of 5 objects, one for each day (1 to 5), each with:\n"
        '- "day": integer (1 to 5)\n'
        '- "topic": string (short topic name)\n'
        '- "title": string (e.g. "Day 1: Pagination & API Design")\n'
        '- "subtopics": array of 3 to 4 concise, specific sub-topics/concepts to study that day\n'
    )
    try:
        raw = provider._call_gemini(prompt, json_mode=True, timeout=15.0)
        parsed = json.loads(raw)
        if isinstance(parsed, list) and len(parsed) == 5:
            return parsed
    except Exception:
        return None
    return None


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
        weak_topics = _ROLE_DEFAULT_TOPICS.get(
            target_role,
            [
                "Core Technical Fundamentals",
                "Problem Decomposition & Edge Cases",
                "Database & API Design Patterns",
                "System Trade-offs & Scalability",
                "STAR Behavioral Storytelling",
            ],
        )

    # Keep recommended question IDs in DB for compatibility, without forcing UI redirects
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
    ai_days = _generate_ai_day_plans(target_role, weak_topics)

    roadmap = LearningRoadmap(
        user_id=user_id,
        title=f"{target_role} — 5-Day Focused Preparation Plan",
        target_role=target_role,
        weak_topics=weak_topics,
    )
    db.add(roadmap)
    db.flush()

    for day_idx in range(1, 6):
        fallback_topic = weak_topics[(day_idx - 1) % len(weak_topics)]
        rec_slice = q_ids[(day_idx - 1) * 2 : (day_idx - 1) * 2 + 2] or q_ids[:2]

        ai_day = ai_days[day_idx - 1] if ai_days else None
        if isinstance(ai_day, dict) and ai_day.get("subtopics"):
            topic = str(ai_day.get("topic") or fallback_topic)[:120]
            title = str(ai_day.get("title") or f"Day {day_idx}: {topic}")[:200]
            subtopics = [str(s).strip() for s in ai_day["subtopics"] if str(s).strip()]
            description = "\n".join(f"• {s}" for s in subtopics) or _fallback_day_topics(
                topic, target_role
            )
        else:
            topic = fallback_topic
            title = f"Day {day_idx}: {topic}"
            description = _fallback_day_topics(topic, target_role)

        db.add(
            LearningTask(
                roadmap_id=roadmap.id,
                user_id=user_id,
                day_number=day_idx,
                topic=topic,
                title=title,
                description=description,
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
