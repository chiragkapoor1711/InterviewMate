import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Play,
} from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { fetchQuestionById } from "../../services/questionService";

export function QuestionDetailPage() {
  const { id } = useParams();
  const [question, setQuestion] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showSampleAnswer, setShowSampleAnswer] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const data = await fetchQuestionById(id);
        if (active) setQuestion(data);
      } catch (err) {
        if (active) setError(err?.message || "Question not found.");
      } finally {
        if (active) setIsLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-6 w-40 animate-pulse rounded-[var(--radius-sm)] bg-[var(--bg-subtle)]" />
        <div className="h-64 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-subtle)]" />
      </div>
    );
  }

  if (error || !question) {
    return (
      <div className="space-y-4">
        <Link
          to="/dashboard/questions"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Question Bank
        </Link>
        <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[#ECC7C4] bg-[var(--status-danger-bg)] p-6 text-sm text-[var(--status-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error || "Question unavailable."}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/dashboard/questions"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Question Bank
        </Link>

        <Link
          to="/dashboard/start-interview"
          state={{
            preset: {
              interview_type:
                question.category === "Role-based" ? "Mixed" : question.category,
              difficulty: question.difficulty,
            },
          }}
        >
          <Button variant="primary" size="sm">
            <Play className="h-3.5 w-3.5" />
            Practice This Track
          </Button>
        </Link>
      </div>

      {/* Question Header Card */}
      <article className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-xs)] sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="navy">{question.role}</Badge>
          <Badge variant="teal">{question.category}</Badge>
          <Badge variant="neutral">{question.difficulty}</Badge>
          <span className="font-mono-code text-xs text-[var(--text-muted)]">
            {question.experience_level} · ID #{question.id}
          </span>
        </div>

        <h1 className="font-display text-2xl font-bold leading-snug text-[var(--text-primary)] sm:text-3xl">
          {question.question_text}
        </h1>

        {/* Expected Concepts & Evaluation Keywords */}
        <div className="grid gap-6 border-t border-[var(--border-subtle)] pt-6 sm:grid-cols-2">
          <div className="space-y-3">
            <h2 className="font-mono-code text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Expected Concepts
            </h2>
            <ul className="space-y-2">
              {question.expected_concepts.map((concept) => (
                <li
                  key={concept}
                  className="flex items-start gap-2 text-sm text-[var(--text-secondary)]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-teal)]" />
                  <span>{concept}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="font-mono-code text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Evaluation Keywords
            </h2>
            <div className="flex flex-wrap gap-2">
              {question.evaluation_keywords.map((kw) => (
                <span
                  key={kw}
                  className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono-code text-xs text-[var(--text-primary)]"
                >
                  {kw}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Sample Answer */}
        <div className="border-t border-[var(--border-subtle)] pt-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-mono-code text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Sample Answer
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowSampleAnswer((prev) => !prev)}
            >
              {showSampleAnswer ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  Hide Answer
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  Reveal Answer
                </>
              )}
            </Button>
          </div>

          {showSampleAnswer && (
            <div className="rounded-[var(--radius-sm)] border-l-2 border-[var(--accent-primary)] bg-[var(--bg-canvas)] p-5 text-sm leading-relaxed text-[var(--text-primary)]">
              {question.sample_answer}
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
