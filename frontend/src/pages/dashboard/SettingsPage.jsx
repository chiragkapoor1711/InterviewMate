import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Save } from "lucide-react";
import { Button } from "../../components/ui/Button";
import {
  fetchInterviewOptions,
  fetchInterviewPreferences,
  saveInterviewPreferences,
} from "../../services/dashboardService";

export function SettingsPage() {
  const [options, setOptions] = useState(null);
  const [form, setForm] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const [opts, prefs] = await Promise.all([
          fetchInterviewOptions(),
          fetchInterviewPreferences(),
        ]);
        if (!active) return;
        setOptions(opts);
        setForm({
          job_role: prefs.job_role,
          custom_role: prefs.custom_role || "",
          experience_level: prefs.experience_level,
          interview_type: prefs.interview_type,
          difficulty: prefs.difficulty,
          question_count: prefs.question_count,
          answer_mode: prefs.answer_mode,
          duration_minutes: prefs.duration_minutes,
        });
      } catch (err) {
        if (active) setError(err?.message || "Unable to load settings.");
      } finally {
        if (active) setIsLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setError(null);
    setSaved(false);
    if (form.job_role === "Custom Role" && form.custom_role.trim().length < 2) {
      setError("Please specify a custom role (at least 2 characters).");
      return;
    }

    setIsSaving(true);
    try {
      await saveInterviewPreferences({
        ...form,
        custom_role:
          form.job_role === "Custom Role" ? form.custom_role.trim() : null,
        question_count: Number(form.question_count),
        duration_minutes: Number(form.duration_minutes),
      });
      setSaved(true);
    } catch (err) {
      setError(err?.message || "Failed to update default preferences.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading || !form || !options) {
    return (
      <div className="h-64 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-subtle)]" />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Default Interview Preferences
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Pre-fill your preferred role, difficulty, and pacing whenever you open
          Start Interview.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5"
      >
        {error && (
          <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-[#ECC7C4] bg-[var(--status-danger-bg)] p-3.5 text-sm text-[var(--status-danger)]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {saved && (
          <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-[#C6E2D2] bg-[var(--status-success-bg)] p-3.5 text-sm text-[var(--status-success)]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Preferences updated successfully.</span>
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold text-[var(--text-primary)]">
              Default Job Role
            </label>
            <select
              value={form.job_role}
              onChange={(e) =>
                setForm((p) => ({ ...p, job_role: e.target.value }))
              }
              className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm"
            >
              {options.job_roles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[var(--text-primary)]">
              Default Experience
            </label>
            <select
              value={form.experience_level}
              onChange={(e) =>
                setForm((p) => ({ ...p, experience_level: e.target.value }))
              }
              className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm"
            >
              {options.experience_levels.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </select>
          </div>
        </div>

        {form.job_role === "Custom Role" && (
          <div>
            <label className="block text-sm font-semibold text-[var(--text-primary)]">
              Custom Role Title
            </label>
            <input
              type="text"
              value={form.custom_role}
              onChange={(e) =>
                setForm((p) => ({ ...p, custom_role: e.target.value }))
              }
              className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm"
            />
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-semibold text-[var(--text-primary)]">
              Interview Type
            </label>
            <select
              value={form.interview_type}
              onChange={(e) =>
                setForm((p) => ({ ...p, interview_type: e.target.value }))
              }
              className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm"
            >
              {options.interview_types.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[var(--text-primary)]">
              Difficulty
            </label>
            <select
              value={form.difficulty}
              onChange={(e) =>
                setForm((p) => ({ ...p, difficulty: e.target.value }))
              }
              className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm"
            >
              {options.difficulties.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[var(--text-primary)]">
              Answer Mode
            </label>
            <select
              value={form.answer_mode}
              onChange={(e) =>
                setForm((p) => ({ ...p, answer_mode: e.target.value }))
              }
              className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm"
            >
              {options.answer_modes.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold text-[var(--text-primary)]">
              Questions
            </label>
            <select
              value={form.question_count}
              onChange={(e) =>
                setForm((p) => ({ ...p, question_count: Number(e.target.value) }))
              }
              className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm"
            >
              {options.question_counts.map((q) => (
                <option key={q} value={q}>
                  {q} questions
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[var(--text-primary)]">
              Duration
            </label>
            <select
              value={form.duration_minutes}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  duration_minutes: Number(e.target.value),
                }))
              }
              className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm"
            >
              {options.durations.map((d) => (
                <option key={d} value={d}>
                  {d} minutes
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end border-t border-[var(--border-subtle)] pt-4">
          <Button type="submit" variant="primary" size="md" disabled={isSaving}>
            <Save className="h-4 w-4" />
            {isSaving ? "Saving..." : "Save Preferences"}
          </Button>
        </div>
      </form>
    </div>
  );
}
