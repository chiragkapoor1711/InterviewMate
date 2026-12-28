import { cn } from "../../utils/formatters";

const DOT_COLORS = {
  success: "bg-[var(--status-success)]",
  warning: "bg-[var(--status-warning)]",
  danger: "bg-[var(--status-danger)]",
  muted: "bg-[var(--text-muted)]",
};

export function StatusDot({ status = "muted", className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block h-2 w-2 rounded-full",
        DOT_COLORS[status] || DOT_COLORS.muted,
        className
      )}
    />
  );
}
