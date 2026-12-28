import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "../components/ui/Button";

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md py-16 text-center space-y-4">
      <p className="font-mono-code text-xs uppercase tracking-widest text-[var(--text-muted)]">
        404 — Page Not Found
      </p>
      <h1 className="font-display text-3xl text-[var(--text-primary)]">
        We couldn&apos;t find that page.
      </h1>
      <p className="text-sm text-[var(--text-secondary)]">
        The route you requested does not exist in this workspace.
      </p>
      <div className="pt-2">
        <Link to="/">
          <Button variant="secondary" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Return to Overview
          </Button>
        </Link>
      </div>
    </div>
  );
}
