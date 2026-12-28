import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, LogOut, Menu, User as UserIcon, X } from "lucide-react";
import { BrandMark } from "../components/common/BrandMark";
import { Button } from "../components/ui/Button";
import { StatusDot } from "../components/ui/StatusDot";
import { useAuth } from "../hooks/useAuth";
import { useSystemStatus } from "../hooks/useSystemStatus";

const NAV_ITEMS = [
  { label: "Home", to: "/" },
  { label: "Features", to: "/features" },
  { label: "How It Works", to: "/how-it-works" },
  { label: "About", to: "/about" },
  { label: "FAQ", to: "/faq" },
  { label: "Contact", to: "/contact" },
];

export function AppLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { health, isLoading, error } = useSystemStatus();
  const { user, isAuthenticated, logout } = useAuth();

  useEffect(() => {
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const systemDotStatus = isLoading
    ? "muted"
    : error || !health
      ? "danger"
      : health.database?.connected
        ? "success"
        : "warning";

  const systemLabel = isLoading
    ? "Checking service"
    : error || !health
      ? "API offline"
      : health.database?.connected
        ? "All systems operational"
        : "Database degraded";

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="focus:outline-none">
            <BrandMark />
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 md:flex"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className="relative py-1 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={
                        isActive ? "font-semibold text-[var(--accent-primary)]" : ""
                      }
                    >
                      {item.label}
                    </span>
                    {isActive && (
                      <motion.span
                        layoutId="nav-active-indicator"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-x-0 -bottom-[21px] h-0.5 bg-[var(--accent-primary)]"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Desktop Auth Actions */}
          <div className="hidden items-center gap-2.5 md:flex">
            {isAuthenticated ? (
              <>
                <Link to="/dashboard">
                  <Button variant="secondary" size="sm">
                    <UserIcon className="h-3.5 w-3.5" />
                    Dashboard
                  </Button>
                </Link>
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Login
                  </Button>
                </Link>
                <Link to="/signup">
                  <Button variant="primary" size="sm">
                    Sign Up
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-[var(--text-primary)] md:hidden cursor-pointer"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>

        {/* Animated Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] md:hidden"
            >
              <div className="px-4 py-4">
                <nav
                  aria-label="Mobile navigation"
                  className="flex flex-col space-y-1"
                >
                  {NAV_ITEMS.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === "/"}
                      className={({ isActive }) =>
                        `rounded-[var(--radius-sm)] px-3 py-2.5 text-sm font-medium transition-colors ${
                          isActive
                            ? "bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </nav>
                <div className="mt-4 flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-4">
                  {isAuthenticated ? (
                    <>
                      <Link to="/dashboard" className="block">
                        <Button variant="secondary" size="md" className="w-full">
                          <UserIcon className="h-4 w-4" />
                          Dashboard ({user?.full_name})
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="md"
                        className="w-full"
                        onClick={handleLogout}
                      >
                        <LogOut className="h-4 w-4" />
                        Logout
                      </Button>
                    </>
                  ) : (
                    <>
                      <Link to="/login" className="block">
                        <Button variant="secondary" size="md" className="w-full">
                          Login
                        </Button>
                      </Link>
                      <Link to="/signup" className="block">
                        <Button variant="primary" size="md" className="w-full">
                          Sign Up
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Page Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* High-Contrast Footer */}
      <footer className="border-t border-[var(--border-ink)] bg-[var(--bg-ink)] text-slate-300">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent-primary)] text-white font-display font-bold text-sm">
                  IM
                </div>
                <span className="font-display text-base font-bold tracking-tight text-white">
                  InterviewMate
                </span>
              </div>
              <p className="text-sm leading-relaxed text-slate-400">
                Structured mock interview preparation for engineering, product,
                and leadership candidates.
              </p>
              <div className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-ink)] bg-[var(--bg-ink-card)] px-3 py-1.5 text-xs text-slate-300">
                <StatusDot status={systemDotStatus} />
                <span>{systemLabel}</span>
              </div>
            </div>

            <div>
              <h3 className="font-mono-code text-xs font-semibold uppercase tracking-wider text-slate-400">
                Platform
              </h3>
              <ul className="mt-3.5 space-y-2.5 text-sm">
                {[
                  ["Home", "/"],
                  ["Features", "/features"],
                  ["How It Works", "/how-it-works"],
                  ["FAQ", "/faq"],
                ].map(([label, to]) => (
                  <li key={to}>
                    <Link to={to} className="transition-colors hover:text-white">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-mono-code text-xs font-semibold uppercase tracking-wider text-slate-400">
                Account &amp; Company
              </h3>
              <ul className="mt-3.5 space-y-2.5 text-sm">
                {[
                  ["Sign Up", "/signup"],
                  ["Login", "/login"],
                  ["About Us", "/about"],
                  ["Contact Us", "/contact"],
                ].map(([label, to]) => (
                  <li key={to}>
                    <Link to={to} className="transition-colors hover:text-white">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-mono-code text-xs font-semibold uppercase tracking-wider text-slate-400">
                Legal
              </h3>
              <ul className="mt-3.5 space-y-2.5 text-sm">
                {[
                  ["Privacy Policy", "/privacy"],
                  ["Terms & Conditions", "/terms"],
                ].map(([label, to]) => (
                  <li key={to}>
                    <Link to={to} className="transition-colors hover:text-white">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-2 border-t border-[var(--border-ink)] pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
            <span>&copy; 2026 InterviewMate. All rights reserved.</span>
            <span className="font-mono-code">Built for deliberate interview practice.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
