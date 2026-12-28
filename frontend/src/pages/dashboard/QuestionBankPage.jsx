import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
} from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import {
  fetchCategories,
  fetchQuestions,
  fetchRoles,
} from "../../services/questionService";

const DIFFICULTIES = ["Easy", "Medium", "Hard"];
const PAGE_SIZE = 10;

export function QuestionBankPage() {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [role, setRole] = useState("");
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [page, setPage] = useState(1);

  const [roles, setRoles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [data, setData] = useState({
    items: [],
    total: 0,
    page: 1,
    page_size: PAGE_SIZE,
    total_pages: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    async function loadFacets() {
      try {
        const [roleList, categoryList] = await Promise.all([
          fetchRoles(),
          fetchCategories(),
        ]);
        if (!active) return;
        setRoles(roleList);
        setCategories(categoryList);
      } catch (err) {
        if (active) {
          setError((prev) => prev || err?.message || "Unable to load role/category filters.");
        }
      }
    }
    loadFacets();
    return () => {
      active = false;
    };
  }, []);

  const loadQuestions = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetchQuestions({
        page,
        page_size: PAGE_SIZE,
        search: debouncedSearch,
        role,
        category,
        difficulty,
      });
      setData(result);
    } catch (err) {
      setError(err?.message || "Unable to load questions from the server.");
    } finally {
      setIsLoading(false);
    }
  }, [page, debouncedSearch, role, category, difficulty]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  const clearFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setRole("");
    setCategory("");
    setDifficulty("");
    setPage(1);
  };

  const hasFilters = Boolean(debouncedSearch || role || category || difficulty);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Question Bank
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Browse database-backed interview prompts, expected concepts, and
            sample answers.
          </p>
        </div>
        <span className="font-mono-code text-xs text-[var(--text-muted)]">
          {data.total} matching question{data.total === 1 ? "" : "s"}
        </span>
      </div>

      {/* Search & Filters */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
        <div className="relative lg:col-span-5">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="text"
            aria-label="Search questions"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by keyword, topic, or role..."
            className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by role"
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
          className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] lg:col-span-3"
        >
          <option value="">All Roles</option>
          {roles.map((r) => (
            <option key={r.name} value={r.name}>
              {r.name} ({r.question_count})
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
          className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] lg:col-span-2"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name} ({c.question_count})
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by difficulty"
          value={difficulty}
          onChange={(e) => {
            setDifficulty(e.target.value);
            setPage(1);
          }}
          className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] lg:col-span-2"
        >
          <option value="">All Difficulties</option>
          {DIFFICULTIES.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      {hasFilters && (
        <div className="flex items-center justify-between rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs">
          <span className="text-[var(--text-secondary)]">
            Active filters applied
          </span>
          <button
            type="button"
            onClick={clearFilters}
            className="font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
          >
            Clear all filters
          </button>
        </div>
      )}

      {/* Content Area */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-24 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-subtle)]"
            />
          ))}
        </div>
      ) : error ? (
        <div className="flex items-center justify-between gap-4 rounded-[var(--radius-md)] border border-[#ECC7C4] bg-[var(--status-danger-bg)] p-5 text-sm text-[var(--status-danger)]">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="secondary" size="sm" onClick={loadQuestions}>
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      ) : data.items.length === 0 ? (
        <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            No questions match your current filters
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            Try clearing your search term or selecting a broader role or category.
          </p>
          {hasFilters && (
            <div className="pt-1">
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Reset Filters
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          {data.items.map((q) => (
            <Link
              key={q.id}
              to={`/dashboard/questions/${q.id}`}
              className="flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-[var(--bg-canvas)] sm:flex-row sm:items-center"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="navy">{q.role}</Badge>
                  <Badge variant="teal">{q.category}</Badge>
                  <Badge
                    variant={
                      q.difficulty === "Hard"
                        ? "warning"
                        : q.difficulty === "Easy"
                          ? "success"
                          : "neutral"
                    }
                  >
                    {q.difficulty}
                  </Badge>
                  <span className="font-mono-code text-xs text-[var(--text-muted)]">
                    {q.experience_level}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[var(--text-primary)] sm:text-base">
                  {q.question_text}
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--accent-primary)]">
                View Detail
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {data.total_pages > 1 && (
        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
          <span className="font-mono-code text-xs text-[var(--text-muted)]">
            Page {data.page} of {data.total_pages}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={data.page <= 1 || isLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={data.page >= data.total_pages || isLoading}
              onClick={() => setPage((p) => Math.min(data.total_pages, p + 1))}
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
