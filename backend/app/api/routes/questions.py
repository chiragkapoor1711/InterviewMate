from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.question import (
    FacetListResponse,
    PaginatedQuestionsResponse,
    QuestionDetail,
)
from app.services.question_service import (
    get_question_by_id,
    list_categories,
    list_questions,
    list_roles,
)

router = APIRouter(tags=["Question Bank"])


@router.get(
    "/questions",
    response_model=PaginatedQuestionsResponse,
    summary="List paginated and filtered interview questions",
)
def read_questions(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    search: str | None = Query(default=None, max_length=200),
    role: str | None = Query(default=None, max_length=100),
    category: str | None = Query(default=None, max_length=50),
    difficulty: str | None = Query(default=None, max_length=20),
    experience_level: str | None = Query(default=None, max_length=40),
    db: Session = Depends(get_db),
) -> PaginatedQuestionsResponse:
    return list_questions(
        db,
        page=page,
        page_size=page_size,
        search=search,
        role=role,
        category=category,
        difficulty=difficulty,
        experience_level=experience_level,
    )


@router.get(
    "/questions/{question_id}",
    response_model=QuestionDetail,
    summary="Get full detail for a single interview question",
)
def read_question_detail(
    question_id: int,
    db: Session = Depends(get_db),
) -> QuestionDetail:
    return get_question_by_id(db, question_id)


@router.get(
    "/roles",
    response_model=FacetListResponse,
    summary="List available roles from the question bank",
)
def read_roles(db: Session = Depends(get_db)) -> FacetListResponse:
    return list_roles(db)


@router.get(
    "/categories",
    response_model=FacetListResponse,
    summary="List available question categories from the question bank",
)
def read_categories(db: Session = Depends(get_db)) -> FacetListResponse:
    return list_categories(db)
