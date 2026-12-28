import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Briefcase, Plus, Trash2 } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import {
  createApplication,
  deleteApplication,
  fetchApplications,
  updateApplication,
} from "../../services/advancedService";

const STATUSES = [
  "Applied",
  "Shortlisted",
  "Interview Scheduled",
  "Selected",
  "Rejected",
];

const STATUS_BADGE = {
  Applied: "navy",
  Shortlisted: "teal",
  "Interview Scheduled": "warning",
  Selected: "success",
  Rejected: "danger",
};

export function JobTrackerPage() {
  const [data, setData] = useState({
    items: [],
    total: 0,
    counts_by_status: {},
  });
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    company: "",
    role: "",
    status: "Applied",
    applied_date: new Date().toISOString().slice(0, 10),
    interview_date: "",
    notes: "",
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetchApplications();
      setData(res);
    } catch (err) {
      setError(err?.message || "Unable to load job applications.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError(null);
    setIsSaving(true);
    try {
      await createApplication({
        company: form.company.trim(),
        role: form.role.trim(),
        status: form.status,
        applied_date: form.applied_date,
        interview_date: form.interview_date || null,
        notes: form.notes.trim() || null,
      });
      setForm({
        company: "",
        role: "",
        status: "Applied",
        applied_date: new Date().toISOString().slice(0, 10),
        interview_date: "",
        notes: "",
      });
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err?.message || "Unable to add application.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusChange = async (id, nextStatus) => {
    setError(null);
    try {
      await updateApplication(id, { status: nextStatus });
      await load();
    } catch (err) {
      setError(err?.message || "Unable to update status.");
    }
  };

  const handleDelete = async (id) => {
    setError(null);
    try {
      await deleteApplication(id);
      await load();
    } catch (err) {
      setError(err?.message || "Unable to delete application.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Job Application Tracker
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Track companies, interview dates, and application outcomes in one
            place.
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={() => setShowForm((v) => !v)}
        >
          <Plus className="h-4 w-4" />
          {showForm ? "Close Form" : "Add Application"}
        </Button>
      </div>

      {/* Status Statistics */}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-5">
        {STATUSES.map((st) => (
          <div
            key={st}
            className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
          >
            <p className="font-mono-code text-[11px] uppercase text-[var(--text-muted)] truncate">
              {st}
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-[var(--text-primary)]">
              {data.counts_by_status[st] || 0}
            </p>
          </div>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-[#ECC7C4] bg-[var(--status-danger-bg)] p-3.5 text-sm text-[var(--status-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4"
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              required
              type="text"
              value={form.company}
              onChange={(e) => setForm((p) => ({ ...p, company: e.target.value }))}
              placeholder="Company name"
              className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
            />
            <input
              required
              type="text"
              value={form.role}
              onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
              placeholder="Job role"
              className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
            />
            <select
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">
                Applied Date
              </label>
              <input
                required
                type="date"
                value={form.applied_date}
                onChange={(e) =>
                  setForm((p) => ({ ...p, applied_date: e.target.value }))
                }
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">
                Interview Date (Optional)
              </label>
              <input
                type="date"
                value={form.interview_date}
                onChange={(e) =>
                  setForm((p) => ({ ...p, interview_date: e.target.value }))
                }
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <textarea
            rows={2}
            value={form.notes}
            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            placeholder="Notes (recruiter contact, prep topics)..."
            className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-sm"
          />

          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save Application"}
            </Button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="h-48 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-subtle)]" />
      ) : data.items.length === 0 ? (
        <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center space-y-2">
          <Briefcase className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            No job applications tracked yet
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            Click Add Application to track companies and upcoming interviews.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-5 py-3">Company &amp; Role</th>
                <th className="px-5 py-3">Applied</th>
                <th className="px-5 py-3">Interview</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {data.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-[var(--text-primary)]">
                      {item.company}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {item.role}
                    </p>
                    {item.notes && (
                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        {item.notes}
                      </p>
                    )}
                  </td>
                  <td className="px-5 py-4 font-mono-code text-xs text-[var(--text-muted)]">
                    {item.applied_date}
                  </td>
                  <td className="px-5 py-4 font-mono-code text-xs text-[var(--text-muted)]">
                    {item.interview_date || "—"}
                  </td>
                  <td className="px-5 py-4">
                    <select
                      aria-label={`Status for ${item.company}`}
                      value={item.status}
                      onChange={(e) =>
                        handleStatusChange(item.id, e.target.value)
                      }
                      className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-semibold"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <div className="mt-1">
                      <Badge variant={STATUS_BADGE[item.status] || "neutral"}>
                        {item.status}
                      </Badge>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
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
