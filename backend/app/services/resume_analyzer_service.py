import re
from fastapi import status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.exceptions import AppException
from app.models.resume import JobDescription, Resume, ResumeAnalysis
from app.schemas.resume import AnalyzeResumeRequest, ResumeAnalysisResponse
from app.services.resume_parser import SKILL_TAXONOMY

_ACTION_VERBS = {
    "built", "designed", "developed", "implemented", "optimized", "reduced",
    "increased", "led", "architected", "deployed", "automated", "created",
    "improved", "managed", "delivered", "scaled", "integrated",
}


def extract_jd_keywords(jd_text: str) -> list[str]:
    """Extract relevant technical and domain keywords from a job description."""
    lower = jd_text.lower()
    matched = [
        skill
        for skill in SKILL_TAXONOMY
        if re.search(rf"(?<![a-z0-9]){re.escape(skill)}(?![a-z0-9])", lower)
    ]
    return sorted(set(matched))


def analyze_resume(
    db: Session,
    *,
    user_id: int,
    resume_id: int,
    payload: AnalyzeResumeRequest,
) -> ResumeAnalysisResponse:
    """Compute explainable ATS score and optional JD skill-gap analysis."""
    resume = db.scalar(
        select(Resume).where(Resume.id == resume_id, Resume.user_id == user_id)
    )
    if resume is None:
        raise AppException(
            message="Resume not found.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="resume_not_found",
        )

    text = resume.extracted_text
    lower = text.lower()
    sections = resume.parsed_sections or {}
    resume_skills: list[str] = list(sections.get("skills") or [])
    resume_skills_set = set(resume_skills)

    # 1. Section Completeness (25 pts)
    section_pts = 0.0
    if resume_skills:
        section_pts += 7.0
    if sections.get("education"):
        section_pts += 6.0
    if sections.get("experience"):
        section_pts += 7.0
    if sections.get("projects"):
        section_pts += 5.0

    # 2. Quantification & Action Verbs (25 pts)
    tokens = set(re.findall(r"[a-z]+", lower))
    verb_hits = len(tokens & _ACTION_VERBS)
    has_metrics = bool(re.search(r"(\d+%|\$\d+|\d+\+|\d+x)", lower))
    impact_pts = min(15.0, verb_hits * 2.5) + (10.0 if has_metrics else 0.0)

    # 3. Contact & Readability Hygiene (20 pts)
    has_email = bool(re.search(r"[\w.+-]+@[\w-]+\.[\w.-]+", lower))
    has_phone_or_link = bool(
        re.search(r"(\+?\d[\d\s\-]{7,}|github\.com|linkedin\.com)", lower)
    )
    word_count = len(text.split())
    length_pts = 10.0 if 180 <= word_count <= 1400 else 5.0
    hygiene_pts = (5.0 if has_email else 0.0) + (5.0 if has_phone_or_link else 0.0) + length_pts

    # 4. Skill / JD Match (30 pts)
    jd_row: JobDescription | None = None
    jd_text = (payload.job_description_text or "").strip()
    if jd_text:
        jd_keywords = extract_jd_keywords(jd_text)
        jd_row = JobDescription(
            user_id=user_id,
            title=(payload.job_title or "Target Role").strip(),
            company=payload.company.strip() if payload.company else None,
            raw_text=jd_text,
            extracted_keywords=jd_keywords,
        )
        db.add(jd_row)
        db.flush()

        if jd_keywords:
            matched_skills = sorted(set(jd_keywords) & resume_skills_set)
            missing_keywords = sorted(set(jd_keywords) - resume_skills_set)
            skill_pts = round((len(matched_skills) / len(jd_keywords)) * 30.0, 1)
        else:
            matched_skills = resume_skills
            missing_keywords = []
            skill_pts = min(30.0, len(resume_skills) * 3.0)
    else:
        matched_skills = resume_skills
        missing_keywords = []
        skill_pts = round(min(30.0, len(resume_skills) * 3.0), 1)

    ats_score = round(min(100.0, section_pts + impact_pts + hygiene_pts + skill_pts), 1)
    breakdown = {
        "section_completeness": round(section_pts, 1),
        "skill_and_jd_match": round(skill_pts, 1),
        "quantification_and_verbs": round(impact_pts, 1),
        "formatting_and_contact": round(hygiene_pts, 1),
    }

    suggestions: list[str] = []
    if not sections.get("projects"):
        suggestions.append("Add a dedicated Projects section highlighting technical architecture and outcomes.")
    if not has_metrics:
        suggestions.append("Include measurable metrics (e.g., latency reduced by 30%, 99.9% uptime, 10k users).")
    if missing_keywords:
        suggestions.append(
            f"Add or demonstrate missing JD keywords where truthful: {', '.join(missing_keywords[:6])}."
        )
    if not has_email or not has_phone_or_link:
        suggestions.append("Ensure your email, phone number, or GitHub/LinkedIn profile is clearly listed.")
    if word_count < 180:
        suggestions.append("Expand bullet points with concrete technologies and responsibilities (resume is brief).")
    if not suggestions:
        suggestions.append("Strong ATS structure and keyword coverage across core sections.")

    analysis = ResumeAnalysis(
        user_id=user_id,
        resume_id=resume.id,
        job_description_id=jd_row.id if jd_row else None,
        ats_score=ats_score,
        score_breakdown=breakdown,
        matched_skills=matched_skills,
        missing_keywords=missing_keywords,
        suggestions=suggestions,
    )
    db.add(analysis)
    db.commit()
    db.refresh(analysis)

    return ResumeAnalysisResponse(
        id=analysis.id,
        resume_id=analysis.resume_id,
        job_description_id=analysis.job_description_id,
        job_title=jd_row.title if jd_row else None,
        company=jd_row.company if jd_row else None,
        ats_score=analysis.ats_score,
        score_breakdown=analysis.score_breakdown,
        matched_skills=analysis.matched_skills,
        missing_keywords=analysis.missing_keywords,
        suggestions=analysis.suggestions,
        created_at=analysis.created_at,
    )


def list_resume_analyses(
    db: Session, *, user_id: int, resume_id: int
) -> list[ResumeAnalysisResponse]:
    resume = db.scalar(
        select(Resume).where(Resume.id == resume_id, Resume.user_id == user_id)
    )
    if resume is None:
        raise AppException(
            message="Resume not found.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="resume_not_found",
        )
    rows = db.scalars(
        select(ResumeAnalysis)
        .where(
            ResumeAnalysis.resume_id == resume_id,
            ResumeAnalysis.user_id == user_id,
        )
        .order_by(desc(ResumeAnalysis.created_at))
    ).all()
    return [
        ResumeAnalysisResponse(
            id=r.id,
            resume_id=r.resume_id,
            job_description_id=r.job_description_id,
            job_title=r.job_description.title if r.job_description else None,
            company=r.job_description.company if r.job_description else None,
            ats_score=r.ats_score,
            score_breakdown=r.score_breakdown,
            matched_skills=r.matched_skills,
            missing_keywords=r.missing_keywords,
            suggestions=r.suggestions,
            created_at=r.created_at,
        )
        for r in rows
    ]
