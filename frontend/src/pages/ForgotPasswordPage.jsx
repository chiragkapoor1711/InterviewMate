import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ArrowLeft, CheckCircle2 } from "lucide-react";
import { AuthShell } from "../components/auth/AuthShell";
import { Button } from "../components/ui/Button";
import { requestPasswordReset } from "../services/authService";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState(null);
  const [apiError, setApiError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldError(null);
    setApiError(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFieldError("Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await requestPasswordReset({ email: email.trim() });
      setResult(data);
    } catch (err) {
      setApiError(err?.message || "Unable to process your request.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Account Recovery"
      title="Forgot your password?"
      description="Enter your registered email address to request a password reset link."
    >
      {result ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-[var(--radius-sm)] border border-[#C6E2D2] bg-[var(--status-success-bg)] p-4 text-sm text-[var(--status-success)]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{result.message}</span>
          </div>

          {result.dev_reset_url && (
            <div className="space-y-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs">
              <p className="font-mono-code font-semibold uppercase tracking-wider text-[var(--accent-teal)]">
                Development Reset Workflow
              </p>
              <p className="text-[var(--text-secondary)]">
                Email delivery is not configured in local development. Use the
                generated reset link below:
              </p>
              <a
                href={result.dev_reset_url}
                className="block break-all font-mono-code text-[var(--accent-primary)] underline"
              >
                {result.dev_reset_url}
              </a>
            </div>
          )}

          <Link to="/login" className="block">
            <Button variant="secondary" size="sm" className="w-full">
              <ArrowLeft className="h-4 w-4" />
              Back to Login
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

          <div>
            <label
              htmlFor="forgot-email"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Email Address
            </label>
            <input
              id="forgot-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setFieldError(null);
              }}
              placeholder="aarav@example.com"
              className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            {fieldError && (
              <p className="mt-1 text-xs text-[var(--status-danger)]">
                {fieldError}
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
            {isSubmitting ? "Requesting reset..." : "Request Reset Link"}
          </Button>

          <p className="pt-2 text-center text-xs text-[var(--text-secondary)]">
            Remembered your password?{" "}
            <Link
              to="/login"
              className="font-semibold text-[var(--accent-primary)] hover:underline"
            >
              Back to Sign In
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
