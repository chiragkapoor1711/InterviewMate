import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  MessageSquarePlus,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Square,
  Volume2,
} from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { useSpeechToText } from "../../hooks/useSpeechToText";
import { useTextToSpeech } from "../../hooks/useTextToSpeech";
import {
  completeInterviewSession,
  fetchInterviewSession,
  submitInterviewAnswer,
  submitInterviewFollowUp,
} from "../../services/dashboardService";

function formatClock(totalSeconds) {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function parseUtcDate(value) {
  if (!value) return null;
  const str = String(value);
  const hasTz = /([zZ]|[+-]\d{2}:\d{2})$/.test(str);
  return new Date(hasTz ? str : `${str}Z`);
}

export function InterviewRoomPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [answerText, setAnswerText] = useState("");
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  const tts = useTextToSpeech();
  const stt = useSpeechToText();

  // Check if the most recently answered question has a pending AI follow-up
  const pendingFollowUp = useMemo(() => {
    if (!session?.questions?.length) return null;
    return (
      session.questions.find(
        (q) => q.is_submitted && q.follow_up_question && !q.follow_up_submitted
      ) || null
    );
  }, [session]);

  const currentQuestion = useMemo(() => {
    if (!session?.questions?.length) return null;
    return (
      session.questions.find((q) => !q.is_submitted) ||
      session.questions[session.questions.length - 1]
    );
  }, [session]);

  const activeOrderIndex = pendingFollowUp
    ? pendingFollowUp.order_index
    : currentQuestion?.order_index;

  const activePromptText = pendingFollowUp
    ? pendingFollowUp.follow_up_question
    : currentQuestion?.question_text;

  const draftKey = activeOrderIndex
    ? `interviewmate_draft_${id}_${activeOrderIndex}_${pendingFollowUp ? "fu" : "main"}`
    : null;

  const syncSession = useCallback(
    (data) => {
      setSession(data);
      if (data.status === "in_progress" && data.expires_at && data.server_now) {
        const exp = parseUtcDate(data.expires_at);
        const now = parseUtcDate(data.server_now);
        const diff = Math.floor((exp.getTime() - now.getTime()) / 1000);
        setRemainingSeconds(Math.max(0, diff));
      }
      const fu = data.questions?.find(
        (q) => q.is_submitted && q.follow_up_question && !q.follow_up_submitted
      );
      if (fu) {
        const saved = localStorage.getItem(
          `interviewmate_draft_${id}_${fu.order_index}_fu`
        );
        setAnswerText(saved || "");
      } else {
        const nextUnanswered = data.questions?.find((q) => !q.is_submitted);
        if (nextUnanswered) {
          const savedDraft = localStorage.getItem(
            `interviewmate_draft_${id}_${nextUnanswered.order_index}_main`
          );
          setAnswerText(savedDraft || "");
        } else {
          setAnswerText("");
        }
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

  useEffect(() => {
    if (!session || session.status !== "in_progress") return;
    const timer = setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [session?.id, session?.status]);

  // Auto-read prompt aloud in Voice mode when question or follow-up changes
  useEffect(() => {
    tts.stop();
    if (stt.isListening) {
      stt.stopListening();
    }
    if (
      session?.status === "in_progress" &&
      session?.answer_mode === "Voice" &&
      activePromptText &&
      tts.isSupported
    ) {
      tts.play(activePromptText, session?.language === "hi" ? "hi-IN" : "en-US");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeOrderIndex, Boolean(pendingFollowUp), session?.status]);

  const handleAnswerChange = (value) => {
    setAnswerText(value);
    if (submitError) setSubmitError(null);
    if (draftKey) {
      localStorage.setItem(draftKey, value);
    }
  };

  const handleToggleMic = () => {
    if (stt.isListening) {
      stt.stopListening();
      return;
    }
    stt.startListening((spokenChunk) => {
      setAnswerText((prev) => {
        const separator = prev.trim() ? " " : "";
        const updated = `${prev}${separator}${spokenChunk}`;
        if (draftKey) {
          localStorage.setItem(draftKey, updated);
        }
        return updated;
      });
    }, session?.language === "hi" ? "hi-IN" : "en-US");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (stt.isListening) stt.stopListening();
    tts.stop();

    const trimmed = answerText.trim();
    if (!trimmed) {
      setSubmitError("Please provide an answer before submitting.");
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      let updated;
      if (pendingFollowUp) {
        updated = await submitInterviewFollowUp(id, {
          order_index: pendingFollowUp.order_index,
          follow_up_answer: trimmed,
        });
      } else {
        if (!currentQuestion || currentQuestion.is_submitted) return;
        updated = await submitInterviewAnswer(id, {
          order_index: currentQuestion.order_index,
          answer_text: trimmed,
        });
      }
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
    if (stt.isListening) stt.stopListening();
    tts.stop();
    setIsCompleting(true);
    setSubmitError(null);
    try {
      await completeInterviewSession(id, abandoned);
      navigate(`/dashboard/interviews/${id}/report`);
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

  const allDone =
    session.answered_count >= session.question_count && !pendingFollowUp;
  const progressPct =
    session.question_count > 0
      ? Math.round((session.answered_count / session.question_count) * 100)
      : 0;
  const showVoiceControls = session.answer_mode !== "Text";

  if (session.status !== "in_progress") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/dashboard/interviews"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to My Interviews
          </Link>
          <Link to={`/dashboard/interviews/${id}/report`}>
            <Button variant="primary" size="sm">
              View Evaluation Report
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>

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
                Overall Score
              </p>
              <p className="mt-1 font-mono-code text-xl font-bold text-[var(--accent-primary)]">
                {session.score !== null ? `${session.score}%` : "—"}
              </p>
            </div>
          </div>

          <div className="pt-2">
            <Link to={`/dashboard/interviews/${id}/report`}>
              <Button variant="primary" size="md">
                Open Full Evaluation Report
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Session Header */}
      <div className="flex flex-col justify-between gap-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono-code text-xs uppercase tracking-wider text-[var(--accent-teal)]">
              {session.effective_role} · {session.experience_level}
            </p>
            <Badge variant="navy">{session.answer_mode} Mode</Badge>
            {session.current_difficulty && (
              <Badge variant="teal">Adaptive: {session.current_difficulty}</Badge>
            )}
          </div>
          <h1 className="mt-1 font-display text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
            {session.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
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
            {allDone
              ? "All questions are answered. Complete and evaluate this interview now?"
              : `You have answered ${session.answered_count} of ${session.question_count} questions. Ending now will finalize and evaluate answered responses.`}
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
              onClick={() => handleComplete(!allDone)}
            >
              {isCompleting
                ? "Evaluating..."
                : allDone
                  ? "Complete & Evaluate"
                  : "Confirm End"}
            </Button>
          </div>
        </div>
      )}

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-mono-code font-semibold text-[var(--text-primary)]">
            {allDone
              ? `All ${session.question_count} questions answered`
              : pendingFollowUp
                ? `Question ${pendingFollowUp.order_index} of ${session.question_count} — AI Follow-Up`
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

      {/* Main Question / Follow-Up Workspace */}
      {allDone ? (
        <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center space-y-4">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[var(--status-success)]" />
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            All questions and follow-ups submitted
          </h2>
          <p className="mx-auto max-w-md text-sm text-[var(--text-secondary)]">
            Click below to complete the session and generate your AI evaluation
            report.
          </p>
          <Button
            variant="primary"
            size="lg"
            disabled={isCompleting}
            onClick={() => handleComplete(false)}
          >
            {isCompleting ? "Evaluating with AI..." : "Complete & View Report"}
          </Button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-xs)] sm:p-8 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {pendingFollowUp ? (
                <Badge variant="teal">
                  <MessageSquarePlus className="h-3 w-3" />
                  AI Follow-Up (Q{pendingFollowUp.order_index})
                </Badge>
              ) : (
                <>
                  <Badge variant="navy">
                    Question {currentQuestion.order_index} / {session.question_count}
                  </Badge>
                  <Badge variant="teal">{currentQuestion.category}</Badge>
                  <Badge variant="neutral">{currentQuestion.difficulty}</Badge>
                </>
              )}
            </div>

            {/* Text-to-Speech Controls */}
            {tts.isSupported && (
              <div className="flex flex-wrap items-center gap-2">
                {tts.isSpeaking ? (
                  <Button variant="secondary" size="sm" onClick={tts.stop}>
                    <Square className="h-3.5 w-3.5" />
                    Stop
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      tts.play(
                        activePromptText,
                        session?.language === "hi" ? "hi-IN" : "en-US"
                      )
                    }
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Read Aloud
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    tts.replay(
                      activePromptText,
                      session?.language === "hi" ? "hi-IN" : "en-US"
                    )
                  }
                  title="Replay question"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Replay
                </Button>
                <select
                  aria-label="Speech rate"
                  value={tts.rate}
                  onChange={(e) => tts.setRate(Number(e.target.value))}
                  className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 font-mono-code text-xs text-[var(--text-primary)]"
                >
                  <option value={0.85}>0.85x</option>
                  <option value={1}>1.0x</option>
                  <option value={1.15}>1.15x</option>
                  <option value={1.25}>1.25x</option>
                </select>
              </div>
            )}
          </div>

          {pendingFollowUp && (
            <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-xs text-[var(--text-secondary)]">
              <span className="font-semibold text-[var(--text-primary)]">
                Original Question:
              </span>{" "}
              {pendingFollowUp.question_text}
            </div>
          )}

          <h2 className="font-display text-xl font-bold leading-snug text-[var(--text-primary)] sm:text-2xl">
            {activePromptText}
          </h2>

          {/* Voice Dictation Bar (Prominent in Voice & Both modes) */}
          {showVoiceControls && (
            <div
              className={`flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-sm)] border px-4 py-3 ${
                session.answer_mode === "Voice"
                  ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]/50"
                  : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
              }`}
            >
              <div className="flex items-center gap-3">
                {stt.isSupported ? (
                  <Button
                    variant={stt.isListening ? "primary" : "secondary"}
                    size="sm"
                    onClick={handleToggleMic}
                  >
                    {stt.isListening ? (
                      <>
                        <MicOff className="h-3.5 w-3.5" />
                        Stop Recording
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5" />
                        {session.answer_mode === "Voice"
                          ? "Speak Answer"
                          : "Dictate Answer"}
                      </>
                    )}
                  </Button>
                ) : (
                  <span className="text-xs text-[var(--text-muted)]">
                    Voice dictation is not supported in this browser. Use the
                    text editor below.
                  </span>
                )}

                {stt.isListening && (
                  <span className="inline-flex items-center gap-1.5 font-mono-code text-xs font-medium text-[var(--accent-primary)]">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--status-danger)]" />
                    Listening...
                  </span>
                )}
              </div>

              <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                {session.answer_mode === "Voice"
                  ? "Voice-first mode · Auto-reads questions · Editable transcript"
                  : "Voice + Text mode · Editable transcript"}
              </span>
            </div>
          )}

          {stt.interimTranscript && (
            <div className="rounded-[var(--radius-sm)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs italic text-[var(--text-secondary)]">
              Live transcript: {stt.interimTranscript}
            </div>
          )}

          {stt.error && (
            <div
              role="alert"
              className="flex items-start justify-between gap-2 rounded-[var(--radius-sm)] border border-[#EBD5B3] bg-[var(--status-warning-bg)] p-3 text-xs text-[var(--status-warning)]"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{stt.error}</span>
              </div>
              <button
                type="button"
                onClick={stt.clearError}
                className="font-semibold underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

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
                {pendingFollowUp ? "Your Follow-Up Response" : "Your Answer"}
              </label>
              <span className="font-mono-code text-xs text-[var(--text-muted)]">
                {answerText.length} characters · Draft auto-saved
              </span>
            </div>
            <textarea
              id="interview-answer-editor"
              rows={7}
              value={answerText}
              onChange={(e) => handleAnswerChange(e.target.value)}
              placeholder={
                pendingFollowUp
                  ? "Respond to the interviewer's follow-up probe..."
                  : "Type or dictate your answer..."
              }
              className="mt-2 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-sm leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
            <span className="text-xs text-[var(--text-muted)]">
              Text fallback is always active. Raw audio is never stored.
            </span>
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={isSubmitting}
            >
              <Send className="h-4 w-4" />
              {isSubmitting
                ? pendingFollowUp
                  ? "Saving Follow-Up..."
                  : "Analyzing & Generating Follow-Up..."
                : pendingFollowUp
                  ? "Submit Follow-Up"
                  : "Submit Answer"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
