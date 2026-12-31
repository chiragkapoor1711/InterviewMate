import math
from datetime import date, datetime, time, timedelta, timezone
from fastapi import status
from sqlalchemy import desc, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.ai.ai_factory import get_ai_provider
from app.core.exceptions import AppException
from app.models.interview import Interview
from app.models.interview_question import InterviewQuestion
from app.models.preference import UserPreference
from app.models.question import Question
from app.schemas.interview import (
    ANSWER_MODES,
    DIFFICULTIES,
    DURATIONS,
    EXPERIENCE_LEVELS,
    INTERVIEW_TYPES,
    JOB_ROLES,
    QUESTION_COUNTS,
    ConfigureInterviewRequest,
    DashboardOverviewResponse,
    InterviewConfigPayload,
    InterviewOptionsResponse,
    InterviewReportResponse,
    InterviewResponse,
    InterviewSessionDetail,
    PaginatedInterviewsResponse,
    PerformanceTrendPoint,
    PracticeActivityPoint,
    PreferenceResponse,
    RecommendedArea,
    SessionQuestionItem,
    SubmitAnswerRequest,
    SubmitFollowUpRequest,
)
from app.services.evaluation_service import (
    build_interview_report,
    evaluate_interview,
)


def _as_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)


def _effective_role(job_role: str, custom_role: str | None) -> str:
    if job_role == "Custom Role" and custom_role:
        return custom_role
    return job_role


def _build_title(
    effective_role: str, interview_type: str, difficulty: str
) -> str:
    return f"{effective_role} — {interview_type} ({difficulty})"


def _to_interview_response(
    row: Interview, answered_count: int = 0
) -> InterviewResponse:
    eff_role = _effective_role(row.job_role, row.custom_role)
    title = row.title or _build_title(eff_role, row.interview_type, row.difficulty)
    return InterviewResponse(
        id=row.id,
        title=title,
        job_role=row.job_role,
        custom_role=row.custom_role,
        effective_role=eff_role,
        experience_level=row.experience_level,
        interview_type=row.interview_type,
        difficulty=row.difficulty,
        question_count=row.question_count,
        answer_mode=row.answer_mode,
        language=row.language or "en",
        duration_minutes=row.duration_minutes,
        status=row.status,
        answered_count=answered_count,
        score=row.score,
        created_at=_as_utc(row.created_at),
        completed_at=_as_utc(row.completed_at),
    )


def _to_session_detail(row: Interview) -> InterviewSessionDetail:
    eff_role = _effective_role(row.job_role, row.custom_role)
    title = row.title or _build_title(eff_role, row.interview_type, row.difficulty)
    questions = [
        SessionQuestionItem(
            id=sq.id,
            order_index=sq.order_index,
            question_id=sq.question_id,
            question_text=sq.question.question_text,
            role=sq.question.role,
            category=sq.question.category,
            difficulty=sq.question.difficulty,
            answer_text=sq.answer_text,
            is_submitted=sq.is_submitted,
            submitted_at=sq.submitted_at,
            follow_up_question=sq.follow_up_question,
            follow_up_answer=sq.follow_up_answer,
            follow_up_submitted=sq.follow_up_submitted,
        )
        for sq in row.session_questions
    ]
    answered_count = sum(1 for q in questions if q.is_submitted)

    return InterviewSessionDetail(
        id=row.id,
        title=title,
        job_role=row.job_role,
        custom_role=row.custom_role,
        effective_role=eff_role,
        experience_level=row.experience_level,
        interview_type=row.interview_type,
        difficulty=row.difficulty,
        question_count=row.question_count,
        answer_mode=row.answer_mode,
        language=row.language or "en",
        duration_minutes=row.duration_minutes,
        status=row.status,
        answered_count=answered_count,
        score=row.score,
        created_at=_as_utc(row.created_at),
        completed_at=_as_utc(row.completed_at),
        started_at=_as_utc(row.started_at),
        expires_at=_as_utc(row.expires_at),
        elapsed_seconds=row.elapsed_seconds,
        current_question_index=row.current_question_index,
        current_difficulty=row.current_difficulty or row.difficulty,
        server_now=datetime.now(timezone.utc),
        questions=questions,
    )


