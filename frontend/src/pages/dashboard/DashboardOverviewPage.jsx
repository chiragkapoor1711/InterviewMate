import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Calendar,
  Play,
  RefreshCw,
  Target,
} from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { useAuth } from "../../hooks/useAuth";
import { fetchDashboardOverview } from "../../services/dashboardService";

export function DashboardOverviewPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadOverview = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchDashboardOverview();
      setOverview(data);
    } catch (err) {
      setError(err?.message || "Unable to load dashboard metrics.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 animate-pulse rounded-[var(--radius-sm)] bg-[var(--bg-subtle)]" />
        <div className="h-28 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-subtle)]" />
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-56 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-subtle)]" />
          <div className="h-56 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-subtle)]" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-[var(--radius-md)] border border-[#ECC7C4] bg-[var(--status-danger-bg)] p-6 text-sm text-[var(--status-danger)]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="secondary" size="sm" onClick={loadOverview}>
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const maxActivity = Math.max(
    1,
    ...(overview?.practice_activity?.map((d) => d.count) || [0])
  );
  const totalActivityCount =
    overview?.practice_activity?.reduce((sum, d) => sum + d.count, 0) || 0;

  return (
    <div className="space-y-8">
      {/* Header + Start Interview CTA */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Welcome back, {user?.full_name?.split(" ")[0] || "Candidate"}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Track your mock interview readiness and configure your next practice session.
          </p>
        </div>
        <Link to="/dashboard/start-interview">
          <Button variant="primary" size="md">
            <Play className="h-4 w-4" />
            Start Interview
          </Button>
        </Link>
      </div>

      {/* Unified KPI Strip */}
      <div className="grid divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <p className="font-mono-code text-xs uppercase tracking-wider text-[var(--text-muted)]">
            Total Interviews
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-[var(--text-primary)]">
            {overview.total_interviews}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {overview.total_interviews === 0
              ? "No sessions configured yet"
              : "Configured and completed sessions"}
          </p>
        </div>

        <div className="p-5">
          <p className="font-mono-code text-xs uppercase tracking-wider text-[var(--text-muted)]">
            Completed Interviews
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-[var(--text-primary)]">
            {overview.completed_interviews}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {overview.completed_interviews === 0
              ? "Complete a session to record results"
              : "Evaluated with rubric scores"}
          </p>
        </div>

        <div className="p-5">
          <p className="font-mono-code text-xs uppercase tracking-wider text-[var(--text-muted)]">
            Average Score
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-[var(--accent-primary)]">
            {overview.average_score !== null ? `${overview.average_score}%` : "—"}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {overview.average_score !== null
              ? "Across completed interviews"
              : "Available after first completed interview"}
          </p>
        </div>
      </div>

      {/* Practice Activity & Performance Trends */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Practice Activity */}
        <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[var(--accent-primary)]" />
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Practice Activity (Last 7 Days)
              </h2>
            </div>
            <span className="font-mono-code text-xs text-[var(--text-muted)]">
              {totalActivityCount} sessions
            </span>
          </div>

          <div className="mt-6 flex h-36 items-end justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
            {overview.practice_activity.map((point) => {
              const heightPct =
                point.count > 0
                  ? Math.max(18, Math.round((point.count / maxActivity) * 100))
                  : 6;
              return (
                <div
                  key={point.date}
                  className="flex flex-1 flex-col items-center justify-end gap-2 h-full"
                >
                  <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                    {point.count > 0 ? point.count : ""}
                  </span>
                  <div
                    title={`${point.date}: ${point.count} session(s)`}
                    style={{ height: `${heightPct}%` }}
                    className={`w-full max-w-[28px] rounded-t-[var(--radius-sm)] transition-all ${
                      point.count > 0
                        ? "bg-[var(--accent-primary)]"
                        : "bg-[var(--bg-subtle)]"
                    }`}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex justify-between text-center">
            {overview.practice_activity.map((point) => (
              <span
                key={point.date}
                className="flex-1 font-mono-code text-[11px] text-[var(--text-muted)]"
              >
                {point.label}
              </span>
            ))}
          </div>
        </section>

        {/* Performance Trends */}
        <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[var(--accent-teal)]" />
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Performance Trends
              </h2>
            </div>
            <Badge variant="neutral">Score History</Badge>
          </div>

          {overview.performance_trends.length === 0 ? (
            <div className="mt-6 flex h-40 flex-col items-center justify-center rounded-[var(--radius-sm)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-6 text-center">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                No completed score trends yet
              </p>
              <p className="mt-1 max-w-xs text-xs text-[var(--text-secondary)]">
                Once you complete mock interviews, your score progression across
                sessions will appear here.
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              {overview.performance_trends.map((pt) => (
                <div key={pt.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-[var(--text-primary)]">
                      {pt.label} · {pt.interview_type}
                    </span>
                    <span className="font-mono-code font-semibold text-[var(--accent-teal)]">
                      {pt.score}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      style={{ width: `${Math.min(100, pt.score)}%` }}
                      className="h-full bg-[var(--accent-teal)]"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Interviews & Recommended Areas */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Interviews */}
        <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Recent Interviews
            </h2>
            <Link
              to="/dashboard/interviews"
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
            >
              View all
            </Link>
          </div>

          {overview.recent_interviews.length === 0 ? (
            <div className="mt-5 rounded-[var(--radius-sm)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-6 text-center">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                You haven&apos;t configured any interviews yet
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Choose a job role, difficulty, and duration to prepare your first session.
              </p>
              <div className="mt-4">
                <Link to="/dashboard/start-interview">
                  <Button variant="primary" size="sm">
                    Configure First Interview
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-[var(--border-subtle)]">
              {overview.recent_interviews.map((item) => (
                <Link
                  key={item.id}
                  to={`/dashboard/interviews/${item.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm transition-colors hover:bg-[var(--bg-canvas)] px-2 -mx-2 rounded-[var(--radius-sm)]"
                >
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">
                      {item.effective_role}
                    </p>
                    <p className="font-mono-code text-xs text-[var(--text-muted)]">
                      {item.interview_type} · {item.difficulty} · {item.answered_count}/{item.question_count}Q · {item.duration_minutes}m
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.score !== null && (
                      <span className="font-mono-code text-xs font-semibold text-[var(--accent-teal)]">
                        {item.score}%
                      </span>
                    )}
                    <Badge
                      variant={
                        item.status === "completed"
                          ? "success"
                          : item.status === "abandoned"
                            ? "warning"
                            : "navy"
                      }
                    >
                      {item.status}
                    </Badge>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Recommended Practice Areas */}
        <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-[var(--accent-teal)]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Recommended Practice Areas
            </h2>
          </div>

          <div className="mt-4 space-y-3">
            {overview.recommended_areas.map((rec) => (
              <Link
                key={rec.area}
                to="/dashboard/start-interview"
                state={{
                  preset: {
                    interview_type: rec.suggested_type,
                    difficulty: rec.suggested_difficulty,
                  },
                }}
                className="block rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 transition-colors hover:border-[var(--accent-primary)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {rec.area}
                  </p>
                  <Badge variant="teal">{rec.suggested_difficulty}</Badge>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {rec.reason}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
