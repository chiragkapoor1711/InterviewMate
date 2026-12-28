import { cn } from "../../utils/formatters";

export function SectionHeader({
  eyebrow,
  title,
  description,
  align = "left",
  className = "",
}) {
  return (
    <div
      className={cn(
        "space-y-2.5",
        align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl",
        className
      )}
    >
      {eyebrow && (
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-teal)]">
          {eyebrow}
        </p>
      )}
      <h2 className="font-display text-3xl leading-snug tracking-tight text-[var(--text-primary)] sm:text-4xl">
        {title}
      </h2>
      {description && (
        <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
          {description}
        </p>
      )}
    </div>
  );
}