def get_interview_options() -> InterviewOptionsResponse:
    return InterviewOptionsResponse(
        job_roles=JOB_ROLES,
        experience_levels=EXPERIENCE_LEVELS,
        interview_types=INTERVIEW_TYPES,
        difficulties=DIFFICULTIES,
        question_counts=QUESTION_COUNTS,
        answer_modes=ANSWER_MODES,
        durations=DURATIONS,
    )


def get_user_preferences(db: Session, user_id: int) -> PreferenceResponse:
    pref = db.scalar(
        select(UserPreference).where(UserPreference.user_id == user_id)
    )
    if pref is None:
        return PreferenceResponse(
            job_role="Software Engineer",
            custom_role=None,
            experience_level="1-3 years",
            interview_type="Technical",
            difficulty="Medium",
            question_count=5,
            answer_mode="Text",
            duration_minutes=20,
            has_saved_preferences=False,
        )

    return PreferenceResponse(
        job_role=pref.default_job_role,
        custom_role=pref.default_custom_role,
        experience_level=pref.default_experience_level,
        interview_type=pref.default_interview_type,
        difficulty=pref.default_difficulty,
        question_count=pref.default_question_count,
        answer_mode=pref.default_answer_mode,
        duration_minutes=pref.default_duration_minutes,
        has_saved_preferences=True,
    )


def upsert_user_preferences(
    db: Session, user_id: int, payload: InterviewConfigPayload
) -> PreferenceResponse:
    pref = db.scalar(
        select(UserPreference).where(UserPreference.user_id == user_id)
    )
    if pref is None:
        pref = UserPreference(
            user_id=user_id,
            default_job_role=payload.job_role,
            default_custom_role=payload.custom_role,
            default_experience_level=payload.experience_level,
            default_interview_type=payload.interview_type,
            default_difficulty=payload.difficulty,
            default_question_count=payload.question_count,
            default_answer_mode=payload.answer_mode,
            default_duration_minutes=payload.duration_minutes,
        )
        db.add(pref)
    else:
        pref.default_job_role = payload.job_role
        pref.default_custom_role = payload.custom_role
        pref.default_experience_level = payload.experience_level
        pref.default_interview_type = payload.interview_type
        pref.default_difficulty = payload.difficulty
        pref.default_question_count = payload.question_count
        pref.default_answer_mode = payload.answer_mode
        pref.default_duration_minutes = payload.duration_minutes

    db.commit()
    db.refresh(pref)

    return PreferenceResponse(
        job_role=pref.default_job_role,
        custom_role=pref.default_custom_role,
        experience_level=pref.default_experience_level,
        interview_type=pref.default_interview_type,
        difficulty=pref.default_difficulty,
        question_count=pref.default_question_count,
        answer_mode=pref.default_answer_mode,
        duration_minutes=pref.default_duration_minutes,
        has_saved_preferences=True,
    )


def configure_interview(
    db: Session, user_id: int, payload: ConfigureInterviewRequest
) -> InterviewResponse:
    if payload.save_as_default:
        upsert_user_preferences(db, user_id, payload)

    eff_role = _effective_role(payload.job_role, payload.custom_role)
    interview = Interview(
        user_id=user_id,
        title=_build_title(eff_role, payload.interview_type, payload.difficulty),
        job_role=payload.job_role,
        custom_role=payload.custom_role,
        experience_level=payload.experience_level,
        interview_type=payload.interview_type,
        difficulty=payload.difficulty,
        question_count=payload.question_count,
        answer_mode=payload.answer_mode,
        duration_minutes=payload.duration_minutes,
        status="configured",
    )
    db.add(interview)
    db.commit()
    db.refresh(interview)
    return _to_interview_response(interview)


