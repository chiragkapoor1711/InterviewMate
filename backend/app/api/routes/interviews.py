from datetime import date
from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.auth import MessageResponse
from app.schemas.interview import (
    CompleteInterviewRequest,
    ConfigureInterviewRequest,
    InterviewConfigPayload,
    InterviewOptionsResponse,
    InterviewReportResponse,
    InterviewResponse,
    InterviewSessionDetail,
    PaginatedInterviewsResponse,
    PreferenceResponse,
    SubmitAnswerRequest,
    SubmitFollowUpRequest,
)
from app.services.interview_service import (
    complete_interview_session,
    configure_interview,
    delete_user_interview,
    get_interview_options,
    get_interview_report,
    get_interview_session,
    get_user_preferences,
    list_interview_history,
    list_user_interviews,
    start_interview_session,
    submit_interview_answer,
    submit_interview_follow_up,
    upsert_user_preferences,
)
from app.services.pdf_service import generate_interview_report_pdf

router = APIRouter(prefix="/interviews", tags=["Interviews"])


@router.get(
    "/options",
    response_model=InterviewOptionsResponse,
    summary="List available interview configuration options",
)
def read_interview_options() -> InterviewOptionsResponse:
    return get_interview_options()


@router.get(
    "/preferences",
    response_model=PreferenceResponse,
    summary="Get saved interview preferences for current user",
)
def read_preferences(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PreferenceResponse:
    return get_user_preferences(db, current_user.id)


@router.put(
    "/preferences",
    response_model=PreferenceResponse,
    summary="Save default interview preferences for current user",
)
def save_preferences(
    payload: InterviewConfigPayload,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PreferenceResponse:
    return upsert_user_preferences(db, current_user.id, payload)


@router.post(
    "/configure",
    response_model=InterviewResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Validate and save a configured interview preset",
)
def create_configured_interview(
    payload: ConfigureInterviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InterviewResponse:
    return configure_interview(db, current_user.id, payload)


@router.post(
    "",
    response_model=InterviewSessionDetail,
    status_code=status.HTTP_201_CREATED,
    summary="Create and start an in-progress mock interview session",
)
def create_interview_session(
    payload: ConfigureInterviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InterviewSessionDetail:
    return start_interview_session(db, current_user.id, payload)


@router.get(
    "",
    response_model=list[InterviewResponse],
    summary="List interviews for current user",
)
def read_user_interviews(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[InterviewResponse]:
    return list_user_interviews(db, current_user.id)


@router.get(
    "/history",
    response_model=PaginatedInterviewsResponse,
    summary="List paginated and filtered interview history for current user",
)
def read_interview_history(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    search: str | None = Query(default=None, max_length=120),
    role: str | None = Query(default=None, max_length=120),
    category: str | None = Query(default=None, max_length=50),
    status_filter: str | None = Query(default=None, alias="status", max_length=30),
    date_from: date | None = Query(default=None),
    date_to: date | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PaginatedInterviewsResponse:
    return list_interview_history(
        db,
        current_user.id,
        page=page,
        page_size=page_size,
        search=search,
        role=role,
        category=category,
        status_filter=status_filter,
        date_from=date_from,
        date_to=date_to,
    )


@router.get(
    "/{interview_id}",
    response_model=InterviewSessionDetail,
    summary="Get full interview session state and questions",
)
def read_interview_session(
    interview_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InterviewSessionDetail:
    return get_interview_session(db, current_user.id, interview_id)


@router.delete(
    "/{interview_id}",
    response_model=MessageResponse,
    summary="Delete an interview owned by the current user",
)
def delete_interview(
    interview_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    delete_user_interview(db, current_user.id, interview_id)
    return MessageResponse(message="Interview deleted successfully.")


@router.post(
    "/{interview_id}/answers",
    response_model=InterviewSessionDetail,
    summary="Submit an answer for the current question in sequence",
)
def submit_answer(
    interview_id: int,
    payload: SubmitAnswerRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InterviewSessionDetail:
    return submit_interview_answer(db, current_user.id, interview_id, payload)


@router.post(
    "/{interview_id}/follow-up",
    response_model=InterviewSessionDetail,
    summary="Submit an answer to the dynamic AI follow-up question",
)
def submit_follow_up(
    interview_id: int,
    payload: SubmitFollowUpRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InterviewSessionDetail:
    return submit_interview_follow_up(db, current_user.id, interview_id, payload)


@router.post(
    "/{interview_id}/complete",
    response_model=InterviewSessionDetail,
    summary="Complete or abandon an in-progress interview session",
)
def complete_interview(
    interview_id: int,
    payload: CompleteInterviewRequest | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InterviewSessionDetail:
    abandoned = payload.abandoned if payload is not None else False
    return complete_interview_session(
        db, current_user.id, interview_id, abandoned=abandoned
    )


@router.get(
    "/{interview_id}/report",
    response_model=InterviewReportResponse,
    summary="Get persisted evaluation report for a completed interview",
)
def read_interview_report(
    interview_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InterviewReportResponse:
    return get_interview_report(db, current_user.id, interview_id)


@router.get(
    "/{interview_id}/report/pdf",
    summary="Download evaluation report as PDF",
)
def download_interview_report_pdf(
    interview_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    report = get_interview_report(db, current_user.id, interview_id)
    pdf_bytes = generate_interview_report_pdf(report, current_user)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="interviewmate-report-{interview_id}.pdf"'
        },
    )
