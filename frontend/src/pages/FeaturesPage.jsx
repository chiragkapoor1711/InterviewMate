import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { PageHeader } from "../components/common/PageHeader";
import {
  HoverLift,
  Reveal,
  StaggerContainer,
  StaggerItem,
} from "../components/motion/MotionPrimitives";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { INTERVIEW_CATEGORIES, KEY_FEATURES } from "../data/siteContent";

export function FeaturesPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Features"
        title="Focused tools for deliberate interview rehearsal."
        description="Every capability in InterviewMate is designed to sharpen structure, technical depth, and delivery under realistic time constraints."
      >
        <Link to="/how-it-works">
          <Button variant="primary" size="md">
            Start Practicing
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </PageHeader>

      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-6xl space-y-14 px-4 sm:px-6">
          <StaggerContainer className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {KEY_FEATURES.map((feature) => (
              <StaggerItem key={feature.title}>
                <HoverLift className="h-full">
                  <div className="h-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-xs)] transition-shadow hover:shadow-[var(--shadow-sm)]">
                    <div className="flex items-center justify-between">
                      <CheckCircle2 className="h-4 w-4 text-[var(--accent-primary)]" />
                      <Badge variant="neutral">{feature.tag}</Badge>
                    </div>
                    <h2 className="mt-4 text-base font-bold text-[var(--text-primary)]">
                      {feature.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {feature.description}
                    </p>
                  </div>
                </HoverLift>
              </StaggerItem>
            ))}
          </StaggerContainer>

          <Reveal className="space-y-4">
            <h2 className="font-display text-3xl font-bold text-[var(--text-primary)]">
              Supported Interview Tracks
            </h2>
            <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-xs)]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs uppercase tracking-wider text-[var(--text-muted)]">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Track</th>
                    <th className="px-5 py-3.5 font-semibold">Target Level</th>
                    <th className="px-5 py-3.5 font-semibold">Duration</th>
                    <th className="px-5 py-3.5 font-semibold">Primary Focus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {INTERVIEW_CATEGORIES.map((cat) => (
                    <tr key={cat.id} className="transition-colors hover:bg-[var(--bg-canvas)]">
                      <td className="px-5 py-4 font-semibold text-[var(--text-primary)]">
                        {cat.name}
                      </td>
                      <td className="px-5 py-4 font-medium text-[var(--accent-teal)]">
                        {cat.level}
                      </td>
                      <td className="px-5 py-4 font-mono-code text-xs text-[var(--text-muted)]">
                        {cat.duration}
                      </td>
                      <td className="px-5 py-4 text-[var(--text-secondary)]">
                        {cat.focus}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
