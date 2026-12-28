import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertCircle, BarChart3, Play, TrendingDown, TrendingUp } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { fetchPerformanceAnalytics } from "../../services/dashboardService";

export function PerformancePage() {
  const [analytics, setAnalytics] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const data = await fetchPerformanceAnalytics();
        if (active) setAnalytics(data);
      } catch (err) {
        if (active) {
          setError(err?.message || "Unable to load performance analytics.");
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded-[var(--radius-sm)] bg-[var(--bg-subtle)]" />
        <div className="h-64 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-subtle)]" />
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[#ECC7C4] bg-[var(--status-danger-bg)] p-5 text-sm text-[var(--status-danger)]">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span>{error || "Analytics unavailable."}</span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Performance Analytics
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Computed directly from your completed mock interviews and rubric
            evaluations.
          </p>
        </div>
        <Link to="/dashboard/start-interview">
          <Button variant="primary" size="sm">
            <Play className="h-3.5 w-3.5" />
            Start Interview
          </Button>
        </Link>
      </div>

      {/* KPI Strip */}
      <div className="grid divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <p className="font-mono-code text-xs uppercase text-[var(--text-muted)]">
            Average Score
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-[var(--accent-primary)]">
            {analytics.average_score !== null ? `${analytics.average_score}%` : "—"}
          </p>
        </div>
        <div className="p-5">
          <p className="font-mono-code text-xs uppercase text-[var(--text-muted)]">
            Total Interviews
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-[var(--text-primary)]">
            {analytics.total_interviews}
          </p>
        </div>
        <div className="p-5">
          <p className="font-mono-code text-xs uppercase text-[var(--text-muted)]">
            Completed Interviews
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-[var(--text-primary)]">
            {analytics.completed_interviews}
          </p>
        </div>
      </div>

      {/* Sub-score Breakdown */}
      <div className="grid divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <p className="font-mono-code text-xs uppercase text-[var(--text-muted)]">
            Technical Score
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)]">
            {analytics.technical_score !== null && analytics.technical_score !== undefined
              ? `${analytics.technical_score}%`
              : "—"}
          </p>
        </div>
        <div className="p-5">
          <p className="font-mono-code text-xs uppercase text-[var(--text-muted)]">
            Communication Score
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)]">
            {analytics.communication_score !== null && analytics.communication_score !== undefined
              ? `${analytics.communication_score}%`
              : "—"}
          </p>
        </div>
        <div className="p-5">
          <p className="font-mono-code text-xs uppercase text-[var(--text-muted)]">
            Problem Solving Score
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)]">
            {analytics.problem_solving_score !== null && analytics.problem_solving_score !== undefined
              ? `${analytics.problem_solving_score}%`
              : "—"}
          </p>
        </div>
      </div>

      {analytics.completed_interviews === 0 ? (
        <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center space-y-3">
          <BarChart3 className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            No completed interview data yet
          </h2>
          <p className="mx-auto max-w-md text-sm text-[var(--text-secondary)]">
            Complete your first mock interview to populate score progression,
            category charts, and concept strengths.
          </p>
          <div className="pt-2">
            <Link to="/dashboard/start-interview">
              <Button variant="primary" size="sm">
                Start First Interview
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Recharts Score Progression + Category Performance */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Score Progression
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.score_progression}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E0D8" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke="#1D4ED8"
                      fill="#E8EFFD"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Category-Wise Performance
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.category_performance}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E0D8" />
                    <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar
                      dataKey="average_score"
                      fill="#0D9488"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Strongest & Weakest Skills + Recent Activity */}
          <div className="grid gap-6 lg:grid-cols-3">
            <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--status-success)]">
                <TrendingUp className="h-4 w-4" />
                Strongest Skills
              </h2>
              {analytics.strongest_skills.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  No matched concepts recorded yet.
                </p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {analytics.strongest_skills.map((s) => (
                    <li
                      key={s.concept}
                      className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-1.5"
                    >
                      <span className="text-[var(--text-primary)] truncate">
                        {s.concept}
                      </span>
                      <span className="font-mono-code text-xs text-[var(--status-success)]">
                        {s.count}x
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--status-warning)]">
                <TrendingDown className="h-4 w-4" />
                Weakest Skills
              </h2>
              {analytics.weakest_skills.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  No concept gaps flagged.
                </p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {analytics.weakest_skills.map((s) => (
                    <li
                      key={s.concept}
                      className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-1.5"
                    >
                      <span className="text-[var(--text-primary)] truncate">
                        {s.concept}
                      </span>
                      <span className="font-mono-code text-xs text-[var(--status-warning)]">
                        {s.count}x
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Recent Activity (7 Days)
              </h2>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.recent_activity}>
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#1D4ED8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
