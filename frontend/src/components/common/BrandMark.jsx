import { Compass } from "lucide-react";

export function BrandMark() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent-primary)] text-white shadow-[var(--shadow-xs)]">
        <Compass className="h-4 w-4" strokeWidth={2} />
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
          InterviewMate
        </span>
        <span className="hidden text-xs font-medium text-[var(--text-muted)] sm:inline">
          Preparation Studio
        </span>
      </div>
    </div>
  );
}
