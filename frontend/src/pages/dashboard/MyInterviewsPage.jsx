import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  Play,
  Search,
  Trash2,
} from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import {
  deleteInterview,
  downloadInterviewReportPdf,
  fetchInterviewHistory,
  fetchInterviewOptions,
} from "../../services/dashboardService";

const PAGE_SIZE = 10;

export function MyInterviewsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [role, setRole] = useState("");
  const [category, setCategory] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  const [options, setOptions] = useState(null);
  const [history, setHistory] = useState({
    items: [],
    total: 0,
    page: 1,
    page_size: PAGE_SIZE,
    total_pages: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    fetchInterviewOptions()
      .then(setOptions)
      .catch((err) => {
        setError((prev) => prev || err?.message || "Unable to load filter options.");
      });
  }, []);

  const loadHistory = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchInterviewHistory({
        page,
        page_size: PAGE_SIZE,
        search: debouncedSearch,
        role,
        category,
        status: statusFilter,
        date_from: dateFrom,
        date_to: dateTo,
      });
      setHistory(data);
    } catch (err) {
      setError(err?.message || "Unable to load interview history.");
    } finally {
      setIsLoading(false);
    }
  }, [page, debouncedSearch, role, category, statusFilter, dateFrom, dateTo]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleDelete = async (id) => {
    setIsDeleting(true);
    try {
      await deleteInterview(id);
      setConfirmDeleteId(null);
      await loadHistory();
    } catch (err) {
      setError(err?.message || "Unable to delete interview.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDownloadPdf = async (id) => {
    setDownloadingId(id);
    try {
      await downloadInterviewReportPdf(id);
    } catch (err) {
      setError(err?.message || "Unable to download PDF report.");
    } finally {
      setDownloadingId(null);
    }
  };

  const clearFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setRole("");
    setCategory("");
    setStatusFilter("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Interview History
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Search, filter, review reports, download PDFs, or manage your past
            sessions.
          </p>
        </div>
        <Link to="/dashboard/start-interview">
          <Button variant="primary" size="sm">
            <Play className="h-3.5 w-3.5" />
            New Interview
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search role or title..."
            className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-9 pr-3 text-sm"
          />
        </div>

        <select
          aria-label="Filter by role"
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
          className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
        >
          <option value="">All Roles</option>
          {(options?.job_roles || []).map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by category"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
        >
          <option value="">All Categories</option>
          {(options?.interview_types || []).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <input
          type="date"
          aria-label="Date from"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
        />

        <input
          type="date"
          aria-label="Date to"
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value);
            setPage(1);
          }}
          className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {[
            ["", "All"],
            ["in_progress", "In Progress"],
            ["completed", "Completed"],
            ["abandoned", "Abandoned"],
          ].map(([key, label]) => (
            <button
              key={key || "all"}
              type="button"
              onClick={() => {
                setStatusFilter(key);
                setPage(1);
              }}
              className={`rounded-[var(--radius-sm)] border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === key
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {(debouncedSearch || role || category || statusFilter || dateFrom || dateTo) && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Delete Confirmation Banner */}
      {confirmDeleteId !== null && (
        <div className="flex flex-col justify-between gap-3 rounded-[var(--radius-md)] border border-[#ECC7C4] bg-[var(--status-danger-bg)] p-4 sm:flex-row sm:items-center">
          <p className="text-sm text-[var(--status-danger)]">
            Permanently delete Interview #{confirmDeleteId} and all recorded
            answers? This cannot be undone.
          </p>
          <div className="flex gap-2 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmDeleteId(null)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={isDeleting}
              onClick={() => handleDelete(confirmDeleteId)}
              className="bg-[var(--status-danger)] hover:bg-red-800"
            >
              {isDeleting ? "Deleting..." : "Confirm Delete"}
            </Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="h-48 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-subtle)]" />
      ) : error ? (
        <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[#ECC7C4] bg-[var(--status-danger-bg)] p-5 text-sm text-[var(--status-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : history.items.length === 0 ? (
        <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            No interviews match your criteria
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Start a new mock interview or adjust your filters.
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
                <th className="px-5 py-3.5 font-semibold">Category</th>
                <th className="px-5 py-3.5 font-semibold">Date</th>
                <th className="px-5 py-3.5 font-semibold">Score</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {history.items.map((item) => (
                <tr key={item.id} className="hover:bg-[var(--bg-canvas)]">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-[var(--text-primary)]">
                      {item.effective_role}
                    </p>
                    <p className="font-mono-code text-xs text-[var(--text-muted)]">
                      {item.difficulty} · {item.answered_count}/{item.question_count}Q
                    </p>
                  </td>
                  <td className="px-5 py-4 text-[var(--text-secondary)]">
                    {item.interview_type}
                  </td>
                  <td className="px-5 py-4 font-mono-code text-xs text-[var(--text-muted)]">
                    {new Date(item.created_at).toLocaleDateString()}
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
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-3">
                      {item.status === "in_progress" ? (
                        <Link
                          to={`/dashboard/interviews/${item.id}`}
                          className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                        >
                          Resume
                        </Link>
                      ) : item.status !== "configured" ? (
                        <>
                          <Link
                            to={`/dashboard/interviews/${item.id}/report`}
                            className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                          >
                            Report
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDownloadPdf(item.id)}
                            disabled={downloadingId === item.id}
                            title="Download PDF Report"
                            className="text-xs font-semibold text-[var(--accent-teal)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Download className="h-3.5 w-3.5" />
                            {downloadingId === item.id ? "..." : "PDF"}
                          </button>
                        </>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        title="Delete interview"
                        className="text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {history.total_pages > 1 && (
        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
          <span className="font-mono-code text-xs text-[var(--text-muted)]">
            Page {history.page} of {history.total_pages} ({history.total} total)
          </span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={history.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={history.page >= history.total_pages}
              onClick={() =>
                setPage((p) => Math.min(history.total_pages, p + 1))
              }
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
