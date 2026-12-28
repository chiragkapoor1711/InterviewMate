import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { AuthShell } from "../components/auth/AuthShell";
import { Button } from "../components/ui/Button";
import { confirmPasswordReset } from "../services/authService";

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get("token") || "";

  const [form, setForm] = useState({
    token: initialToken,
    new_password: "",
    confirm_password: "",
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState(null);

  const validate = () => {
    const next = {};
    if (!form.token.trim() || form.token.trim().length < 10) {
      next.token = "A valid reset token is required.";
    }
    if (form.new_password.length < 8) {
      next.new_password = "New password must be at least 8 characters.";
    }
    if (form.new_password !== form.confirm_password) {
      next.confirm_password = "Passwords do not match.";
    }
    return next;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
    if (apiError) setApiError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError(null);
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await confirmPasswordReset({
        token: form.token.trim(),
        new_password: form.new_password,
        confirm_password: form.confirm_password,
      });
      setSuccessMessage(data.message);
    } catch (err) {
      setApiError(err?.message || "Unable to reset password.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Set New Password"
      title="Reset your password"
      description="Choose a strong new password for your InterviewMate account."
    >
      {successMessage ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-[var(--radius-sm)] border border-[#C6E2D2] bg-[var(--status-success-bg)] p-4 text-sm text-[var(--status-success)]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <Link to="/login" className="block">
            <Button variant="primary" size="md" className="w-full">
              Continue to Sign In
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {apiError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[var(--radius-sm)] border border-[#ECC7C4] bg-[var(--status-danger-bg)] p-3.5 text-sm text-[var(--status-danger)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{apiError}</span>
            </div>
          )}

          {!initialToken && (
            <div>
              <label
                htmlFor="reset-token"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Reset Token
              </label>
              <input
                id="reset-token"
                name="token"
                type="text"
                value={form.token}
                onChange={handleChange}
                placeholder="Paste your reset token"
                className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 font-mono-code text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              {errors.token && (
                <p className="mt-1 text-xs text-[var(--status-danger)]">
                  {errors.token}
                </p>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="reset-password"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              New Password
            </label>
            <input
              id="reset-password"
              name="new_password"
              type="password"
              autoComplete="new-password"
              value={form.new_password}
              onChange={handleChange}
              placeholder="At least 8 characters"
              className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            {errors.new_password && (
              <p className="mt-1 text-xs text-[var(--status-danger)]">
                {errors.new_password}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="reset-confirm-password"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Confirm New Password
            </label>
            <input
              id="reset-confirm-password"
              name="confirm_password"
              type="password"
              autoComplete="new-password"
              value={form.confirm_password}
              onChange={handleChange}
              placeholder="Re-enter new password"
              className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            {errors.confirm_password && (
              <p className="mt-1 text-xs text-[var(--status-danger)]">
                {errors.confirm_password}
              </p>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="md"
            className="w-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Updating password..." : "Update Password"}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
