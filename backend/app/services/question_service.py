import math
from fastapi import status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.exceptions import AppException
from app.models.question import Question
from app.schemas.question import (
    FacetCount,
    FacetListResponse,
    PaginatedQuestionsResponse,
    QuestionDetail,
    QuestionSummary,
)


def list_questions(
    db: Session,
    *,
    page: int = 1,
    page_size: int = 12,
    search: str | None = None,
    role: str | None = None,
    category: str | None = None,
    difficulty: str | None = None,
    experience_level: str | None = None,
) -> PaginatedQuestionsResponse:
    """Query active questions with pagination, search, and facet filtering."""
    filters = [Question.is_active.is_(True)]

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        filters.append(
            or_(
                Question.question_text.ilike(pattern),
                Question.role.ilike(pattern),
                Question.category.ilike(pattern),
            )
        )
    if role and role.strip():
        filters.append(Question.role == role.strip())
    if category and category.strip():
        filters.append(Question.category == category.strip())
    if difficulty and difficulty.strip():
        filters.append(Question.difficulty == difficulty.strip())
    if experience_level and experience_level.strip():
        filters.append(Question.experience_level == experience_level.strip())

    total = db.scalar(select(func.count(Question.id)).where(*filters)) or 0
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    rows = db.scalars(
        select(Question)
        .where(*filters)
        .order_by(Question.id.asc())
        .offset(offset)
        .limit(page_size)
    ).all()

    return PaginatedQuestionsResponse(
        items=[QuestionSummary.model_validate(row) for row in rows],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


def get_question_by_id(db: Session, question_id: int) -> QuestionDetail:
    """Fetch a single active question by ID or raise 404."""
    row = db.scalar(
        select(Question).where(
            Question.id == question_id,
            Question.is_active.is_(True),
        )
    )
    if row is None:
        raise AppException(
            message="Question not found.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="question_not_found",
        )
    return QuestionDetail.model_validate(row)


def list_roles(db: Session) -> FacetListResponse:
    """Return active roles with their question counts."""
    rows = db.execute(
        select(Question.role, func.count(Question.id))
        .where(Question.is_active.is_(True))
        .group_by(Question.role)
        .order_by(Question.role.asc())
    ).all()
    return FacetListResponse(
        items=[FacetCount(name=role, question_count=count) for role, count in rows]
    )


def list_categories(db: Session) -> FacetListResponse:
    """Return active categories with their question counts."""
    rows = db.execute(
        select(Question.category, func.count(Question.id))
        .where(Question.is_active.is_(True))
        .group_by(Question.category)
        .order_by(Question.category.asc())
    ).all()
    return FacetListResponse(
        items=[
            FacetCount(name=category, question_count=count)
            for category, count in rows
        ]
    )
