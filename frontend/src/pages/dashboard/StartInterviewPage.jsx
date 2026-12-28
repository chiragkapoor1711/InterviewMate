import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, Play, Save } from "lucide-react";
import { Button } from "../../components/ui/Button";
import {
  fetchInterviewOptions,
  fetchInterviewPreferences,
  saveInterviewPreferences,
  startInterviewSession,
} from "../../services/dashboardService";

export function StartInterviewPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const preset = location.state?.preset || null;

  const [options, setOptions] = useState(null);
  const [form, setForm] = useState({
    job_role: "Software Engineer",
    custom_role: "",
    experience_level: "1-3 years",
    interview_type: "Technical",
    difficulty: "Medium",
    question_count: 5,
    answer_mode: "Text",
    duration_minutes: 20,
    language: "en",
    save_as_default: false,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [prefSavedMsg, setPrefSavedMsg] = useState(null);
  const [isSavingPref, setIsSavingPref] = useState(false);
  const [isConfiguring, setIsConfiguring] = useState(false);
  const [preparedInterview, setPreparedInterview] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setIsLoading(true);
      setLoadError(null);
      try {
        const [opts, prefs] = await Promise.all([
          fetchInterviewOptions(),
          fetchInterviewPreferences(),
        ]);
        if (!active) return;
        setOptions(opts);
        setForm((prev) => ({
          ...prev,
          job_role: prefs.job_role,
          custom_role: prefs.custom_role || "",
          experience_level: prefs.experience_level,
          interview_type: preset?.interview_type || prefs.interview_type,
          difficulty: preset?.difficulty || prefs.difficulty,
          question_count: prefs.question_count,
          answer_mode: prefs.answer_mode,
          duration_minutes: prefs.duration_minutes,
        }));
      } catch (err) {
        if (active) {
          setLoadError(err?.message || "Unable to load interview options.");
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [preset?.difficulty, preset?.interview_type]);

  const validate = () => {
    const errors = {};
    if (form.job_role === "Custom Role" && form.custom_role.trim().length < 2) {
      errors.custom_role = "Please enter a custom role (at least 2 characters).";
    }
    return errors;
  };

  const buildPayload = () => ({
    job_role: form.job_role,
    custom_role: form.job_role === "Custom Role" ? form.custom_role.trim() : null,
    experience_level: form.experience_level,
    interview_type: form.interview_type,
    difficulty: form.difficulty,
    question_count: Number(form.question_count),
    answer_mode: form.answer_mode,
    duration_minutes: Number(form.duration_minutes),
    language: form.language,
  });

  const handleSavePreferences = async () => {
    setSubmitError(null);
    setPrefSavedMsg(null);
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSavingPref(true);
    try {
      await saveInterviewPreferences(buildPayload());
      setPrefSavedMsg("Default interview preferences saved.");
    } catch (err) {
      setSubmitError(err?.message || "Failed to save preferences.");
    } finally {
      setIsSavingPref(false);
    }
  };

  const handlePrepareInterview = async (e) => {
    e.preventDefault();
    setSubmitError(null);
    setPrefSavedMsg(null);
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsConfiguring(true);
    try {
      const created = await startInterviewSession({
        ...buildPayload(),
        save_as_default: form.save_as_default,
      });
      navigate(`/dashboard/interviews/${created.id}`);
    } catch (err) {
      setSubmitError(err?.message || "Unable to start interview.");
    } finally {
      setIsConfiguring(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded-[var(--radius-sm)] bg-[var(--bg-subtle)]" />
        <div className="h-96 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-subtle)]" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-[var(--radius-md)] border border-[#ECC7C4] bg-[var(--status-danger-bg)] p-6 text-sm text-[var(--status-danger)]">
        {loadError}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Configure Mock Interview
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Select your target role, experience level, and session format. Save
          your preferences or prepare a session directly.
        </p>
      </div>

      {preparedInterview ? (
        <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)] sm:p-8 space-y-6">
          <div className="flex items-start gap-3 rounded-[var(--radius-sm)] border border-[#C6E2D2] bg-[var(--status-success-bg)] p-4 text-sm text-[var(--status-success)]">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">
                Interview Session #{preparedInterview.id} Prepared
              </p>
              <p className="mt-0.5">
                Your configuration has been validated and saved. Live session
                execution will launch from this configuration in Phase 5.
              </p>
            </div>
          </div>

          <dl className="grid gap-4 sm:grid-cols-3">
            {[
              ["Target Role", preparedInterview.effective_role],
              ["Experience", preparedInterview.experience_level],
              ["Interview Type", preparedInterview.interview_type],
              ["Difficulty", preparedInterview.difficulty],
              ["Questions", `${preparedInterview.question_count} questions`],
              [
                "Mode & Duration",
                `${preparedInterview.answer_mode} · ${preparedInterview.duration_minutes} min`,
              ],
            ].map(([label, val]) => (
              <div
                key={label}
                className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
              >
                <dt className="font-mono-code text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  {label}
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                  {val}
                </dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap gap-3 border-t border-[var(--border-subtle)] pt-5">
            <Link to="/dashboard/interviews">
              <Button variant="primary" size="md">
                View My Interviews
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Button
              variant="secondary"
              size="md"
              onClick={() => setPreparedInterview(null)}
            >
              Configure Another
            </Button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handlePrepareInterview}
          className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-xs)] sm:p-8 space-y-7"
        >
          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[var(--radius-sm)] border border-[#ECC7C4] bg-[var(--status-danger-bg)] p-3.5 text-sm text-[var(--status-danger)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {prefSavedMsg && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-[var(--radius-sm)] border border-[#C6E2D2] bg-[var(--status-success-bg)] p-3.5 text-sm text-[var(--status-success)]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{prefSavedMsg}</span>
            </div>
          )}

          {/* Job Role + Custom Role */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="config-job-role"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                Job Role
              </label>
              <select
                id="config-job-role"
                value={form.job_role}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, job_role: e.target.value }));
                  setFieldErrors({});
                }}
                className="mt-2 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                {options.job_roles.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="config-experience"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                Experience Level
              </label>
              <select
                id="config-experience"
                value={form.experience_level}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    experience_level: e.target.value,
                  }))
                }
                className="mt-2 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                {options.experience_levels.map((exp) => (
                  <option key={exp} value={exp}>
                    {exp}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {form.job_role === "Custom Role" && (
            <div>
              <label
                htmlFor="config-custom-role"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                Specify Custom Role
              </label>
              <input
                id="config-custom-role"
                type="text"
                value={form.custom_role}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, custom_role: e.target.value }));
                  if (fieldErrors.custom_role) setFieldErrors({});
                }}
                placeholder="e.g. Site Reliability Engineer, ML Platform Engineer"
                className="mt-2 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              {fieldErrors.custom_role && (
                <p className="mt-1 text-xs text-[var(--status-danger)]">
                  {fieldErrors.custom_role}
                </p>
              )}
            </div>
          )}

          {/* Interview Type & Difficulty */}
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <span className="block text-sm font-semibold text-[var(--text-primary)]">
                Interview Type
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {options.interview_types.map((type) => {
                  const active = form.interview_type === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, interview_type: type }))
                      }
                      className={`rounded-[var(--radius-sm)] border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                          : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      {type}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-sm font-semibold text-[var(--text-primary)]">
                Difficulty
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {options.difficulties.map((diff) => {
                  const active = form.difficulty === diff;
                  return (
                    <button
                      key={diff}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, difficulty: diff }))
                      }
                      className={`rounded-[var(--radius-sm)] border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? "border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white"
                          : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      {diff}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Question Count, Answer Mode, Duration */}
          <div className="grid gap-6 sm:grid-cols-3">
            <div>
              <span className="block text-sm font-semibold text-[var(--text-primary)]">
                Number of Questions
              </span>
              <div className="mt-2 flex gap-2">
                {options.question_counts.map((count) => {
                  const active = Number(form.question_count) === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, question_count: count }))
                      }
                      className={`flex-1 rounded-[var(--radius-sm)] border py-2 font-mono-code text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      {count}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-sm font-semibold text-[var(--text-primary)]">
                Answer Mode
              </span>
              <div className="mt-2 flex gap-2">
                {options.answer_modes.map((mode) => {
                  const active = form.answer_mode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, answer_mode: mode }))
                      }
                      className={`flex-1 rounded-[var(--radius-sm)] border py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      {mode}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-sm font-semibold text-[var(--text-primary)]">
                Duration
              </span>
              <div className="mt-2 flex gap-2">
                {options.durations.map((mins) => {
                  const active = Number(form.duration_minutes) === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, duration_minutes: mins }))
                      }
                      className={`flex-1 rounded-[var(--radius-sm)] border py-2 font-mono-code text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      {mins}m
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-2">
              Interview Language
            </label>
            <div className="grid grid-cols-2 gap-2 sm:max-w-xs">
              {[
                { value: "en", label: "English" },
                { value: "hi", label: "Hindi (हिन्दी)" },
              ].map((langOpt) => {
                const active = form.language === langOpt.value;
                return (
                  <button
                    key={langOpt.value}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, language: langOpt.value }))
                    }
                    className={`rounded-[var(--radius-sm)] border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    {langOpt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={form.save_as_default}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  save_as_default: e.target.checked,
                }))
              }
              className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent-primary)]"
            />
            <span>Save these settings as my default preferences</span>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={handleSavePreferences}
              disabled={isSavingPref || isConfiguring}
            >
              <Save className="h-4 w-4" />
              {isSavingPref ? "Saving..." : "Save Preferences"}
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={isConfiguring || isSavingPref}
            >
              <Play className="h-4 w-4" />
              {isConfiguring ? "Starting Interview..." : "Start Interview"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
