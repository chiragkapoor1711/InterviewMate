import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, LogOut, Mail, RefreshCw, ShieldCheck, User } from "lucide-react";
import { PageHeader } from "../components/common/PageHeader";
import { Reveal } from "../components/motion/MotionPrimitives";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { useAuth } from "../hooks/useAuth";

export function ProfilePage() {
  const { user, logout, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshProfile();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "—";

  return (
    <div>
      <PageHeader
        eyebrow="Account Profile"
        title={user?.full_name || "Candidate Profile"}
        description="Manage your authenticated InterviewMate session and account details."
      />

      <section className="py-14 sm:py-18">
        <Reveal className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6">
          <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)] sm:p-8">
            <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent-primary)] text-white">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[var(--text-primary)]">
                    {user?.full_name}
                  </h2>
                  <p className="font-mono-code text-xs text-[var(--text-muted)]">
                    Account ID #{user?.id}
                  </p>
                </div>
              </div>
              <Badge variant={user?.is_active ? "success" : "warning"}>
                {user?.is_active ? "Active Account" : "Inactive"}
              </Badge>
            </div>

            <dl className="mt-6 grid gap-5 sm:grid-cols-3">
              <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  <Mail className="h-3.5 w-3.5" />
                  Email
                </dt>
                <dd className="mt-2 break-all text-sm font-semibold text-[var(--text-primary)]">
                  {user?.email}
                </dd>
              </div>

              <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  <Calendar className="h-3.5 w-3.5" />
                  Member Since
                </dt>
                <dd className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
                  {memberSince}
                </dd>
              </div>

              <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Session
                </dt>
                <dd className="mt-2 text-sm font-semibold text-[var(--accent-teal)]">
                  JWT Authenticated
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleRefresh}
                disabled={isRefreshing}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
                />
                {isRefreshing ? "Refreshing..." : "Refresh Profile"}
              </Button>

              <Button variant="ghost" size="sm" onClick={handleLogout}>
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </Button>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
