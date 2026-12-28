import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "../components/common/PageHeader";
import {
  Reveal,
  StaggerContainer,
  StaggerItem,
} from "../components/motion/MotionPrimitives";
import { Button } from "../components/ui/Button";
import { HOW_IT_WORKS_STEPS } from "../data/siteContent";

const RUBRIC_DIMENSIONS = [
  {
    dimension: "Problem Framing",
    signal:
      "Clarifies constraints, edge cases, and success criteria before proposing a solution.",
  },
  {
    dimension: "Technical & Domain Depth",
    signal:
      "Selects appropriate algorithms, architectures, or product metrics with sound reasoning.",
  },
  {
    dimension: "Trade-off Articulation",
    signal:
      "Compares alternatives explicitly rather than presenting a single unexamined choice.",
  },
  {
    dimension: "Communication & Pacing",
    signal: "Delivers structured answers within realistic time boundaries.",
  },
];

export function HowItWorksPage() {
  return (
    <div>
      <PageHeader
        eyebrow="How It Works"
        title="A repeatable three-step practice loop."
        description="From selecting a role-calibrated track to reviewing rubric-grounded notes, every session is structured to build interview fluency."
      />

      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-6xl space-y-14 px-4 sm:px-6">
          <StaggerContainer className="space-y-5">
            {HOW_IT_WORKS_STEPS.map((item) => (
              <StaggerItem key={item.step}>
                <div className="grid gap-6 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-xs)] sm:grid-cols-12 sm:items-start">
                  <div className="sm:col-span-2">
                    <span className="font-mono-code text-sm font-semibold text-[var(--accent-teal)]">
                      STEP {item.step}
                    </span>
                  </div>
                  <div className="space-y-2 sm:col-span-10">
                    <h2 className="text-lg font-bold text-[var(--text-primary)]">
                      {item.title}
                    </h2>
                    <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                      {item.description}
                    </p>
                    <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                      {item.detail}
                    </p>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>

          <Reveal className="space-y-4">
            <h2 className="font-display text-3xl font-bold text-[var(--text-primary)]">
              What Every Session Evaluates
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {RUBRIC_DIMENSIONS.map((item) => (
                <div
                  key={item.dimension}
                  className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5"
                >
                  <h3 className="text-sm font-bold text-[var(--accent-primary)]">
                    {item.dimension}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {item.signal}
                  </p>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal>
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  Want to learn more or request cohort onboarding?
                </h3>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Explore common questions or send a message to our team.
                </p>
              </div>
              <div className="flex gap-3">
                <Link to="/faq">
                  <Button variant="secondary" size="md">
                    View FAQ
                  </Button>
                </Link>
                <Link to="/contact">
                  <Button variant="primary" size="md">
                    Contact Us
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