def _select_questions_for_session(
    db: Session,
    *,
    job_role: str,
    interview_type: str,
    difficulty: str,
    question_count: int,
) -> list[Question]:
    """Retrieve up to question_count unique active questions using tiered matching."""
    selected: list[Question] = []
    seen_ids: set[int] = set()

    role_filter = "Software Engineer" if job_role == "Custom Role" else job_role
    category_filter = None if interview_type == "Mixed" else interview_type

    def _pull(*criteria: object) -> None:
        if len(selected) >= question_count:
            return
        needed = question_count - len(selected)
        stmt = (
            select(Question)
            .where(Question.is_active.is_(True), *criteria)
            .order_by(func.random())
            .limit(needed + len(seen_ids))
        )
        for q in db.scalars(stmt).all():
            if q.id not in seen_ids:
                selected.append(q)
                seen_ids.add(q.id)
                if len(selected) >= question_count:
                    break

    # Tier 1: exact role + category + difficulty
    if category_filter:
        _pull(
            Question.role == role_filter,
            Question.category == category_filter,
            Question.difficulty == difficulty,
        )
    # Tier 2: exact role + category (any difficulty)
    if category_filter:
        _pull(Question.role == role_filter, Question.category == category_filter)
    # Tier 3: exact role (any category/difficulty)
    _pull(Question.role == role_filter, Question.difficulty == difficulty)
    _pull(Question.role == role_filter)
    # Tier 4: fallback across other roles matching category/difficulty, then any active
    if category_filter:
        _pull(Question.category == category_filter)
    _pull(Question.difficulty == difficulty)
    _pull()

    if not selected:
        raise AppException(
            message="No active interview questions are available in the database.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="no_questions_available",
        )

    return selected


def start_interview_session(
    db: Session, user_id: int, payload: ConfigureInterviewRequest
) -> InterviewSessionDetail:
    """Create an active in-progress interview session with dynamic LLM or DB questions."""
    if payload.save_as_default:
        upsert_user_preferences(db, user_id, payload)

    eff_role = _effective_role(payload.job_role, payload.custom_role)
    provider = get_ai_provider()
    generated_specs = provider.generate_questions(
        role=eff_role,
        experience_level=payload.experience_level,
        interview_type=payload.interview_type,
        difficulty=payload.difficulty,
        count=payload.question_count,
    )

    if generated_specs:
        questions: list[Question] = []
        for spec in generated_specs:
            q_row = Question(
                question_text=spec.question_text,
                role=eff_role,
                category=spec.category,
                difficulty=spec.difficulty,
                experience_level=payload.experience_level,
                expected_concepts=spec.expected_concepts,
                evaluation_keywords=spec.evaluation_keywords,
                sample_answer=spec.sample_answer,
                is_active=False,
            )
            db.add(q_row)
            questions.append(q_row)
        db.flush()
    else:
        questions = _select_questions_for_session(
            db,
            job_role=payload.job_role,
            interview_type=payload.interview_type,
            difficulty=payload.difficulty,
            question_count=payload.question_count,
        )

    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=payload.duration_minutes)
    eff_role = _effective_role(payload.job_role, payload.custom_role)

    interview = Interview(
        user_id=user_id,
        title=_build_title(eff_role, payload.interview_type, payload.difficulty),
        job_role=payload.job_role,
        custom_role=payload.custom_role,
        experience_level=payload.experience_level,
        interview_type=payload.interview_type,
        difficulty=payload.difficulty,
        question_count=len(questions),
        answer_mode=payload.answer_mode,
        language=payload.language,
        duration_minutes=payload.duration_minutes,
        status="in_progress",
        current_difficulty=payload.difficulty,
        current_question_index=0,
        started_at=now,
        expires_at=expires_at,
    )
    db.add(interview)
    db.flush()

    for idx, q in enumerate(questions, start=1):
        db.add(
            InterviewQuestion(
                interview_id=interview.id,
                question_id=q.id,
                order_index=idx,
                is_submitted=False,
            )
        )

    db.commit()
    return get_interview_session(db, user_id, interview.id)


