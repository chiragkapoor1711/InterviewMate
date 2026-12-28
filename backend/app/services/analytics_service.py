from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone

from pydantic import BaseModel
from sqlalchemy import desc, select
from sqlalchemy.orm import Session, selectinload

from app.models.interview import Interview
from app.models.interview_question import InterviewQuestion


class ScoreProgressionItem(BaseModel):
    label: str
    date: str
    score: float
    role: str
    interview_type: str


class CategoryPerformanceItem(BaseModel):
    category: str
    average_score: float
    count: int


class SkillStatItem(BaseModel):
    concept: str
    count: int


class ActivityDayItem(BaseModel):
    date: str
    label: str
    count: int


class PerformanceAnalyticsResponse(BaseModel):
    average_score: float | None
    technical_score: float | None = None
    communication_score: float | None = None
    problem_solving_score: float | None = None
    total_interviews: int
    completed_interviews: int
    score_progression: list[ScoreProgressionItem]
    category_performance: list[CategoryPerformanceItem]
    strongest_skills: list[SkillStatItem]
    weakest_skills: list[SkillStatItem]
    recent_activity: list[ActivityDayItem]


def get_user_performance_analytics(
    db: Session, user_id: int
) -> PerformanceAnalyticsResponse:
    """Compute real performance analytics from the user's database records."""
    rows = db.scalars(
        select(Interview)
        .options(
            selectinload(Interview.session_questions).selectinload(
                InterviewQuestion.question
            )
        )
        .where(Interview.user_id == user_id)
        .order_by(desc(Interview.created_at), desc(Interview.id))
    ).all()

    total_interviews = len(rows)
    completed_rows = [r for r in rows if r.status == "completed"]
    completed_interviews = len(completed_rows)

    scored_completed = [r for r in completed_rows if r.score is not None]
    average_score = (
        round(sum(r.score for r in scored_completed) / len(scored_completed), 1)
        if scored_completed
        else None
    )

    chronological = sorted(
        scored_completed, key=lambda r: r.completed_at or r.created_at
    )
    score_progression = [
        ScoreProgressionItem(
            label=f"#{idx + 1}",
            date=(r.completed_at or r.created_at).strftime("%b %d"),
            score=round(float(r.score), 1),
            role=r.custom_role if r.job_role == "Custom Role" and r.custom_role else r.job_role,
            interview_type=r.interview_type,
        )
        for idx, r in enumerate(chronological)
    ]

    cat_buckets: dict[str, list[float]] = defaultdict(list)
    matched_counter: Counter[str] = Counter()
    missing_counter: Counter[str] = Counter()
    tech_pcts: list[float] = []
    comm_pcts: list[float] = []
    ps_pcts: list[float] = []

    for r in rows:
        if r.status in {"completed", "abandoned"}:
            for sq in r.session_questions:
                if sq.score is not None and sq.question is not None:
                    cat_buckets[sq.question.category].append(sq.score)
                if sq.accuracy_score is not None and sq.keyword_score is not None:
                    tech_pcts.append(((sq.accuracy_score + sq.keyword_score) / 55.0) * 100.0)
                if sq.clarity_score is not None:
                    comm_pcts.append((sq.clarity_score / 20.0) * 100.0)
                if sq.completeness_score is not None:
                    ps_pcts.append((sq.completeness_score / 25.0) * 100.0)
                for c in sq.matched_concepts or []:
                    matched_counter[c] += 1
                for c in sq.missing_concepts or []:
                    missing_counter[c] += 1

    category_performance = [
        CategoryPerformanceItem(
            category=cat,
            average_score=round(sum(vals) / len(vals), 1),
            count=len(vals),
        )
        for cat, vals in sorted(cat_buckets.items())
    ]

    strongest_skills = [
        SkillStatItem(concept=concept, count=count)
        for concept, count in matched_counter.most_common(6)
    ]
    weakest_skills = [
        SkillStatItem(concept=concept, count=count)
        for concept, count in missing_counter.most_common(6)
    ]

    today = datetime.now(timezone.utc).date()
    day_counts: dict[str, int] = {
        (today - timedelta(days=offset)).isoformat(): 0
        for offset in range(6, -1, -1)
    }
    for r in rows:
        dt = r.created_at
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        key = dt.date().isoformat()
        if key in day_counts:
            day_counts[key] += 1

    recent_activity = [
        ActivityDayItem(
            date=(today - timedelta(days=offset)).isoformat(),
            label=(today - timedelta(days=offset)).strftime("%a"),
            count=day_counts[(today - timedelta(days=offset)).isoformat()],
        )
        for offset in range(6, -1, -1)
    ]

    return PerformanceAnalyticsResponse(
        average_score=average_score,
        technical_score=round(sum(tech_pcts) / len(tech_pcts), 1) if tech_pcts else None,
        communication_score=round(sum(comm_pcts) / len(comm_pcts), 1) if comm_pcts else None,
        problem_solving_score=round(sum(ps_pcts) / len(ps_pcts), 1) if ps_pcts else None,
        total_interviews=total_interviews,
        completed_interviews=completed_interviews,
        score_progression=score_progression,
        category_performance=category_performance,
        strongest_skills=strongest_skills,
        weakest_skills=weakest_skills,
        recent_activity=recent_activity,
    )
