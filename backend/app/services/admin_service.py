import math
from fastapi import status
from sqlalchemy import desc, func, or_, select
from sqlalchemy.orm import Session

from app.core.exceptions import AppException
from app.models.catalog import Category, JobRole
from app.models.contact import ContactInquiry
from app.models.interview import Interview
from app.models.question import Question
from app.models.user import User
from app.schemas.admin import (
    AdminContactItem,
    AdminInterviewItem,
    AdminOverviewResponse,
    AdminQuestionCreateRequest,
    AdminQuestionUpdateRequest,
    AdminUserDetail,
    AdminUserItem,
    CatalogCreateRequest,
    CatalogItemResponse,
    CatalogUpdateRequest,
    PaginatedUsersResponse,
)
from app.schemas.question import QuestionDetail


def get_admin_overview(db: Session) -> AdminOverviewResponse:
    total_users = db.scalar(select(func.count(User.id))) or 0
    active_users = (
        db.scalar(select(func.count(User.id)).where(User.is_active.is_(True))) or 0
    )
    total_questions = db.scalar(select(func.count(Question.id))) or 0
    active_questions = (
        db.scalar(select(func.count(Question.id)).where(Question.is_active.is_(True)))
        or 0
    )
    total_interviews = db.scalar(select(func.count(Interview.id))) or 0
    completed_interviews = (
        db.scalar(
            select(func.count(Interview.id)).where(Interview.status == "completed")
        )
        or 0
    )
    avg_score_raw = db.scalar(
        select(func.avg(Interview.score)).where(
            Interview.status == "completed",
            Interview.score.is_not(None),
        )
    )
    average_score = round(float(avg_score_raw), 1) if avg_score_raw is not None else None

    status_rows = db.execute(
        select(Interview.status, func.count(Interview.id)).group_by(Interview.status)
    ).all()
    interviews_by_status = {st: count for st, count in status_rows}

    return AdminOverviewResponse(
        total_users=total_users,
        active_users=active_users,
        total_questions=total_questions,
        active_questions=active_questions,
        total_interviews=total_interviews,
        completed_interviews=completed_interviews,
        average_score=average_score,
        interviews_by_status=interviews_by_status,
    )