def _load_owned_interview(
    db: Session, user_id: int, interview_id: int
) -> Interview:
    row = db.scalar(
        select(Interview)
        .options(
            selectinload(Interview.session_questions).selectinload(
                InterviewQuestion.question
            )
        )
        .where(Interview.id == interview_id, Interview.user_id == user_id)
    )
    if row is None:
        raise AppException(
            message="Interview session not found.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="interview_not_found",
        )
    return row


def get_interview_session(
    db: Session, user_id: int, interview_id: int
) -> InterviewSessionDetail:
    row = _load_owned_interview(db, user_id, interview_id)
    return _to_session_detail(row)


def submit_interview_answer(
    db: Session,
    user_id: int,
    interview_id: int,
    payload: SubmitAnswerRequest,
) -> InterviewSessionDetail:
    """Validate sequence, prevent duplicates, and persist an answer."""
    interview = _load_owned_interview(db, user_id, interview_id)

    if interview.status != "in_progress":
        raise AppException(
            message="Answers cannot be submitted because this interview is no longer in progress.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="interview_not_in_progress",
        )

    if payload.order_index > interview.question_count:
        raise AppException(
            message="Question index exceeds configured question limit.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="question_out_of_bounds",
        )

    target = next(
        (
            sq
            for sq in interview.session_questions
            if sq.order_index == payload.order_index
        ),
        None,
    )
    if target is None:
        raise AppException(
            message="Question not found in this interview session.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="session_question_not_found",
        )

    if target.is_submitted:
        raise AppException(
            message="An answer for this question has already been submitted.",
            status_code=status.HTTP_409_CONFLICT,
            code="duplicate_answer",
        )

    expected_order = interview.current_question_index + 1
    if payload.order_index != expected_order:
        raise AppException(
            message=f"Expected answer for question {expected_order}, got {payload.order_index}.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="invalid_question_sequence",
        )

    if not payload.answer_text:
        raise AppException(
            message="Answer text cannot be empty.",
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            code="empty_answer",
        )

    now = datetime.now(timezone.utc)
    target.answer_text = payload.answer_text
    target.is_submitted = True
    target.submitted_at = now
    interview.current_question_index = payload.order_index

    # Adaptive difficulty adjustment based on answer depth
    word_len = len(payload.answer_text.split())
    cur_diff = interview.current_difficulty or interview.difficulty
    if word_len >= 45:
        interview.current_difficulty = "Hard" if cur_diff in {"Medium", "Hard"} else "Medium"
    elif word_len < 15:
        interview.current_difficulty = "Easy" if cur_diff in {"Easy", "Medium"} else "Medium"

    # Generate dynamic follow-up question based on the candidate's answer
    provider = get_ai_provider()
    follow_up = provider.generate_follow_up(
        question_text=target.question.question_text,
        category=target.question.category,
        difficulty=target.question.difficulty,
        answer_text=payload.answer_text,
    )
    if follow_up:
        target.follow_up_question = follow_up

    db.commit()
    return get_interview_session(db, user_id, interview_id)


def submit_interview_follow_up(
    db: Session,
    user_id: int,
    interview_id: int,
    payload: SubmitFollowUpRequest,
) -> InterviewSessionDetail:
    """Save the candidate's response to an AI-generated follow-up question."""
    interview = _load_owned_interview(db, user_id, interview_id)

    if interview.status != "in_progress":
        raise AppException(
            message="Follow-up answers cannot be submitted after the interview ends.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="interview_not_in_progress",
        )

    target = next(
        (
            sq
            for sq in interview.session_questions
            if sq.order_index == payload.order_index
        ),
        None,
    )
    if target is None or not target.is_submitted or not target.follow_up_question:
        raise AppException(
            message="No active follow-up question found for this item.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="follow_up_not_found",
        )

    if target.follow_up_submitted:
        raise AppException(
            message="Follow-up answer has already been submitted.",
            status_code=status.HTTP_409_CONFLICT,
            code="duplicate_follow_up",
        )

    if not payload.follow_up_answer:
        raise AppException(
            message="Follow-up answer cannot be empty.",
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            code="empty_answer",
        )

    target.follow_up_answer = payload.follow_up_answer
    target.follow_up_submitted = True
    db.commit()
    return get_interview_session(db, user_id, interview_id)


