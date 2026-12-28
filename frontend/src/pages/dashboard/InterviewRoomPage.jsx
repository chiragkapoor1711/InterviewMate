import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Flag,
  Send,
} from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import {
  completeInterviewSession,
  fetchInterviewSession,
  submitInterviewAnswer,
} from "../../services/dashboardService";

function formatClock(totalSeconds) {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function InterviewRoomPage() {
  const { id } = useParams();
  const [session, setSession] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [answerText, setAnswerText] = useState("");
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  const currentQuestion = useMemo(() => {
    if (!session?.questions?.length) return null;
    return (
      session.questions.find((q) => !q.is_submitted) ||
      session.questions[session.questions.length - 1]
    );
  }, [session]);

  const draftKey = currentQuestion
    ? `interviewmate_draft_${id}_${currentQuestion.order_index}`
    : null;

  const syncSession = useCallback(
    (data) => {
      setSession(data);
      if (data.status === "in_progress" && data.expires_at && data.server_now) {
        const diff = Math.floor(
          (new Date(data.expires_at).getTime() -
            new Date(data.server_now).getTime()) /
            1000
        );
        setRemainingSeconds(Math.max(0, diff));
      }
      const nextUnanswered = data.questions?.find((q) => !q.is_submitted);
      if (nextUnanswered) {
        const savedDraft = localStorage.getItem(
          `interviewmate_draft_${id}_${nextUnanswered.order_index}`
        );
        setAnswerText(savedDraft || "");
      } else {
        setAnswerText("");
      }
    },
    [id]
  );

  useEffect(() => {
    let active = true;
    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const data = await fetchInterviewSession(id);
        if (active) syncSession(data);
      } catch (err) {
        if (active) {
          setError(err?.message || "Unable to load interview session.");
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id, syncSession]);

  // Server-synced 1-second countdown
  useEffect(() => {
    if (!session || session.status !== "in_progress") return;
    const timer = setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [session]);

  const handleAnswerChange = (value) => {
    setAnswerText(value);
    if (submitError) setSubmitError(null);
    if (draftKey) {
      localStorage.setItem(draftKey, value);
    }
  };

  const handleSubmitAnswer = async (e) => {
    e.preventDefault();
    if (!currentQuestion || currentQuestion.is_submitted) return;
    const trimmed = answerText.trim();
    if (!trimmed) {
      setSubmitError("Please write an answer before submitting.");
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const updated = await submitInterviewAnswer(id, {
        order_index: currentQuestion.order_index,
        answer_text: trimmed,
      });
      if (draftKey) {
        localStorage.removeItem(draftKey);
      }
      syncSession(updated);
    } catch (err) {
      setSubmitError(err?.message || "Unable to submit answer.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleComplete = async (abandoned = false) => {
    setIsCompleting(true);
    setSubmitError(null);
    try {
      const updated = await completeInterviewSession(id, abandoned);
      setSession(updated);
      setConfirmEndOpen(false);
    } catch (err) {
      setSubmitError(err?.message || "Unable to finalize interview.");
    } finally {
      setIsCompleting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-72 animate-pulse rounded-[var(--radius-sm)] bg-[var(--bg-subtle)]" />
        <div className="h-72 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-subtle)]" />
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="space-y-4">
        <Link
          to="/dashboard/interviews"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Interviews
        </Link>
        <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[#ECC7C4] bg-[var(--status-danger-bg)] p-6 text-sm text-[var(--status-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error || "Interview session not found."}</span>
        </div>
      </div>
    );
  }

  const allSubmitted = session.answered_count >= session.question_count;
  const progressPct =
    session.question_count > 0
      ? Math.round((session.answered_count / session.question_count) * 100)
      : 0;

  // Completed / Abandoned Summary View
  if (session.status !== "in_progress") {
    return (
      <div className="space-y-6">
        <Link
          to="/dashboard/interviews"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Interviews
        </Link>

        <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-center">
            <div>
              <p className="font-mono-code text-xs uppercase tracking-wider text-[var(--accent-teal)]">
                {session.effective_role}
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
                {session.title}
              </h1>
            </div>
            <Badge
              variant={session.status === "completed" ? "success" : "warning"}
            >
              {session.status}
            </Badge>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <p className="font-mono-code text-xs uppercase text-[var(--text-muted)]">
                Questions Answered
              </p>
              <p className="mt-1 text-xl font-bold text-[var(--text-primary)]">
                {session.answered_count} / {session.question_count}
              </p>
            </div>
            <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <p className="font-mono-code text-xs uppercase text-[var(--text-muted)]">
                Elapsed Duration
              </p>
              <p className="mt-1 font-mono-code text-xl font-bold text-[var(--text-primary)]">
                {formatClock(session.elapsed_seconds || 0)}
              </p>
            </div>
            <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <p className="font-mono-code text-xs uppercase text-[var(--text-muted)]">
                Evaluation
              </p>
              <p className="mt-1 text-sm font-semibold text-[var(--text-secondary)]">
                Pending Phase 7 scoring
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Recorded Responses
            </h2>
            {session.questions.map((q) => (
              <div
                key={q.id}
                className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-code text-xs font-semibold text-[var(--accent-primary)]">
                    Q{q.order_index} · {q.category} · {q.difficulty}
                  </span>
                  <Badge variant={q.is_submitted ? "success" : "neutral"}>
                    {q.is_submitted ? "Submitted" : "Unanswered"}
                  </Badge>
                </div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {q.question_text}
                </p>
                {q.answer_text && (
                  <p className="border-t border-[var(--border-subtle)] pt-2 text-sm text-[var(--text-secondary)] whitespace-pre-wrap">
                    {q.answer_text}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Active In-Progress Interview Room
  return (
    <div className="space-y-6">
      {/* Top Session Header */}
      <div className="flex flex-col justify-between gap-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono-code text-xs uppercase tracking-wider text-[var(--accent-teal)]">
            {session.effective_role} · {session.experience_level}
          </p>
          <h1 className="mt-1 font-display text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
            {session.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Server-Synced Countdown Timer */}
          <div
            className={`inline-flex items-center gap-2 rounded-[var(--radius-sm)] border px-3 py-1.5 font-mono-code text-sm font-semibold ${
              remainingSeconds === 0
                ? "border-[#ECC7C4] bg-[var(--status-danger-bg)] text-[var(--status-danger)]"
                : remainingSeconds <= 120
                  ? "border-[#EBD5B3] bg-[var(--status-warning-bg)] text-[var(--status-warning)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>
              {remainingSeconds === 0 ? "00:00 (Time up)" : formatClock(remainingSeconds)}
            </span>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setConfirmEndOpen(true)}
            disabled={isCompleting}
          >
            <Flag className="h-3.5 w-3.5" />
            End Interview
          </Button>
        </div>
      </div>

      {/* End Interview Confirmation */}
      {confirmEndOpen && (
        <div className="flex flex-col justify-between gap-4 rounded-[var(--radius-md)] border border-[#EBD5B3] bg-[var(--status-warning-bg)] p-4 sm:flex-row sm:items-center">
          <p className="text-sm text-[var(--status-warning)]">
            {allSubmitted
              ? "All questions are answered. Ready to complete this interview?"
              : `You have answered ${session.answered_count} of ${session.question_count} questions. Ending now will mark this session as abandoned.`}
          </p>
          <div className="flex gap-2 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmEndOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={isCompleting}
              onClick={() => handleComplete(!allSubmitted)}
            >
              {isCompleting
                ? "Finalizing..."
                : allSubmitted
                  ? "Complete Interview"
                  : "Confirm End"}
            </Button>
          </div>
        </div>
      )}

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-mono-code font-semibold text-[var(--text-primary)]">
            {allSubmitted
              ? `All ${session.question_count} questions answered`
              : `Question ${currentQuestion?.order_index} of ${session.question_count}`}
          </span>
          <span className="font-mono-code text-[var(--text-muted)]">
            {progressPct}% complete ({session.answered_count}/{session.question_count})
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
          <div
            style={{ width: `${progressPct}%` }}
            className="h-full bg-[var(--accent-primary)] transition-all duration-300"
          />
        </div>
      </div>

      {/* Main Question & Answer Workspace */}
      {allSubmitted ? (
        <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center space-y-4">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[var(--status-success)]" />
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            All questions submitted
          </h2>
          <p className="mx-auto max-w-md text-sm text-[var(--text-secondary)]">
            Your {session.question_count} responses are saved in the database.
            Click below to finalize and record your session duration.
          </p>
          <Button
            variant="primary"
            size="lg"
            disabled={isCompleting}
            onClick={() => handleComplete(false)}
          >
            {isCompleting ? "Completing..." : "Complete Interview"}
          </Button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmitAnswer}
          className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-xs)] sm:p-8 space-y-5"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="navy">
              Question {currentQuestion.order_index} / {session.question_count}
            </Badge>
            <Badge variant="teal">{currentQuestion.category}</Badge>
            <Badge variant="neutral">{currentQuestion.difficulty}</Badge>
          </div>

          <h2 className="font-display text-xl font-bold leading-snug text-[var(--text-primary)] sm:text-2xl">
            {currentQuestion.question_text}
          </h2>

          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-[#ECC7C4] bg-[var(--status-danger-bg)] p-3.5 text-sm text-[var(--status-danger)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="interview-answer-editor"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                Your Answer
              </label>
              <span className="font-mono-code text-xs text-[var(--text-muted)]">
                {answerText.length} characters · Draft auto-saved
              </span>
            </div>
            <textarea
              id="interview-answer-editor"
              rows={8}
              value={answerText}
              onChange={(e) => handleAnswerChange(e.target.value)}
              placeholder="Structure your answer clearly: clarify assumptions, explain your reasoning, and note trade-offs..."
              className="mt-2 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-sm leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
            <span className="text-xs text-[var(--text-muted)]">
              You can edit freely before clicking Submit Answer.
            </span>
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={isSubmitting}
            >
              <Send className="h-4 w-4" />
              {isSubmitting ? "Saving Answer..." : "Submit Answer"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
