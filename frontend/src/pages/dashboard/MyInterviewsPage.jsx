import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Play } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { fetchUserInterviews } from "../../services/dashboardService";

export function MyInterviewsPage() {
  const [interviews, setInterviews] = useState([]);
  const [filter, setFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const data = await fetchUserInterviews();
        if (active) setInterviews(data);
      } catch (err) {
        if (active) setError(err?.message || "Unable to load interviews.");
      } finally {
        if (active) setIsLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    if (filter === "all") return interviews;
    return interviews.filter((item) => item.status === filter);
  }, [filter, interviews]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            My Interviews
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Review your configured and completed mock interview sessions.
          </p>
        </div>
        <Link to="/dashboard/start-interview">
          <Button variant="primary" size="sm">
            <Play className="h-3.5 w-3.5" />
            New Interview
          </Button>
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          ["all", "All"],
          ["in_progress", "In Progress"],
          ["completed", "Completed"],
          ["abandoned", "Abandoned"],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-[var(--radius-sm)] border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              filter === key
                ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="h-48 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-subtle)]" />
      ) : error ? (
        <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[#ECC7C4] bg-[var(--status-danger-bg)] p-5 text-sm text-[var(--status-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            No interviews found
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Configure a mock interview session to see it listed here.
          </p>
          <div className="mt-4">
            <Link to="/dashboard/start-interview">
              <Button variant="primary" size="sm">
                Start Interview
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs uppercase tracking-wider text-[var(--text-muted)]">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Role</th>
                <th className="px-5 py-3.5 font-semibold">Type</th>
                <th className="px-5 py-3.5 font-semibold">Difficulty</th>
                <th className="px-5 py-3.5 font-semibold">Format</th>
                <th className="px-5 py-3.5 font-semibold">Score</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-[var(--bg-canvas)]">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-[var(--text-primary)]">
                      {item.effective_role}
                    </p>
                    <p className="font-mono-code text-xs text-[var(--text-muted)]">
                      {item.experience_level}
                    </p>
                  </td>
                  <td className="px-5 py-4 text-[var(--text-secondary)]">
                    {item.interview_type}
                  </td>
                  <td className="px-5 py-4 text-[var(--text-secondary)]">
                    {item.difficulty}
                  </td>
                  <td className="px-5 py-4 font-mono-code text-xs text-[var(--text-muted)]">
                    {item.answered_count}/{item.question_count}Q · {item.answer_mode} · {item.duration_minutes}m
                  </td>
                  <td className="px-5 py-4 font-mono-code text-xs font-semibold text-[var(--accent-teal)]">
                    {item.score !== null ? `${item.score}%` : "—"}
                  </td>
                  <td className="px-5 py-4">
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
                  </td>
                  <td className="px-5 py-4 text-right">
                    {item.status !== "configured" && (
                      <Link
                        to={`/dashboard/interviews/${item.id}`}
                        className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                      >
                        {item.status === "in_progress" ? "Resume" : "View Summary"}
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
