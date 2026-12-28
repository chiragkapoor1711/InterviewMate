import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Info,
  Lightbulb,
  Play,
  XCircle,
} from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import {
  downloadInterviewReportPdf,
  fetchInterviewReport,
} from "../../services/dashboardService";

function formatDuration(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

export function InterviewReportPage() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    try {
      await downloadInterviewReportPdf(id);
    } catch (err) {
      setError(err?.message || "Unable to download PDF report.");
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  useEffect(() => {
    let active = true;
    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const data = await fetchInterviewReport(id);
        if (active) setReport(data);
      } catch (err) {
        if (active) {
          setError(err?.message || "Unable to load evaluation report.");
        }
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
        <div className="h-8 w-64 animate-pulse rounded-[var(--radius-sm)] bg-[var(--bg-subtle)]" />
        <div className="h-44 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-subtle)]" />
        <div className="h-72 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-subtle)]" />
      </div>
    );
  }

  if (error || !report) {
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
          <span>{error || "Report unavailable."}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/dashboard/interviews"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Interviews
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleDownloadPdf}
            disabled={isDownloadingPdf}
          >
            <Download className="h-3.5 w-3.5" />
            {isDownloadingPdf ? "Generating PDF..." : "Download PDF"}
          </Button>
          <Link to="/dashboard/start-interview">
            <Button variant="primary" size="sm">
              <Play className="h-3.5 w-3.5" />
              Practice Again
            </Button>
          </Link>
        </div>
      </div>

      {/* Header & Rule-Based Notice */}
      <div className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono-code text-xs uppercase tracking-wider text-[var(--accent-teal)]">
              {report.effective_role} · {report.experience_level}
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Performance Report — {report.title}
            </h1>
          </div>
          <Badge variant={report.status === "completed" ? "success" : "warning"}>
            {report.status}
          </Badge>
        </div>

        <div className="flex items-start gap-2.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-xs text-[var(--text-secondary)]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
          <div>
            <span className="font-semibold text-[var(--text-primary)]">
              {report.is_llm_evaluation
                ? `AI LLM Evaluation (${report.provider_name})`
                : `Rule-Based Evaluation (${report.provider_name})`}
              :
            </span>{" "}
            {report.disclaimer}
          </div>
        </div>
      </div>

      {/* Overall KPI Strip */}
      <div className="grid divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <p className="font-mono-code text-xs uppercase text-[var(--text-muted)]">
            Overall Score
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-[var(--accent-primary)]">
            {report.overall_score}%
          </p>
        </div>
        <div className="p-5">
          <p className="font-mono-code text-xs uppercase text-[var(--text-muted)]">
            Total Duration
          </p>
          <p className="mt-2 font-mono-code text-2xl font-bold text-[var(--text-primary)]">
            {formatDuration(report.total_duration_seconds)}
          </p>
        </div>
        <div className="p-5">
          <p className="font-mono-code text-xs uppercase text-[var(--text-muted)]">
            Answered
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)]">
            {report.answered_count} / {report.question_count}
          </p>
        </div>
        <div className="p-5">
          <p className="font-mono-code text-xs uppercase text-[var(--text-muted)]">
            Method
          </p>
          <p className="mt-2 font-mono-code text-sm font-semibold text-[var(--accent-teal)]">
            {report.evaluation_method}
          </p>
        </div>
      </div>

      {/* Category Scores & Strengths/Weaknesses */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-5 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Category Scores
          </h2>
          <div className="space-y-3">
            {report.category_scores.map((cat) => (
              <div key={cat.category} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {cat.category} ({cat.question_count}Q)
                  </span>
                  <span className="font-mono-code font-semibold text-[var(--accent-teal)]">
                    {cat.average_score}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    style={{ width: `${Math.min(100, cat.average_score)}%` }}
                    className="h-full bg-[var(--accent-teal)]"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-7 space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2.5">
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-[var(--status-success)]">
                <CheckCircle2 className="h-4 w-4" />
                Strengths
              </h2>
              <ul className="space-y-1.5 text-sm text-[var(--text-secondary)]">
                {report.strengths.map((s) => (
                  <li key={s}>• {s}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2.5">
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-[var(--status-warning)]">
                <XCircle className="h-4 w-4" />
                Areas to Improve
              </h2>
              <ul className="space-y-1.5 text-sm text-[var(--text-secondary)]">
                {report.weaknesses.length > 0 ? (
                  report.weaknesses.map((w) => <li key={w}>• {w}</li>)
                ) : (
                  <li>• No major structural weaknesses flagged.</li>
                )}
              </ul>
            </div>
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
              <Lightbulb className="h-3.5 w-3.5" />
              Improvement Tips
            </h3>
            <ul className="space-y-1 text-sm text-[var(--text-secondary)]">
              {report.improvement_tips.map((tip) => (
                <li key={tip}>• {tip}</li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* Individual Question Breakdown */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
          Question-by-Question Breakdown
        </h2>
        <div className="space-y-4">
          {report.questions.map((q) => (
            <article
              key={q.order_index}
              className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="navy">Q{q.order_index}</Badge>
                  <Badge variant="teal">{q.category}</Badge>
                  <Badge variant="neutral">{q.difficulty}</Badge>
                </div>
                <span className="font-mono-code text-sm font-bold text-[var(--accent-primary)]">
                  Score: {q.score} / 100
                </span>
              </div>

              <h3 className="text-base font-bold text-[var(--text-primary)]">
                {q.question_text}
              </h3>

              {/* 4-Dimension Rubric Sub-scores */}
              <div className="grid gap-3 sm:grid-cols-4">
                {[
                  ["Keywords", q.keyword_score, 30],
                  ["Completeness", q.completeness_score, 25],
                  ["Concepts", q.accuracy_score, 25],
                  ["Clarity", q.clarity_score, 20],
                ].map(([label, val, max]) => (
                  <div
                    key={label}
                    className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
                  >
                    <p className="font-mono-code text-[11px] uppercase text-[var(--text-muted)]">
                      {label}
                    </p>
                    <p className="mt-0.5 font-mono-code text-sm font-semibold text-[var(--text-primary)]">
                      {val} / {max}
                    </p>
                  </div>
                ))}
              </div>

              {q.answer_text && (
                <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-sm text-[var(--text-secondary)]">
                  <p className="font-mono-code text-[11px] uppercase text-[var(--text-muted)] mb-1">
                    Your Response
                  </p>
                  <p className="whitespace-pre-wrap">{q.answer_text}</p>
                </div>
              )}

              {q.follow_up_question && (
                <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-sm space-y-1.5">
                  <p className="font-mono-code text-[11px] uppercase text-[var(--accent-teal)]">
                    AI Follow-Up: {q.follow_up_question}
                  </p>
                  <p className="text-[var(--text-secondary)] whitespace-pre-wrap">
                    {q.follow_up_answer || "No follow-up answer submitted."}
                  </p>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2 text-xs">
                <div>
                  <p className="font-mono-code uppercase text-[var(--status-success)] mb-1.5">
                    Matched Concepts
                  </p>
                  {q.matched_concepts.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {q.matched_concepts.map((c) => (
                        <Badge key={c} variant="success">
                          {c}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[var(--text-muted)]">None matched</span>
                  )}
                </div>
                <div>
                  <p className="font-mono-code uppercase text-[var(--status-warning)] mb-1.5">
                    Missing Concepts
                  </p>
                  {q.missing_concepts.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {q.missing_concepts.map((c) => (
                        <Badge key={c} variant="warning">
                          {c}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[var(--text-muted)]">All expected concepts covered</span>
                  )}
                </div>
              </div>

              <p className="text-xs text-[var(--text-secondary)] border-t border-[var(--border-subtle)] pt-3">
                {q.feedback}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
