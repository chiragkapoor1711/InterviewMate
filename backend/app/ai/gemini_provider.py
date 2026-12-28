import json
import logging
from typing import Any

import httpx

from app.ai.base import AIProvider, EvaluationResult, GeneratedQuestionSpec
from app.ai.mock_ai import MockAIProvider
from app.core.config import get_settings

logger = logging.getLogger("interviewmate.ai.gemini")

_GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models"


class GeminiProvider(AIProvider):
    """Real Google Gemini LLM provider for dynamic questions, follow-ups, and scoring."""

    provider_name = "gemini"
    is_llm = True

    def __init__(self) -> None:
        settings = get_settings()
        self.api_key = settings.GEMINI_API_KEY.strip()
        self.model = settings.GEMINI_MODEL.strip() or "gemini-3.5-flash-lite"
        self._fallback = MockAIProvider()

    def _call_gemini(
        self, prompt: str, *, json_mode: bool = True, timeout: float = 25.0
    ) -> str:
        if not self.api_key:
            raise RuntimeError("GEMINI_API_KEY is not configured.")

        url = f"{_GEMINI_BASE_URL}/{self.model}:generateContent"
        body: dict[str, Any] = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.4,
            },
        }
        if json_mode:
            body["generationConfig"]["responseMimeType"] = "application/json"

        response = httpx.post(
            url,
            headers={"x-goog-api-key": self.api_key},
            json=body,
            timeout=timeout,
        )
        response.raise_for_status()
        payload = response.json()
        candidates = payload.get("candidates") or []
        if not candidates:
            raise RuntimeError("Gemini returned no candidates.")
        parts = candidates[0].get("content", {}).get("parts") or []
        if not parts:
            raise RuntimeError("Gemini returned empty content parts.")
        return str(parts[0].get("text", "")).strip()

    def generate_questions(
        self,
        *,
        role: str,
        experience_level: str,
        interview_type: str,
        difficulty: str,
        count: int,
    ) -> list[GeneratedQuestionSpec]:
        prompt = (
            f"You are a senior technical interviewer. Generate {count} distinct, realistic "
            f"mock interview questions for a candidate applying for '{role}' with experience level "
            f"'{experience_level}'. Interview type: '{interview_type}', difficulty: '{difficulty}'.\n"
            "Return ONLY a JSON array of objects, where each object has:\n"
            '- "question_text": string (clear, specific interview question)\n'
            '- "category": string (one of Technical, HR, Behavioral, Coding, Role-based)\n'
            '- "difficulty": string (Easy, Medium, or Hard)\n'
            '- "expected_concepts": array of 3-4 concise concept strings\n'
            '- "evaluation_keywords": array of 4-6 important keyword strings\n'
            '- "sample_answer": string (concise, high-quality reference answer, 2-4 sentences)\n'
        )
        try:
            raw = self._call_gemini(prompt, json_mode=True, timeout=30.0)
            items = json.loads(raw)
            if not isinstance(items, list):
                return []
            specs: list[GeneratedQuestionSpec] = []
            for item in items[:count]:
                q_text = str(item.get("question_text", "")).strip()
                if not q_text:
                    continue
                specs.append(
                    GeneratedQuestionSpec(
                        question_text=q_text,
                        category=str(item.get("category") or interview_type),
                        difficulty=str(item.get("difficulty") or difficulty),
                        expected_concepts=[
                            str(c).strip()
                            for c in (item.get("expected_concepts") or [])
                            if str(c).strip()
                        ][:5]
                        or ["Problem framing", "Core principles"],
                        evaluation_keywords=[
                            str(k).strip()
                            for k in (item.get("evaluation_keywords") or [])
                            if str(k).strip()
                        ][:6]
                        or ["architecture", "trade-offs"],
                        sample_answer=str(item.get("sample_answer") or "").strip()
                        or "Provide a structured answer addressing core concepts and trade-offs.",
                    )
                )
            return specs
        except Exception as exc:
            logger.warning("Gemini generate_questions failed, using DB bank fallback: %s", exc)
            return []

    def generate_follow_up(
        self,
        *,
        question_text: str,
        category: str,
        difficulty: str,
        answer_text: str,
    ) -> str | None:
        prompt = (
            "You are conducting a realistic mock interview. Read the candidate's answer below "
            "and decide whether a follow-up question is genuinely warranted.\n"
            "Rules:\n"
            "- Set needs_follow_up to FALSE if the answer is already complete, straightforward, "
            "or does not open a meaningful follow-up thread. Do NOT ask follow-ups on every question.\n"
            "- Set needs_follow_up to TRUE ONLY when the answer mentions a specific approach, "
            "technology, or claim worth probing deeper, OR leaves a critical gap/edge-case/metric unaddressed.\n"
            "- If TRUE, write ONE concise, natural follow-up question (1-2 sentences) directly "
            "referencing what the candidate said.\n\n"
            f"Original Question ({category}, {difficulty}): {question_text}\n"
            f"Candidate's Answer: {answer_text}\n\n"
            'Return ONLY JSON: {"needs_follow_up": boolean, "follow_up_question": string | null}'
        )
        try:
            raw = self._call_gemini(prompt, json_mode=True, timeout=18.0)
            data = json.loads(raw)
            if not data.get("needs_follow_up"):
                return None
            follow_up = str(data.get("follow_up_question") or "").strip()
            return follow_up or None
        except Exception as exc:
            logger.warning("Gemini generate_follow_up failed, skipping follow-up: %s", exc)
            return None

    def evaluate_answer(
        self,
        *,
        question_text: str,
        category: str,
        difficulty: str,
        expected_concepts: list[str],
        evaluation_keywords: list[str],
        sample_answer: str,
        answer_text: str | None,
        follow_up_question: str | None = None,
        follow_up_answer: str | None = None,
    ) -> EvaluationResult:
        cleaned = (answer_text or "").strip()
        if not cleaned:
            return EvaluationResult(
                score=0.0,
                keyword_score=0.0,
                completeness_score=0.0,
                accuracy_score=0.0,
                clarity_score=0.0,
                matched_concepts=[],
                missing_concepts=list(expected_concepts),
                feedback="No answer was submitted for this question.",
                improvement_suggestions=[
                    "Provide a structured response covering the expected concepts."
                ],
                evaluation_method="llm",
            )

        follow_up_section = ""
        if follow_up_question and follow_up_answer:
            follow_up_section = (
                f"\nFollow-Up Question Asked: {follow_up_question}\n"
                f"Candidate's Follow-Up Answer: {follow_up_answer}\n"
            )

        prompt = (
            "You are an expert technical/behavioral interviewer evaluating a candidate's response.\n"
            "Score strictly and fairly according to the candidate's actual answer:\n"
            "- keyword_score: float 0 to 30\n"
            "- completeness_score: float 0 to 25\n"
            "- accuracy_score: float 0 to 25\n"
            "- clarity_score: float 0 to 20\n"
            "(Total score = sum of the 4 sub-scores, max 100).\n\n"
            f"Question ({category}, {difficulty}): {question_text}\n"
            f"Expected Concepts: {expected_concepts}\n"
            f"Reference Keywords: {evaluation_keywords}\n"
            f"Candidate Answer: {cleaned}\n"
            f"{follow_up_section}\n"
            "Return ONLY JSON with keys:\n"
            "{\n"
            '  "keyword_score": number,\n'
            '  "completeness_score": number,\n'
            '  "accuracy_score": number,\n'
            '  "clarity_score": number,\n'
            '  "matched_concepts": [strings],\n'
            '  "missing_concepts": [strings],\n'
            '  "feedback": "2-3 sentence specific evaluation of what the candidate said",\n'
            '  "improvement_suggestions": ["specific actionable tip 1", "specific actionable tip 2"]\n'
            "}"
        )
        try:
            raw = self._call_gemini(prompt, json_mode=True, timeout=25.0)
            data = json.loads(raw)

            kw = round(max(0.0, min(30.0, float(data.get("keyword_score", 0)))), 1)
            comp = round(max(0.0, min(25.0, float(data.get("completeness_score", 0)))), 1)
            acc = round(max(0.0, min(25.0, float(data.get("accuracy_score", 0)))), 1)
            clar = round(max(0.0, min(20.0, float(data.get("clarity_score", 0)))), 1)
            total = round(min(100.0, kw + comp + acc + clar), 1)

            matched = [str(c) for c in (data.get("matched_concepts") or [])]
            missing = [str(c) for c in (data.get("missing_concepts") or [])]
            feedback = str(data.get("feedback") or "").strip() or f"Gemini LLM evaluation: {total}/100."
            suggestions = [
                str(s) for s in (data.get("improvement_suggestions") or []) if str(s).strip()
            ] or ["Review missing concepts and practice concise examples."]

            return EvaluationResult(
                score=total,
                keyword_score=kw,
                completeness_score=comp,
                accuracy_score=acc,
                clarity_score=clar,
                matched_concepts=matched,
                missing_concepts=missing,
                feedback=feedback,
                improvement_suggestions=suggestions,
                evaluation_method="llm",
            )
        except Exception as exc:
            logger.warning("Gemini evaluate_answer failed, using rule-based fallback: %s", exc)
            return self._fallback.evaluate_answer(
                question_text=question_text,
                category=category,
                difficulty=difficulty,
                expected_concepts=expected_concepts,
                evaluation_keywords=evaluation_keywords,
                sample_answer=sample_answer,
                answer_text=answer_text,
                follow_up_question=follow_up_question,
                follow_up_answer=follow_up_answer,
            )
