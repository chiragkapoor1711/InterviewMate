import { cn } from "../../utils/formatters";

const BADGE_VARIANTS = {
  neutral:
    "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]",
  navy: "bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[#D2DFEE]",
  teal: "bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] border-[#C9E1E3]",
  success:
    "bg-[var(--status-success-bg)] text-[var(--status-success)] border-[#C6E2D2]",
  warning:
    "bg-[var(--status-warning-bg)] text-[var(--status-warning)] border-[#EBD5B3]",
  danger:
    "bg-[var(--status-danger-bg)] text-[var(--status-danger)] border-[#ECC7C4]",
};

export function Badge({ children, variant = "neutral", className = "" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        BADGE_VARIANTS[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
