import re

from app.ai.base import AIProvider, EvaluationResult

_STOPWORDS = {
    "a", "an", "the", "and", "or", "for", "of", "to", "in", "on", "with",
    "by", "is", "are", "was", "were", "be", "as", "at", "from", "that",
    "this", "it", "vs", "when", "how", "what", "why", "which", "your",
}

_BEHAVIORAL_CUES = {
    "situation", "context", "task", "action", "result", "outcome", "impact",
    "learned", "team", "stakeholder", "metric", "percent", "reduced", "improved",
    "resolved", "decided", "communicated", "aligned",
}

_TECHNICAL_STRUCTURE_CUES = {
    "because", "therefore", "trade-off", "tradeoff", "however", "whereas",
    "example", "complexity", "latency", "memory", "scale", "edge", "fallback",
    "first", "second", "finally", "step",
}


def _tokenize(text: str) -> set[str]:
    return set(re.findall(r"[a-z0-9_+#]+", text.lower()))


class MockAIProvider(AIProvider):
    """Rule-based evaluation provider (not LLM semantic analysis)."""

    provider_name = "mock"
    is_llm = False

    def generate_follow_up(
        self,
        *,
        question_text: str,
        category: str,
        difficulty: str,
        answer_text: str,
    ) -> str | None:
        # Only ask a follow-up when the answer is noticeably brief (< 18 words)
        if len(answer_text.split()) >= 18:
            return None
        if category in {"Behavioral", "HR"}:
            return "Could you share a specific measurable outcome or impact from that situation?"
        return "Could you elaborate on the trade-offs or edge cases of that approach?"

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
        combined_parts = [p.strip() for p in [answer_text or "", follow_up_answer or ""] if p and p.strip()]
        cleaned = "\n".join(combined_parts).strip()
        if not cleaned:
            return EvaluationResult(
                score=0.0,
                keyword_score=0.0,
                completeness_score=0.0,
                accuracy_score=0.0,
                clarity_score=0.0,
                matched_concepts=[],
                missing_concepts=list(expected_concepts),
                feedback=(
                    "Rule-based evaluation: No answer was submitted for this question."
                ),
                improvement_suggestions=[
                    "Provide a structured response covering the expected concepts."
                ],
                evaluation_method="rule_based",
            )

        lower_text = cleaned.lower()
        tokens = _tokenize(cleaned)
        words = cleaned.split()
        word_count = len(words)

        # 1. Keyword relevance: 30 points
        if evaluation_keywords:
            matched_kw = 0
            missing_kw: list[str] = []
            for kw in evaluation_keywords:
                kw_lower = kw.lower()
                kw_tokens = _tokenize(kw_lower) - _STOPWORDS
                if kw_lower in lower_text or (
                    kw_tokens and kw_tokens.issubset(tokens)
                ):
                    matched_kw += 1
                else:
                    missing_kw.append(kw)
            keyword_score = round((matched_kw / len(evaluation_keywords)) * 30.0, 1)
        else:
            missing_kw = []
            keyword_score = 30.0

        # 2. Answer completeness: 25 points
        target_words = {"Easy": 35, "Medium": 55, "Hard": 75}.get(difficulty, 50)
        if category in {"Behavioral", "HR"}:
            target_words = max(45, target_words)
        length_ratio = min(1.0, word_count / target_words)
        completeness_score = round(length_ratio * 25.0, 1)

        # 3. Technical / conceptual accuracy: 25 points
        matched_concepts: list[str] = []
        missing_concepts: list[str] = []
        for concept in expected_concepts:
            concept_tokens = _tokenize(concept) - _STOPWORDS
            if not concept_tokens:
                continue
            overlap = len(concept_tokens & tokens) / len(concept_tokens)
            if concept.lower() in lower_text or overlap >= 0.5:
                matched_concepts.append(concept)
            else:
                missing_concepts.append(concept)

        if expected_concepts:
            accuracy_score = round(
                (len(matched_concepts) / len(expected_concepts)) * 25.0, 1
            )
        else:
            accuracy_score = 25.0

        # 4. Clarity & structure: 20 points
        sentences = [s.strip() for s in re.split(r"[.!?;\n]+", cleaned) if len(s.strip()) > 3]
        sentence_pts = min(10.0, len(sentences) * 3.5)

        cue_set = (
            _BEHAVIORAL_CUES
            if category in {"Behavioral", "HR"}
            else _TECHNICAL_STRUCTURE_CUES
        )
        cue_hits = len(tokens & cue_set)
        cue_pts = min(10.0, cue_hits * 3.5)
        clarity_score = round(min(20.0, sentence_pts + cue_pts), 1)

        total_score = round(
            min(
                100.0,
                keyword_score + completeness_score + accuracy_score + clarity_score,
            ),
            1,
        )

        suggestions: list[str] = []
        if missing_concepts:
            suggestions.append(
                f"Address missing concept(s): {', '.join(missing_concepts[:2])}."
            )
        if missing_kw:
            suggestions.append(
                f"Incorporate key terminology such as: {', '.join(missing_kw[:3])}."
            )
        if word_count < target_words:
            suggestions.append(
                f"Expand your explanation ({word_count} words written; aim for ~{target_words}+ words with concrete details)."
            )
        if clarity_score < 12.0:
            if category in {"Behavioral", "HR"}:
                suggestions.append(
                    "Structure your story using STAR (Situation, Task, Action, Result with measurable impact)."
                )
            else:
                suggestions.append(
                    "Explain reasoning explicitly using trade-offs, examples, or step-by-step structure."
                )

        if not suggestions:
            suggestions.append(
                "Strong coverage across keywords, concepts, and structure."
            )

        feedback = (
            f"Rule-based evaluation (non-LLM): Scored {total_score}/100 "
            f"(Keywords {keyword_score}/30, Completeness {completeness_score}/25, "
            f"Concepts {accuracy_score}/25, Clarity {clarity_score}/20). "
            f"Matched {len(matched_concepts)} of {len(expected_concepts)} expected concepts."
        )

        return EvaluationResult(
            score=total_score,
            keyword_score=keyword_score,
            completeness_score=completeness_score,
            accuracy_score=accuracy_score,
            clarity_score=clarity_score,
            matched_concepts=matched_concepts,
            missing_concepts=missing_concepts,
            feedback=feedback,
            improvement_suggestions=suggestions,
            evaluation_method="rule_based",
        )
