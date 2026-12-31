import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckSquare,
  Compass,
  Sparkles,
  Square,
} from "lucide-react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import {
  fetchRoadmap,
  generateRoadmap,
  toggleRoadmapTask,
} from "../../services/advancedService";

const ROLES = [
  "Software Engineer",
  "Python Developer",
  "Backend Developer",
  "Frontend Developer",
  "Full Stack Developer",
  "React Developer",
  "Data Analyst",
  "Java Developer",
  "UI/UX Designer",
];

export function RoadmapPage() {
  const [roadmap, setRoadmap] = useState(null);
  const [targetRole, setTargetRole] = useState("Software Engineer");
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState(null);

  const loadRoadmap = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchRoadmap();
      setRoadmap(data);
    } catch (err) {
      setError(err?.message || "Unable to load learning roadmap.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoadmap();
  }, [loadRoadmap]);

  const handleGenerate = async () => {
    setError(null);
    setIsGenerating(true);
    try {
      const created = await generateRoadmap(targetRole);
      setRoadmap(created);
    } catch (err) {
      setError(err?.message || "Unable to generate roadmap.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleToggleTask = async (task) => {
    setError(null);
    try {
      const updatedTask = await toggleRoadmapTask(task.id, !task.is_completed);
      setRoadmap((prev) => {
        if (!prev) return prev;
        const nextTasks = prev.tasks.map((t) =>
          t.id === updatedTask.id ? updatedTask : t
        );
        const completed = nextTasks.filter((t) => t.is_completed).length;
        return {
          ...prev,
          tasks: nextTasks,
          completed_tasks: completed,
          completion_pct:
            nextTasks.length > 0
              ? Math.round((completed / nextTasks.length) * 1000) / 10
              : 0,
        };
      });
    } catch (err) {
      setError(err?.message || "Unable to update task.");
    }
  };

  const chartData = roadmap
    ? [
        { name: "Completed", value: roadmap.completed_tasks },
        {
          name: "Pending",
          value: Math.max(0, roadmap.total_tasks - roadmap.completed_tasks),
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Personalized Learning Roadmap
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Day-by-day study roadmap showing the exact topics to cover for your
            target role.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Target role for roadmap"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <Button
            variant="primary"
            size="sm"
            onClick={handleGenerate}
            disabled={isGenerating}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isGenerating ? "Generating..." : "Generate Roadmap"}
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-[#ECC7C4] bg-[var(--status-danger-bg)] p-3.5 text-sm text-[var(--status-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <div className="h-48 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-subtle)]" />
      ) : !roadmap ? (
        <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center space-y-3">
          <Compass className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            No learning roadmap generated yet
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            Select your target role and click Generate Roadmap to build a
            5-day preparation plan.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Progress Summary + Weak Topics */}
          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
              <div>
                <p className="font-mono-code text-xs uppercase text-[var(--text-muted)]">
                  Completion Progress
                </p>
                <p className="mt-1 font-display text-3xl font-bold text-[var(--accent-primary)]">
                  {roadmap.completion_pct}%
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {roadmap.completed_tasks} of {roadmap.total_tasks} tasks
                  completed
                </p>
              </div>
              <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#0D9488" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-2.5">
              <p className="text-xs font-bold uppercase text-[var(--text-muted)]">
                Focus Topics
              </p>
              <div className="flex flex-wrap gap-1.5">
                {roadmap.weak_topics.map((t) => (
                  <Badge key={t} variant="warning">
                    {t}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          {/* Daily Tasks */}
          <div className="space-y-3 lg:col-span-8">
            {roadmap.tasks.map((task) => {
              const topicLines = (task.description || "")
                .split("\n")
                .map((line) => line.replace(/^[•\-*]\s*/, "").trim())
                .filter(Boolean);

              return (
                <div
                  key={task.id}
                  className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleTask(task)}
                      className="flex items-start gap-3 text-left cursor-pointer"
                    >
                      {task.is_completed ? (
                        <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-success)]" />
                      ) : (
                        <Square className="mt-0.5 h-5 w-5 shrink-0 text-[var(--text-muted)]" />
                      )}
                      <div>
                        <p
                          className={`text-sm font-bold ${
                            task.is_completed
                              ? "line-through text-[var(--text-muted)]"
                              : "text-[var(--text-primary)]"
                          }`}
                        >
                          {task.title}
                        </p>
                      </div>
                    </button>
                    <Badge variant={task.is_completed ? "success" : "navy"}>
                      Day {task.day_number}
                    </Badge>
                  </div>

                  {topicLines.length > 0 && (
                    <div className="ml-8 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-1.5">
                      <p className="font-mono-code text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Topics to Cover
                      </p>
                      <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                        {topicLines.map((line, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-teal)]" />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