def complete_interview_session(
    db: Session,
    user_id: int,
    interview_id: int,
    *,
    abandoned: bool = False,
) -> InterviewSessionDetail:
    """Finalize an in-progress interview as completed or abandoned (no fake score)."""
    interview = _load_owned_interview(db, user_id, interview_id)

    if interview.status != "in_progress":
        raise AppException(
            message="This interview session is already finalized.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="interview_already_finalized",
        )

    now = datetime.now(timezone.utc)
    started_at = interview.started_at or interview.created_at
    if started_at.tzinfo is None:
        started_at = started_at.replace(tzinfo=timezone.utc)

    elapsed = max(0, int((now - started_at).total_seconds()))

    interview.status = "abandoned" if abandoned else "completed"
    interview.completed_at = now
    interview.elapsed_seconds = elapsed
    evaluate_interview(interview)
    db.commit()
    return get_interview_session(db, user_id, interview_id)


def get_interview_report(
    db: Session, user_id: int, interview_id: int
) -> InterviewReportResponse:
    """Return the persisted evaluation report for a finalized interview."""
    interview = _load_owned_interview(db, user_id, interview_id)
    if interview.status == "in_progress":
        raise AppException(
            message="Evaluation report is available after the interview is completed.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="interview_not_completed",
        )
    if interview.evaluation_summary is None:
        evaluate_interview(interview)
        db.commit()
        interview = _load_owned_interview(db, user_id, interview_id)

    eff_role = _effective_role(interview.job_role, interview.custom_role)
    title = interview.title or _build_title(
        eff_role, interview.interview_type, interview.difficulty
    )
    return build_interview_report(interview, eff_role, title)


def list_user_interviews(db: Session, user_id: int) -> list[InterviewResponse]:
    rows = db.scalars(
        select(Interview)
        .options(selectinload(Interview.session_questions))
        .where(Interview.user_id == user_id)
        .order_by(desc(Interview.created_at), desc(Interview.id))
    ).all()
    return [
        _to_interview_response(
            row,
            answered_count=sum(1 for sq in row.session_questions if sq.is_submitted),
        )
        for row in rows
    ]


