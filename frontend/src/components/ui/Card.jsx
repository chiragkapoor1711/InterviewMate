import { cn } from "../../utils/formatters";

export function Card({ children, className = "" }) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-xs)]",
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = "" }) {
  return (
    <div
      className={cn(
        "border-b border-[var(--border-subtle)] px-6 py-4",
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardTitle({ children, className = "" }) {
  return (
    <h2
      className={cn(
        "text-base font-semibold tracking-tight text-[var(--text-primary)]",
        className
      )}
    >
      {children}
    </h2>
  );
}

export function CardDescription({ children, className = "" }) {
  return (
    <p className={cn("mt-0.5 text-sm text-[var(--text-muted)]", className)}>
      {children}
    </p>
  );
}

export function CardContent({ children, className = "" }) {
  return <div className={cn("px-6 py-5", className)}>{children}</div>;
}