def list_users_admin(
    db: Session, *, page: int = 1, page_size: int = 15, search: str | None = None
) -> PaginatedUsersResponse:
    filters = []
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        filters.append(
            or_(User.full_name.ilike(pattern), User.email.ilike(pattern))
        )

    total = db.scalar(select(func.count(User.id)).where(*filters)) or 0
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    rows = db.scalars(
        select(User)
        .where(*filters)
        .order_by(desc(User.created_at), desc(User.id))
        .offset(offset)
        .limit(page_size)
    ).all()

    return PaginatedUsersResponse(
        items=[AdminUserItem.model_validate(u) for u in rows],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


def get_user_detail_admin(db: Session, user_id: int) -> AdminUserDetail:
    user = db.get(User, user_id)
    if user is None:
        raise AppException(
            message="User not found.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="user_not_found",
        )

    total_interviews = (
        db.scalar(
            select(func.count(Interview.id)).where(Interview.user_id == user_id)
        )
        or 0
    )
    completed_interviews = (
        db.scalar(
            select(func.count(Interview.id)).where(
                Interview.user_id == user_id,
                Interview.status == "completed",
            )
        )
        or 0
    )
    avg_raw = db.scalar(
        select(func.avg(Interview.score)).where(
            Interview.user_id == user_id,
            Interview.status == "completed",
            Interview.score.is_not(None),
        )
    )
    average_score = round(float(avg_raw), 1) if avg_raw is not None else None

    return AdminUserDetail(
        id=user.id,
        full_name=user.full_name,
        email=user.email,
        role=user.role,
        is_active=user.is_active,
        created_at=user.created_at,
        total_interviews=total_interviews,
        completed_interviews=completed_interviews,
        average_score=average_score,
    )


def update_user_status_admin(
    db: Session, *, admin_user: User, target_user_id: int, is_active: bool
) -> AdminUserItem:
    if admin_user.id == target_user_id and not is_active:
        raise AppException(
            message="Administrators cannot deactivate their own account.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="cannot_deactivate_self",
        )

    user = db.get(User, target_user_id)
    if user is None:
        raise AppException(
            message="User not found.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="user_not_found",
        )

    user.is_active = is_active
    db.commit()
    db.refresh(user)
    return AdminUserItem.model_validate(user)


def update_user_role_admin(
    db: Session, *, admin_user: User, target_user_id: int, role: str
) -> AdminUserItem:
    if admin_user.id == target_user_id and role != "admin":
        raise AppException(
            message="Administrators cannot demote their own account.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="cannot_demote_self",
        )
    user = db.get(User, target_user_id)
    if user is None:
        raise AppException(
            message="User not found.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="user_not_found",
        )
    user.role = role
    db.commit()
    db.refresh(user)
    return AdminUserItem.model_validate(user)


def list_recent_interviews_admin(
    db: Session, limit: int = 30
) -> list[AdminInterviewItem]:
    rows = db.execute(
        select(Interview, User)
        .join(User, Interview.user_id == User.id)
        .order_by(desc(Interview.created_at), desc(Interview.id))
        .limit(limit)
    ).all()
    items: list[AdminInterviewItem] = []
    for iv, u in rows:
        eff_role = (
            iv.custom_role
            if iv.job_role == "Custom Role" and iv.custom_role
            else iv.job_role
        )
        items.append(
            AdminInterviewItem(
                id=iv.id,
                user_id=u.id,
                user_email=u.email,
                user_name=u.full_name,
                title=iv.title or f"{eff_role} — {iv.interview_type}",
                effective_role=eff_role,
                interview_type=iv.interview_type,
                difficulty=iv.difficulty,
                status=iv.status,
                score=iv.score,
                created_at=iv.created_at,
            )
        )
    return items


def list_contacts_admin(db: Session, limit: int = 50) -> list[AdminContactItem]:
    rows = db.scalars(
        select(ContactInquiry)
        .order_by(desc(ContactInquiry.created_at), desc(ContactInquiry.id))
        .limit(limit)
    ).all()
    return [AdminContactItem.model_validate(r) for r in rows]


# ---- Catalog Management (Job Roles & Categories) ----

def list_catalog_items(db: Session, model: type[JobRole | Category]) -> list[CatalogItemResponse]:
    rows = db.scalars(select(model).order_by(model.name.asc())).all()
    return [CatalogItemResponse.model_validate(r) for r in rows]


def create_catalog_item(
    db: Session, model: type[JobRole | Category], payload: CatalogCreateRequest
) -> CatalogItemResponse:
    existing = db.scalar(select(model).where(model.name == payload.name))
    if existing is not None:
        raise AppException(
            message=f"'{payload.name}' already exists.",
            status_code=status.HTTP_409_CONFLICT,
            code="duplicate_catalog_item",
        )
    item = model(name=payload.name, is_active=True)
    db.add(item)
    db.commit()
    db.refresh(item)
    return CatalogItemResponse.model_validate(item)


def update_catalog_item(
    db: Session,
    model: type[JobRole | Category],
    item_id: int,
    payload: CatalogUpdateRequest,
) -> CatalogItemResponse:
    item = db.get(model, item_id)
    if item is None:
        raise AppException(
            message="Catalog item not found.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="catalog_item_not_found",
        )
    if payload.name is not None:
        item.name = payload.name
    if payload.is_active is not None:
        item.is_active = payload.is_active
    db.commit()
    db.refresh(item)
    return CatalogItemResponse.model_validate(item)


def delete_catalog_item(
    db: Session, model: type[JobRole | Category], item_id: int
) -> None:
    item = db.get(model, item_id)
    if item is None:
        raise AppException(
            message="Catalog item not found.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="catalog_item_not_found",
        )
    db.delete(item)
    db.commit()


# ---- Question CRUD ----

def create_question_admin(
    db: Session, payload: AdminQuestionCreateRequest
) -> QuestionDetail:
    q = Question(
        question_text=payload.question_text.strip(),
        role=payload.role.strip(),
        category=payload.category.strip(),
        difficulty=payload.difficulty,
        experience_level=payload.experience_level.strip(),
        expected_concepts=payload.expected_concepts,
        evaluation_keywords=payload.evaluation_keywords,
        sample_answer=payload.sample_answer.strip(),
        is_active=payload.is_active,
    )
    db.add(q)
    db.commit()
    db.refresh(q)
    return QuestionDetail.model_validate(q)


def update_question_admin(
    db: Session, question_id: int, payload: AdminQuestionUpdateRequest
) -> QuestionDetail:
    q = db.get(Question, question_id)
    if q is None:
        raise AppException(
            message="Question not found.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="question_not_found",
        )

    updates = payload.model_dump(exclude_unset=True)
    for field, val in updates.items():
        setattr(q, field, val.strip() if isinstance(val, str) else val)

    db.commit()
    db.refresh(q)
    return QuestionDetail.model_validate(q)


def delete_question_admin(db: Session, question_id: int) -> None:
    q = db.get(Question, question_id)
    if q is None:
        raise AppException(
            message="Question not found.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="question_not_found",
        )
    db.delete(q)
    db.commit()