def list_interview_history(
    db: Session,
    user_id: int,
    *,
    page: int = 1,
    page_size: int = 10,
    search: str | None = None,
    role: str | None = None,
    category: str | None = None,
    status_filter: str | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
) -> PaginatedInterviewsResponse:
    """Return paginated, filtered interview history strictly scoped to user_id."""
    filters = [Interview.user_id == user_id]

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        filters.append(
            or_(
                Interview.title.ilike(pattern),
                Interview.job_role.ilike(pattern),
                Interview.custom_role.ilike(pattern),
                Interview.interview_type.ilike(pattern),
            )
        )
    if role and role.strip():
        filters.append(
            or_(
                Interview.job_role == role.strip(),
                Interview.custom_role == role.strip(),
            )
        )
    if category and category.strip():
        filters.append(Interview.interview_type == category.strip())
    if status_filter and status_filter.strip():
        filters.append(Interview.status == status_filter.strip())
    if date_from is not None:
        start_dt = datetime.combine(date_from, time.min, tzinfo=timezone.utc)
        filters.append(Interview.created_at >= start_dt)
    if date_to is not None:
        end_dt = datetime.combine(date_to, time.max, tzinfo=timezone.utc)
        filters.append(Interview.created_at <= end_dt)

    total = db.scalar(select(func.count(Interview.id)).where(*filters)) or 0
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    rows = db.scalars(
        select(Interview)
        .options(selectinload(Interview.session_questions))
        .where(*filters)
        .order_by(desc(Interview.created_at), desc(Interview.id))
        .offset(offset)
        .limit(page_size)
    ).all()

    return PaginatedInterviewsResponse(
        items=[
            _to_interview_response(
                row,
                answered_count=sum(
                    1 for sq in row.session_questions if sq.is_submitted
                ),
            )
            for row in rows
        ],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


def delete_user_interview(db: Session, user_id: int, interview_id: int) -> None:
    """Delete an interview owned by current_user."""
    interview = _load_owned_interview(db, user_id, interview_id)
    db.delete(interview)
    db.commit()


def _build_recommended_areas(interviews: list[Interview]) -> list[RecommendedArea]:
    if not interviews:
        return [
            RecommendedArea(
                area="Technical Foundations",
                reason="Start with a 5-question baseline session to establish your benchmark.",
                suggested_type="Technical",
                suggested_difficulty="Easy",
            ),
            RecommendedArea(
                area="Behavioral Storytelling",
                reason="Practice concise STAR-structured responses for common leadership prompts.",
                suggested_type="Behavioral",
                suggested_difficulty="Medium",
            ),
            RecommendedArea(
                area="Coding & Problem Solving",
                reason="Build fluency articulating time and space trade-offs under a 20-minute timer.",
                suggested_type="Coding",
                suggested_difficulty="Medium",
            ),
        ]

    practiced_types = {row.interview_type for row in interviews}
    recommendations: list[RecommendedArea] = []

    for candidate_type in ["Technical", "Behavioral", "Coding", "Mixed"]:
        if candidate_type not in practiced_types:
            recommendations.append(
                RecommendedArea(
                    area=f"{candidate_type} Round",
                    reason=f"You haven't started a {candidate_type} session yet.",
                    suggested_type=candidate_type,
                    suggested_difficulty="Medium",
                )
            )
        if len(recommendations) == 3:
            break

    if not recommendations:
        recommendations.append(
            RecommendedArea(
                area="Hard Mixed Simulation",
                reason="Challenge your pacing across technical and behavioral prompts combined.",
                suggested_type="Mixed",
                suggested_difficulty="Hard",
            )
        )

    return recommendations


def get_dashboard_overview(db: Session, user_id: int) -> DashboardOverviewResponse:
    rows = db.scalars(
        select(Interview)
        .options(selectinload(Interview.session_questions))
        .where(Interview.user_id == user_id)
        .order_by(desc(Interview.created_at), desc(Interview.id))
    ).all()

    total_interviews = len(rows)
    completed_rows = [r for r in rows if r.status == "completed"]
    completed_interviews = len(completed_rows)

    scored = [r.score for r in completed_rows if r.score is not None]
    average_score = round(sum(scored) / len(scored), 1) if scored else None

    today = datetime.now(timezone.utc).date()
    day_counts: dict[str, int] = {}
    for offset in range(6, -1, -1):
        day = today - timedelta(days=offset)
        day_counts[day.isoformat()] = 0

    for row in rows:
        created = row.created_at
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        day_key = created.date().isoformat()
        if day_key in day_counts:
            day_counts[day_key] += 1

    practice_activity = []
    for offset in range(6, -1, -1):
        day = today - timedelta(days=offset)
        key = day.isoformat()
        practice_activity.append(
            PracticeActivityPoint(
                date=key,
                label=day.strftime("%a"),
                count=day_counts[key],
            )
        )

    recent_interviews = [
        _to_interview_response(
            r,
            answered_count=sum(1 for sq in r.session_questions if sq.is_submitted),
        )
        for r in rows[:5]
    ]

    chronological_scored = sorted(
        [r for r in completed_rows if r.score is not None],
        key=lambda r: r.completed_at or r.created_at,
    )
    performance_trends = [
        PerformanceTrendPoint(
            label=f"#{idx + 1}",
            score=round(float(r.score), 1),
            interview_type=r.interview_type,
        )
        for idx, r in enumerate(chronological_scored[-8:])
    ]

    recommended_areas = _build_recommended_areas(rows)

    return DashboardOverviewResponse(
        total_interviews=total_interviews,
        completed_interviews=completed_interviews,
        average_score=average_score,
        practice_activity=practice_activity,
        recent_interviews=recent_interviews,
        performance_trends=performance_trends,
        recommended_areas=recommended_areas,
    )
