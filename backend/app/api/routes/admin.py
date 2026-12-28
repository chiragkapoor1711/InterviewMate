from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.core.database import get_db
from app.models.catalog import Category, JobRole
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
    UserRoleUpdateRequest,
    UserStatusUpdateRequest,
)
from app.schemas.auth import MessageResponse
from app.schemas.question import QuestionDetail
from app.services.admin_service import (
    create_catalog_item,
    create_question_admin,
    delete_catalog_item,
    delete_question_admin,
    get_admin_overview,
    get_user_detail_admin,
    list_catalog_items,
    list_contacts_admin,
    list_recent_interviews_admin,
    list_users_admin,
    update_catalog_item,
    update_question_admin,
    update_user_role_admin,
    update_user_status_admin,
)

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/overview", response_model=AdminOverviewResponse)
def read_admin_overview(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminOverviewResponse:
    return get_admin_overview(db)


@router.get("/users", response_model=PaginatedUsersResponse)
def read_admin_users(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=50),
    search: str | None = Query(default=None, max_length=120),
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> PaginatedUsersResponse:
    return list_users_admin(db, page=page, page_size=page_size, search=search)


@router.get("/users/{user_id}", response_model=AdminUserDetail)
def read_admin_user_detail(
    user_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminUserDetail:
    return get_user_detail_admin(db, user_id)


@router.patch("/users/{user_id}/status", response_model=AdminUserItem)
def toggle_user_status(
    user_id: int,
    payload: UserStatusUpdateRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminUserItem:
    return update_user_status_admin(
        db,
        admin_user=admin_user,
        target_user_id=user_id,
        is_active=payload.is_active,
    )


@router.patch("/users/{user_id}/role", response_model=AdminUserItem)
def change_user_role(
    user_id: int,
    payload: UserRoleUpdateRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminUserItem:
    return update_user_role_admin(
        db,
        admin_user=admin_user,
        target_user_id=user_id,
        role=payload.role,
    )


@router.get("/interviews", response_model=list[AdminInterviewItem])
def read_admin_interviews(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[AdminInterviewItem]:
    return list_recent_interviews_admin(db)


@router.get("/contacts", response_model=list[AdminContactItem])
def read_admin_contacts(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[AdminContactItem]:
    return list_contacts_admin(db)


# ---- Job Roles ----

@router.get("/roles", response_model=list[CatalogItemResponse])
def read_admin_roles(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[CatalogItemResponse]:
    return list_catalog_items(db, JobRole)


@router.post(
    "/roles",
    response_model=CatalogItemResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_admin_role(
    payload: CatalogCreateRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> CatalogItemResponse:
    return create_catalog_item(db, JobRole, payload)


@router.patch("/roles/{role_id}", response_model=CatalogItemResponse)
def update_admin_role(
    role_id: int,
    payload: CatalogUpdateRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> CatalogItemResponse:
    return update_catalog_item(db, JobRole, role_id, payload)


@router.delete("/roles/{role_id}", response_model=MessageResponse)
def delete_admin_role(
    role_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> MessageResponse:
    delete_catalog_item(db, JobRole, role_id)
    return MessageResponse(message="Job role deleted.")


# ---- Categories ----

@router.get("/categories", response_model=list[CatalogItemResponse])
def read_admin_categories(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[CatalogItemResponse]:
    return list_catalog_items(db, Category)


@router.post(
    "/categories",
    response_model=CatalogItemResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_admin_category(
    payload: CatalogCreateRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> CatalogItemResponse:
    return create_catalog_item(db, Category, payload)


@router.patch("/categories/{category_id}", response_model=CatalogItemResponse)
def update_admin_category(
    category_id: int,
    payload: CatalogUpdateRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> CatalogItemResponse:
    return update_catalog_item(db, Category, category_id, payload)


@router.delete("/categories/{category_id}", response_model=MessageResponse)
def delete_admin_category(
    category_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> MessageResponse:
    delete_catalog_item(db, Category, category_id)
    return MessageResponse(message="Category deleted.")


# ---- Questions CRUD ----

@router.post(
    "/questions",
    response_model=QuestionDetail,
    status_code=status.HTTP_201_CREATED,
)
def create_admin_question(
    payload: AdminQuestionCreateRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> QuestionDetail:
    return create_question_admin(db, payload)


@router.put("/questions/{question_id}", response_model=QuestionDetail)
def update_admin_question(
    question_id: int,
    payload: AdminQuestionUpdateRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> QuestionDetail:
    return update_question_admin(db, question_id, payload)


@router.delete("/questions/{question_id}", response_model=MessageResponse)
def delete_admin_question(
    question_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> MessageResponse:
    delete_question_admin(db, question_id)
    return MessageResponse(message="Question deleted.")
