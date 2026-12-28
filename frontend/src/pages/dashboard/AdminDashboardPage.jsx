import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import {
  createAdminCategory,
  createAdminQuestion,
  createAdminRole,
  deleteAdminCategory,
  deleteAdminQuestion,
  deleteAdminRole,
  fetchAdminCategories,
  fetchAdminContacts,
  fetchAdminInterviews,
  fetchAdminOverview,
  fetchAdminRoles,
  fetchAdminUserDetail,
  fetchAdminUsers,
  updateAdminCategory,
  updateAdminQuestion,
  updateAdminRole,
  updateAdminUserRole,
  updateAdminUserStatus,
} from "../../services/adminService";
import {
  fetchQuestionById,
  fetchQuestions,
} from "../../services/questionService";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "users", label: "Users" },
  { id: "interviews", label: "Interviews" },
  { id: "questions", label: "Questions" },
  { id: "catalog", label: "Roles & Categories" },
  { id: "contacts", label: "Contact Inquiries" },
];

const EMPTY_QUESTION_FORM = {
  question_text: "",
  role: "Python Developer",
  category: "Technical",
  difficulty: "Medium",
  experience_level: "1-3 years",
  expected_concepts: "",
  evaluation_keywords: "",
  sample_answer: "",
};

export function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  // Overview
  const [overview, setOverview] = useState(null);

  // Interviews & Contacts
  const [adminInterviews, setAdminInterviews] = useState([]);
  const [adminContacts, setAdminContacts] = useState([]);

  // Users
  const [userSearch, setUserSearch] = useState("");
  const [usersData, setUsersData] = useState({ items: [], total: 0 });
  const [selectedUser, setSelectedUser] = useState(null);

  // Catalog
  const [roles, setRoles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [newRoleName, setNewRoleName] = useState("");
  const [newCatName, setNewCatName] = useState("");

  // Questions
  const [qSearch, setQSearch] = useState("");
  const [qPage, setQPage] = useState(1);
  const [questionsData, setQuestionsData] = useState({
    items: [],
    total: 0,
    total_pages: 0,
  });
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [qForm, setQForm] = useState(EMPTY_QUESTION_FORM);
  const [showQForm, setShowQForm] = useState(false);

  const loadOverview = useCallback(async () => {
    try {
      const data = await fetchAdminOverview();
      setOverview(data);
    } catch (err) {
      setError(err?.message || "Failed to load admin overview.");
    }
  }, []);

  const loadUsers = useCallback(async () => {
    try {
      const data = await fetchAdminUsers({ search: userSearch.trim() || undefined });
      setUsersData(data);
    } catch (err) {
      setError(err?.message || "Failed to load users.");
    }
  }, [userSearch]);

  const loadCatalog = useCallback(async () => {
    try {
      const [r, c] = await Promise.all([
        fetchAdminRoles(),
        fetchAdminCategories(),
      ]);
      setRoles(r);
      setCategories(c);
    } catch (err) {
      setError(err?.message || "Failed to load catalog.");
    }
  }, []);

  const loadQuestions = useCallback(async () => {
    try {
      const data = await fetchQuestions({
        page: qPage,
        page_size: 10,
        search: qSearch.trim() || undefined,
      });
      setQuestionsData(data);
    } catch (err) {
      setError(err?.message || "Failed to load questions.");
    }
  }, [qPage, qSearch]);

  const loadInterviews = useCallback(async () => {
    try {
      const data = await fetchAdminInterviews();
      setAdminInterviews(data);
    } catch (err) {
      setError(err?.message || "Failed to load interviews.");
    }
  }, []);

  const loadContacts = useCallback(async () => {
    try {
      const data = await fetchAdminContacts();
      setAdminContacts(data);
    } catch (err) {
      setError(err?.message || "Failed to load contact inquiries.");
    }
  }, []);

  useEffect(() => {
    loadOverview();
    loadCatalog();
  }, [loadOverview, loadCatalog]);

  useEffect(() => {
    if (activeTab === "users") loadUsers();
    if (activeTab === "questions") loadQuestions();
    if (activeTab === "interviews") loadInterviews();
    if (activeTab === "contacts") loadContacts();
  }, [activeTab, loadUsers, loadQuestions, loadInterviews, loadContacts]);

  const handleToggleUserRole = async (user) => {
    setError(null);
    setNotice(null);
    const nextRole = user.role === "admin" ? "user" : "admin";
    try {
      await updateAdminUserRole(user.id, nextRole);
      setNotice(`Updated role for ${user.email} to ${nextRole}.`);
      loadUsers();
    } catch (err) {
      setError(err?.message || "Unable to update user role.");
    }
  };

  const handleToggleUserStatus = async (user) => {
    setError(null);
    setNotice(null);
    try {
      await updateAdminUserStatus(user.id, !user.is_active);
      setNotice(`Updated status for ${user.email}.`);
      loadUsers();
      if (selectedUser?.id === user.id) {
        const detail = await fetchAdminUserDetail(user.id);
        setSelectedUser(detail);
      }
    } catch (err) {
      setError(err?.message || "Unable to update user status.");
    }
  };

  const handleInspectUser = async (userId) => {
    try {
      const detail = await fetchAdminUserDetail(userId);
      setSelectedUser(detail);
    } catch (err) {
      setError(err?.message || "Unable to load user details.");
    }
  };

  const handleCreateRole = async (e) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;
    setError(null);
    try {
      await createAdminRole(newRoleName.trim());
      setNewRoleName("");
      loadCatalog();
    } catch (err) {
      setError(err?.message || "Unable to add role.");
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setError(null);
    try {
      await createAdminCategory(newCatName.trim());
      setNewCatName("");
      loadCatalog();
    } catch (err) {
      setError(err?.message || "Unable to add category.");
    }
  };

  const handleStartEditQuestion = async (id) => {
    try {
      const q = await fetchQuestionById(id);
      setEditingQuestionId(id);
      setQForm({
        question_text: q.question_text,
        role: q.role,
        category: q.category,
        difficulty: q.difficulty,
        experience_level: q.experience_level,
        expected_concepts: (q.expected_concepts || []).join(", "),
        evaluation_keywords: (q.evaluation_keywords || []).join(", "),
        sample_answer: q.sample_answer,
      });
      setShowQForm(true);
    } catch (err) {
      setError(err?.message || "Failed to load question for editing.");
    }
  };

  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const payload = {
      question_text: qForm.question_text.trim(),
      role: qForm.role,
      category: qForm.category,
      difficulty: qForm.difficulty,
      experience_level: qForm.experience_level,
      expected_concepts: qForm.expected_concepts
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      evaluation_keywords: qForm.evaluation_keywords
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      sample_answer: qForm.sample_answer.trim(),
      is_active: true,
    };

    try {
      if (editingQuestionId) {
        await updateAdminQuestion(editingQuestionId, payload);
        setNotice(`Question #${editingQuestionId} updated.`);
      } else {
        await createAdminQuestion(payload);
        setNotice("New question created.");
      }
      setShowQForm(false);
      setEditingQuestionId(null);
      setQForm(EMPTY_QUESTION_FORM);
      loadQuestions();
      loadOverview();
    } catch (err) {
      setError(err?.message || "Unable to save question.");
    }
  };

  const handleDeleteQuestion = async (id) => {
    setError(null);
    try {
      await deleteAdminQuestion(id);
      setNotice(`Question #${id} deleted.`);
      loadQuestions();
      loadOverview();
    } catch (err) {
      setError(err?.message || "Unable to delete question.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Admin Control Panel
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Manage platform users, interviews, question bank entries, roles,
            categories, and inquiries in real time.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            loadOverview();
            loadCatalog();
            if (activeTab === "users") loadUsers();
            if (activeTab === "questions") loadQuestions();
            if (activeTab === "interviews") loadInterviews();
            if (activeTab === "contacts") loadContacts();
          }}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-[var(--radius-sm)] px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === tab.id
                ? "bg-[var(--accent-primary)] text-white"
                : "bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-[#ECC7C4] bg-[var(--status-danger-bg)] p-3.5 text-sm text-[var(--status-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-[#C6E2D2] bg-[var(--status-success-bg)] p-3.5 text-sm text-[var(--status-success)]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* 1. OVERVIEW TAB */}
      {activeTab === "overview" && overview && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Total Users", `${overview.total_users} (${overview.active_users} active)`],
              ["Active Questions", `${overview.active_questions} / ${overview.total_questions}`],
              ["Total Interviews", `${overview.total_interviews} (${overview.completed_interviews} completed)`],
              ["Platform Avg Score", overview.average_score !== null ? `${overview.average_score}%` : "—"],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
              >
                <p className="font-mono-code text-xs uppercase text-[var(--text-muted)]">
                  {label}
                </p>
                <p className="mt-2 text-xl font-bold text-[var(--text-primary)]">
                  {value}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <h2 className="text-sm font-bold text-[var(--text-primary)] mb-3">
              Interviews by Status
            </h2>
            <div className="flex flex-wrap gap-3">
              {Object.entries(overview.interviews_by_status).map(([st, count]) => (
                <Badge key={st} variant="navy">
                  {st}: {count}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. USERS TAB */}
      {activeTab === "users" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search users by name or email..."
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-9 pr-3 text-sm"
              />
            </div>

            <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs uppercase text-[var(--text-muted)]">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {usersData.items.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[var(--text-primary)]">
                          {u.full_name}
                        </p>
                        <p className="font-mono-code text-xs text-[var(--text-muted)]">
                          {u.email}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={u.role === "admin" ? "teal" : "neutral"}>
                          {u.role}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={u.is_active ? "success" : "danger"}>
                          {u.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right space-x-3">
                        <button
                          type="button"
                          onClick={() => handleInspectUser(u.id)}
                          className="text-xs font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleUserRole(u)}
                          className="text-xs font-semibold text-[var(--accent-teal)] hover:underline cursor-pointer"
                        >
                          {u.role === "admin" ? "Set User" : "Make Admin"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleUserStatus(u)}
                          className="text-xs font-semibold text-[var(--text-secondary)] hover:underline cursor-pointer"
                        >
                          {u.is_active ? "Deactivate" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                User Details
              </h2>
              {selectedUser ? (
                <dl className="space-y-2 text-sm">
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Name</dt>
                    <dd className="font-semibold">{selectedUser.full_name}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Email</dt>
                    <dd className="font-mono-code text-xs">{selectedUser.email}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Interviews</dt>
                    <dd>
                      {selectedUser.total_interviews} total ·{" "}
                      {selectedUser.completed_interviews} completed
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Average Score</dt>
                    <dd className="font-mono-code font-semibold text-[var(--accent-teal)]">
                      {selectedUser.average_score !== null
                        ? `${selectedUser.average_score}%`
                        : "—"}
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">
                  Select a user to view interview statistics.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. QUESTIONS TAB */}
      {activeTab === "questions" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
              <input
                type="text"
                value={qSearch}
                onChange={(e) => {
                  setQSearch(e.target.value);
                  setQPage(1);
                }}
                placeholder="Search questions..."
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-9 pr-3 text-sm"
              />
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setEditingQuestionId(null);
                setQForm(EMPTY_QUESTION_FORM);
                setShowQForm((v) => !v);
              }}
            >
              <Plus className="h-4 w-4" />
              {showQForm ? "Close Form" : "Add Question"}
            </Button>
          </div>

          {showQForm && (
            <form
              onSubmit={handleSaveQuestion}
              className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4"
            >
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                {editingQuestionId
                  ? `Edit Question #${editingQuestionId}`
                  : "Create Question"}
              </h2>
              <textarea
                required
                rows={3}
                value={qForm.question_text}
                onChange={(e) =>
                  setQForm((p) => ({ ...p, question_text: e.target.value }))
                }
                placeholder="Question prompt..."
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-sm"
              />
              <div className="grid gap-3 sm:grid-cols-4">
                <select
                  value={qForm.role}
                  onChange={(e) =>
                    setQForm((p) => ({ ...p, role: e.target.value }))
                  }
                  className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <select
                  value={qForm.category}
                  onChange={(e) =>
                    setQForm((p) => ({ ...p, category: e.target.value }))
                  }
                  className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={qForm.difficulty}
                  onChange={(e) =>
                    setQForm((p) => ({ ...p, difficulty: e.target.value }))
                  }
                  className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                >
                  {["Easy", "Medium", "Hard"].map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <select
                  value={qForm.experience_level}
                  onChange={(e) =>
                    setQForm((p) => ({ ...p, experience_level: e.target.value }))
                  }
                  className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                >
                  {["Fresher", "0-1 years", "1-3 years", "3-5 years", "5+ years"].map(
                    (ex) => (
                      <option key={ex} value={ex}>
                        {ex}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  type="text"
                  value={qForm.expected_concepts}
                  onChange={(e) =>
                    setQForm((p) => ({ ...p, expected_concepts: e.target.value }))
                  }
                  placeholder="Expected concepts (comma-separated)"
                  className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
                <input
                  required
                  type="text"
                  value={qForm.evaluation_keywords}
                  onChange={(e) =>
                    setQForm((p) => ({
                      ...p,
                      evaluation_keywords: e.target.value,
                    }))
                  }
                  placeholder="Evaluation keywords (comma-separated)"
                  className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <textarea
                required
                rows={3}
                value={qForm.sample_answer}
                onChange={(e) =>
                  setQForm((p) => ({ ...p, sample_answer: e.target.value }))
                }
                placeholder="Sample answer..."
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-sm"
              />
              <div className="flex justify-end gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowQForm(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  {editingQuestionId ? "Update Question" : "Create Question"}
                </Button>
              </div>
            </form>
          )}

          <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            {questionsData.items.map((q) => (
              <div
                key={q.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="navy">{q.role}</Badge>
                    <Badge variant="teal">{q.category}</Badge>
                    <Badge variant="neutral">{q.difficulty}</Badge>
                  </div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    {q.question_text}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleStartEditQuestion(q.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteQuestion(q.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--status-danger)] hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          {questionsData.total_pages > 1 && (
            <div className="flex justify-between text-xs">
              <span>
                Page {qPage} of {questionsData.total_pages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={qPage <= 1}
                  onClick={() => setQPage((p) => p - 1)}
                >
                  Prev
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={qPage >= questionsData.total_pages}
                  onClick={() => setQPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. CATALOG TAB (Roles & Categories) */}
      {activeTab === "catalog" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Job Roles */}
          <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Manage Job Roles
            </h2>
            <form onSubmit={handleCreateRole} className="flex gap-2">
              <input
                type="text"
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
                placeholder="New job role..."
                className="flex-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm"
              />
              <Button type="submit" variant="primary" size="sm">
                Add
              </Button>
            </form>
            <ul className="divide-y divide-[var(--border-subtle)] text-sm">
              {roles.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between py-2.5"
                >
                  <span
                    className={
                      r.is_active
                        ? "font-medium text-[var(--text-primary)]"
                        : "line-through text-[var(--text-muted)]"
                    }
                  >
                    {r.name}
                  </span>
                  <div className="flex gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        updateAdminRole(r.id, { is_active: !r.is_active }).then(
                          loadCatalog
                        )
                      }
                      className="text-[var(--accent-primary)] hover:underline cursor-pointer"
                    >
                      {r.is_active ? "Disable" : "Enable"}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAdminRole(r.id).then(loadCatalog)}
                      className="text-[var(--status-danger)] hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Categories */}
          <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Manage Categories
            </h2>
            <form onSubmit={handleCreateCategory} className="flex gap-2">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="New category..."
                className="flex-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm"
              />
              <Button type="submit" variant="primary" size="sm">
                Add
              </Button>
            </form>
            <ul className="divide-y divide-[var(--border-subtle)] text-sm">
              {categories.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between py-2.5"
                >
                  <span
                    className={
                      c.is_active
                        ? "font-medium text-[var(--text-primary)]"
                        : "line-through text-[var(--text-muted)]"
                    }
                  >
                    {c.name}
                  </span>
                  <div className="flex gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        updateAdminCategory(c.id, {
                          is_active: !c.is_active,
                        }).then(loadCatalog)
                      }
                      className="text-[var(--accent-primary)] hover:underline cursor-pointer"
                    >
                      {c.is_active ? "Disable" : "Enable"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        deleteAdminCategory(c.id).then(loadCatalog)
                      }
                      className="text-[var(--status-danger)] hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
      {/* 2b. INTERVIEWS MONITOR TAB */}
      {activeTab === "interviews" && (
        <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3">Candidate</th>
                <th className="px-4 py-3">Interview</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {adminInterviews.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-[var(--text-muted)]">
                    No interviews recorded on the platform yet.
                  </td>
                </tr>
              ) : (
                adminInterviews.map((iv) => (
                  <tr key={iv.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[var(--text-primary)]">{iv.user_name}</p>
                      <p className="font-mono-code text-xs text-[var(--text-muted)]">{iv.user_email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[var(--text-primary)]">{iv.effective_role}</p>
                      <p className="font-mono-code text-xs text-[var(--text-muted)]">
                        {iv.interview_type} · {iv.difficulty}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono-code text-xs font-semibold text-[var(--accent-teal)]">
                      {iv.score !== null ? `${iv.score}%` : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={iv.status === "completed" ? "success" : "navy"}>
                        {iv.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono-code text-xs text-[var(--text-muted)]">
                      {new Date(iv.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* 5. CONTACT INQUIRIES TAB */}
      {activeTab === "contacts" && (
        <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          {adminContacts.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-muted)]">
              No contact inquiries received yet.
            </div>
          ) : (
            adminContacts.map((c) => (
              <div key={c.id} className="p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-sm text-[var(--text-primary)]">{c.name}</span>
                    <span className="ml-2 font-mono-code text-xs text-[var(--text-muted)]">({c.email})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="teal">{c.topic}</Badge>
                    <span className="font-mono-code text-xs text-[var(--text-muted)]">
                      {new Date(c.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <p className="text-sm text-[var(--text-secondary)]">{c.message}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
