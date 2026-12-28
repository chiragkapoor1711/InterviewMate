import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "../components/common/PageHeader";
import {
  HoverLift,
  Reveal,
  StaggerContainer,
  StaggerItem,
} from "../components/motion/MotionPrimitives";
import { Button } from "../components/ui/Button";

const PRINCIPLES = [
  {
    title: "Structure over volume",
    description:
      "Practicing ten unfocused prompts teaches less than dissecting two sessions against a clear hiring rubric.",
  },
  {
    title: "Calm, honest feedback",
    description:
      "Candidates deserve specific notes on pacing, structure, and trade-offs—not inflated scores or vague encouragement.",
  },
  {
    title: "Respect for candidate focus",
    description:
      "Every interface choice prioritizes readability, low cognitive noise, and deliberate reflection.",
  },
];

export function AboutPage() {
  return (
    <div>
      <PageHeader
        eyebrow="About InterviewMate"
        title="Built around how interviews are actually evaluated."
        description="InterviewMate was created to bridge the gap between passive study guides and the real-time clarity required in technical and leadership interviews."
      />

      <section className="py-16 sm:py-20">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-12">
          <Reveal className="space-y-4 lg:col-span-5">
            <h2 className="font-display text-3xl font-bold text-[var(--text-primary)]">
              Why we built a sharper preparation studio.
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Most interview prep tools overwhelm candidates with hundreds of
              unorganized prompts, gamified streaks, and generic tips. When
              facing an actual hiring panel, what matters is whether you can
              clarify constraints, reason through trade-offs, and communicate
              concisely.
            </p>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Our platform models the structure of real evaluation rubrics so
              candidates can rehearse deliberately and track tangible
              improvements.
            </p>
          </Reveal>

          <StaggerContainer className="space-y-4 lg:col-span-7">
            {PRINCIPLES.map((item, idx) => (
              <StaggerItem key={item.title}>
                <HoverLift>
                  <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-xs)]">
                    <span className="font-mono-code text-xs font-semibold text-[var(--accent-teal)]">
                      0{idx + 1}
                    </span>
                    <h3 className="mt-2 text-base font-bold text-[var(--text-primary)]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {item.description}
                    </p>
                  </div>
                </HoverLift>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-14">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
              Have questions about cohort or individual access?
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Write to our team directly and we will respond with details.
            </p>
          </div>
          <Link to="/contact">
            <Button variant="primary" size="md">
              Contact Us
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
