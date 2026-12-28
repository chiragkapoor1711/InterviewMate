import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, BarChart3, Play } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { fetchDashboardOverview } from "../../services/dashboardService";

export function PerformancePage() {
  const [overview, setOverview] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const data = await fetchDashboardOverview();
        if (active) setOverview(data);
      } catch (err) {
        if (active) setError(err?.message || "Unable to load performance data.");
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
      <div className="h-64 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-subtle)]" />
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[#ECC7C4] bg-[var(--status-danger-bg)] p-5 text-sm text-[var(--status-danger)]">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Performance Analytics
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Score progression and completion metrics across your mock interviews.
        </p>
      </div>

      {overview.performance_trends.length === 0 ? (
        <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center space-y-3">
          <BarChart3 className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            No completed interview scores yet
          </h2>
          <p className="mx-auto max-w-md text-sm text-[var(--text-secondary)]">
            You currently have {overview.total_interviews} configured session(s)
            and {overview.completed_interviews} completed session(s). Complete a
            mock interview to view score breakdowns here.
          </p>
          <div className="pt-2">
            <Link to="/dashboard/start-interview">
              <Button variant="primary" size="sm">
                <Play className="h-3.5 w-3.5" />
                Configure Interview
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
            <span className="text-sm font-bold text-[var(--text-primary)]">
              Completed Sessions ({overview.completed_interviews})
            </span>
            <span className="font-mono-code text-sm font-semibold text-[var(--accent-primary)]">
              Avg: {overview.average_score}%
            </span>
          </div>
          <div className="space-y-3">
            {overview.performance_trends.map((pt) => (
              <div key={pt.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[var(--text-primary)]">
                    {pt.label} — {pt.interview_type}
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
        </div>
      )}
    </div>
  );
}
