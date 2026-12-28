import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  BookOpen,
  Bot,
  Briefcase,
  ClipboardList,
  Code2,
  Compass,
  FileSearch,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Play,
  Settings,
  Shield,
  User,
  X,
} from "lucide-react";
import { Button } from "../components/ui/Button";
import { useAuth } from "../hooks/useAuth";

const SIDEBAR_ITEMS = [
  { label: "Overview", to: "/dashboard", icon: LayoutDashboard, end: true },
  { label: "Start Interview", to: "/dashboard/start-interview", icon: Play },
  { label: "Coding Lab", to: "/dashboard/coding", icon: Code2 },
  { label: "My Interviews", to: "/dashboard/interviews", icon: ClipboardList },
  { label: "Question Bank", to: "/dashboard/questions", icon: BookOpen },
  { label: "Resume Analyzer", to: "/dashboard/resume-analyzer", icon: FileSearch },
  { label: "AI Assistant", to: "/dashboard/assistant", icon: Bot },
  { label: "Roadmap", to: "/dashboard/roadmap", icon: Map },
  { label: "Job Tracker", to: "/dashboard/applications", icon: Briefcase },
  { label: "Performance", to: "/dashboard/performance", icon: BarChart3 },
  { label: "My Profile", to: "/dashboard/profile", icon: User },
  { label: "Settings", to: "/dashboard/settings", icon: Settings },
];

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-[var(--bg-ink)] text-slate-300">
      <div>
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-[var(--border-ink)] px-5">
          <Link to="/" className="flex items-center gap-2.5 focus:outline-none">
            <div className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent-primary)] text-white">
              <Compass className="h-4 w-4" />
            </div>
            <span className="font-display text-base font-bold tracking-tight text-white">
              InterviewMate
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="rounded-[var(--radius-sm)] p-1 text-slate-400 hover:text-white lg:hidden cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Dashboard navigation" className="space-y-1 p-3">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-[var(--accent-primary)] text-white"
                      : "text-slate-300 hover:bg-[var(--bg-ink-card)] hover:text-white"
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
          {user?.role === "admin" && (
            <NavLink
              to="/dashboard/admin"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[var(--accent-primary)] text-white"
                    : "text-teal-300 hover:bg-[var(--bg-ink-card)] hover:text-white"
                }`
              }
            >
              <Shield className="h-4 w-4 shrink-0" />
              <span>Admin Panel</span>
            </NavLink>
          )}
        </nav>
      </div>

      {/* Bottom User & Logout */}
      <div className="border-t border-[var(--border-ink)] p-3 space-y-2">
        <div className="rounded-[var(--radius-sm)] bg-[var(--bg-ink-card)] px-3 py-2.5">
          <p className="truncate text-xs font-semibold text-white">
            {user?.full_name}
          </p>
          <p className="truncate font-mono-code text-[11px] text-slate-400">
            {user?.email}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-[var(--bg-ink-card)] hover:text-white cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[var(--border-ink)] lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 left-0 z-50 w-64 lg:hidden"
            >
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open dashboard menu"
              className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] p-2 text-[var(--text-primary)] lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-mono-code text-xs uppercase tracking-wider text-[var(--text-muted)]">
              Candidate Workspace
            </span>
          </div>

          <Link to="/dashboard/start-interview">
            <Button variant="primary" size="sm">
              <Play className="h-3.5 w-3.5" />
              Start Interview
            </Button>
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
