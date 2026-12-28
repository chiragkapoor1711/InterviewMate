import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Clock,
  Layers,
  Play,
  SlidersHorizontal,
  Terminal,
} from "lucide-react";
import {
  HoverLift,
  Reveal,
  StaggerContainer,
  StaggerItem,
} from "../components/motion/MotionPrimitives";
import { SectionHeader } from "../components/common/SectionHeader";
import { Accordion } from "../components/ui/Accordion";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import {
  FAQ_ITEMS,
  HOW_IT_WORKS_STEPS,
  INTERVIEW_CATEGORIES,
  KEY_FEATURES,
  PLATFORM_BENEFITS,
  SAMPLE_TESTIMONIALS,
} from "../data/siteContent";

const HERO_TRACKS = [
  {
    id: "system-design",
    label: "System Design",
    duration: "60 min",
    prompt: "Design a distributed rate limiter for a multi-region API gateway.",
    progress: 72,
    rubric: [
      ["Scale & Latency Framing", "Defines QPS targets and p99 bounds"],
      ["Algorithm Selection", "Compares token bucket vs. sliding log"],
      ["Failure Isolation", "Handles Redis shard failover cleanly"],
    ],
  },
  {
    id: "algorithms",
    label: "Algorithms",
    duration: "45 min",
    prompt: "Implement an LRU cache with O(1) get and put operations.",
    progress: 85,
    rubric: [
      ["Constraint Clarification", "Confirms capacity bounds and thread safety"],
      ["Data Structure Choice", "Pairs hash map with doubly linked list"],
      ["Edge-Case Coverage", "Tests capacity=1 and duplicate key updates"],
    ],
  },
  {
    id: "behavioral",
    label: "Behavioral",
    duration: "30 min",
    prompt: "Tell me about a time you resolved a high-stakes architectural disagreement.",
    progress: 64,
    rubric: [
      ["STAR Clarity", "Sets context and personal ownership in <45s"],
      ["Evidence & Trade-offs", "Cites measurable impact and alternatives"],
      ["Outcome Reflection", "Articulates what changed for the team"],
    ],
  },
];

const MARQUEE_ITEMS = [
  "System Design",
  "Algorithms & Data Structures",
  "Behavioral Leadership",
  "Distributed Systems",
  "Frontend Architecture",
  "Backend & SQL Indexing",
  "Product Strategy",
  "API Contracts",
];

export function HomePage() {
  const [activeTrackId, setActiveTrackId] = useState(HERO_TRACKS[0].id);
  const [activeStepIdx, setActiveStepIdx] = useState(0);

  const activeTrack =
    HERO_TRACKS.find((t) => t.id === activeTrackId) || HERO_TRACKS[0];
  const activeStep = HOW_IT_WORKS_STEPS[activeStepIdx];
  const previewFaqs = FAQ_ITEMS.slice(0, 4);

  return (
    <div className="overflow-x-hidden">
      {/* 1. Animated Hero + Interactive Session Simulator */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-14 sm:py-20 lg:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-6 lg:col-span-6"
          >
            <div className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] shadow-[var(--shadow-xs)]">
              <span className="h-2 w-2 rounded-full bg-[var(--accent-teal)]" />
              Structured Mock Interview Studio
            </div>

            <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-[3.4rem]">
              Practice interviews with{" "}
              <span className="text-[var(--accent-primary)]">
                panel-grade
              </span>{" "}
              precision.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              Rehearse technical, system design, and behavioral rounds under
              realistic time constraints—then inspect rubric-grounded notes on
              every decision.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/how-it-works">
                <Button variant="primary" size="lg">
                  Start Practicing
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/features">
                <Button variant="secondary" size="lg">
                  Explore Features
                </Button>
              </Link>
            </div>
          </motion.div>

          {/* Interactive Track Preview Widget */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-md)]">
              {/* Interactive Track Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3">
                <div className="flex items-center gap-1.5">
                  <Terminal className="h-4 w-4 text-[var(--accent-primary)]" />
                  <span className="font-mono-code text-xs font-semibold text-[var(--text-primary)]">
                    LIVE RUBRIC PREVIEW
                  </span>
                </div>
                <div className="flex gap-1 rounded-[var(--radius-sm)] bg-[var(--bg-subtle)] p-1">
                  {HERO_TRACKS.map((track) => {
                    const selected = track.id === activeTrackId;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => setActiveTrackId(track.id)}
                        className={`relative rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                          selected
                            ? "text-white"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {selected && (
                          <motion.span
                            layoutId="hero-track-pill"
                            transition={{
                              type: "spring",
                              stiffness: 420,
                              damping: 30,
                            }}
                            className="absolute inset-0 rounded-[var(--radius-sm)] bg-[var(--accent-primary)]"
                          />
                        )}
                        <span className="relative z-10">{track.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Animated Track Body */}
              <div className="p-5 sm:p-6">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTrack.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                    className="space-y-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-mono-code text-[11px] uppercase tracking-wider text-[var(--accent-teal)]">
                          Active Prompt
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[var(--text-primary)] sm:text-base">
                          {activeTrack.prompt}
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono-code text-xs text-[var(--text-secondary)]">
                        <Clock className="h-3.5 w-3.5" />
                        {activeTrack.duration}
                      </span>
                    </div>

                    {/* Animated Cadence Progress Bar */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between font-mono-code text-[11px] text-[var(--text-muted)]">
                        <span>Session Cadence</span>
                        <span>{activeTrack.progress}% Complete</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${activeTrack.progress}%` }}
                          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full bg-[var(--accent-teal)]"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      {activeTrack.rubric.map(([title, desc]) => (
                        <div
                          key={title}
                          className="flex items-start gap-3 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5"
                        >
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                          <div>
                            <p className="text-xs font-semibold text-[var(--text-primary)]">
                              {title}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)]">
                              {desc}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Continuous Marquee Strip */}
      <div className="border-b border-[var(--border-ink)] bg-[var(--bg-ink)] py-3.5 text-slate-300 overflow-hidden">
        <div className="animate-marquee flex items-center gap-8 whitespace-nowrap font-mono-code text-xs uppercase tracking-widest">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span key={`${item}-${idx}`} className="inline-flex items-center gap-8">
              <span>{item}</span>
              <span className="text-[var(--accent-teal)]">•</span>
            </span>
          ))}
        </div>
      </div>

      {/* 3. Platform Introduction (Dark High-Contrast Section) */}
      <section className="bg-[var(--bg-ink)] py-16 text-white sm:py-22">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <Reveal className="lg:col-span-6 space-y-3">
              <p className="font-mono-code text-xs font-semibold uppercase tracking-wider text-teal-400">
                Why InterviewMate
              </p>
              <h2 className="font-display text-3xl font-bold leading-tight text-white sm:text-4xl">
                Passive reading builds familiarity. Structured rehearsal builds fluency.
              </h2>
            </Reveal>
            <Reveal delay={0.1} className="lg:col-span-6">
              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                Hiring panels evaluate how you clarify ambiguity, weigh
                trade-offs, and stay composed under time pressure. InterviewMate
                replaces aimless question lists with deliberate, rubric-driven
                practice.
              </p>
            </Reveal>
          </div>

          <StaggerContainer className="mt-12 grid gap-5 sm:grid-cols-3">
            {[
              {
                num: "01",
                title: "Rubric First",
                desc: "Every prompt maps directly to the evaluation criteria real interviewers score.",
              },
              {
                num: "02",
                title: "Realistic Cadence",
                desc: "Timed segments train you when to clarify, when to commit, and when to wrap up.",
              },
              {
                num: "03",
                title: "Actionable Review",
                desc: "Pinpoint weak spots in pacing or technical depth and drill them immediately.",
              },
            ].map((card) => (
              <StaggerItem key={card.num}>
                <HoverLift>
                  <div className="h-full rounded-[var(--radius-md)] border border-[var(--border-ink)] bg-[var(--bg-ink-card)] p-6 transition-colors hover:border-slate-500">
                    <span className="font-mono-code text-xs text-teal-400">
                      {card.num}
                    </span>
                    <h3 className="mt-3 text-lg font-bold text-white">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">
                      {card.desc}
                    </p>
                  </div>
                </HoverLift>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* 4. Interactive How It Works Stepper */}
      <section className="py-16 sm:py-22">
        <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
          <Reveal>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <SectionHeader
                eyebrow="How It Works"
                title="Three deliberate steps per session."
                description="Click through each stage to see how a practice loop unfolds."
              />
              <Link
                to="/how-it-works"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline"
              >
                Full walkthrough
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-5">
              {HOW_IT_WORKS_STEPS.map((item, idx) => {
                const active = idx === activeStepIdx;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setActiveStepIdx(idx)}
                    className={`w-full rounded-[var(--radius-md)] border p-4 text-left transition-all cursor-pointer ${
                      active
                        ? "border-[var(--accent-primary)] bg-[var(--bg-surface)] shadow-[var(--shadow-sm)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-code text-xs font-semibold text-[var(--accent-teal)]">
                        STEP {item.step}
                      </span>
                      {active && (
                        <Play className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                      )}
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-[var(--text-primary)] sm:text-base">
                      {item.title}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7">
              <div className="flex h-full flex-col justify-between rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)] sm:p-8">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeStep.step}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-4"
                  >
                    <Badge variant="navy">Step {activeStep.step}</Badge>
                    <h3 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
                      {activeStep.title}
                    </h3>
                    <p className="text-base leading-relaxed text-[var(--text-secondary)]">
                      {activeStep.description}
                    </p>
                    <div className="rounded-[var(--radius-sm)] border-l-2 border-[var(--accent-teal)] bg-[var(--bg-canvas)] p-4 text-sm text-[var(--text-secondary)]">
                      {activeStep.detail}
                    </div>
                  </motion.div>
                </AnimatePresence>

                <div className="mt-6 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
                  <span className="font-mono-code text-xs text-[var(--text-muted)]">
                    Stage {activeStepIdx + 1} of {HOW_IT_WORKS_STEPS.length}
                  </span>
                  <Link to="/how-it-works">
                    <Button variant="primary" size="sm">
                      Start Practicing
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Interview Categories */}
      <section className="border-y border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-16 sm:py-22">
        <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
          <Reveal>
            <SectionHeader
              eyebrow="Interview Categories"
              title="Tracks calibrated to your target role."
              description="Choose focused sessions across coding, architecture, product, and leadership rounds."
            />
          </Reveal>

          <StaggerContainer className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {INTERVIEW_CATEGORIES.map((category) => (
              <StaggerItem key={category.id}>
                <HoverLift className="h-full">
                  <div className="group h-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] border-t-2 border-t-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 transition-all hover:border-t-[var(--accent-primary)] hover:shadow-[var(--shadow-sm)]">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-[var(--text-primary)]">
                        {category.name}
                      </h3>
                      <span className="font-mono-code text-xs text-[var(--text-muted)]">
                        {category.duration}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-[var(--accent-teal)]">
                      {category.level}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {category.focus}
                    </p>
                  </div>
                </HoverLift>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* 6. Platform Benefits */}
      <section className="py-16 sm:py-22">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <Reveal className="space-y-4 lg:col-span-5">
            <SectionHeader
              eyebrow="Platform Benefits"
              title="Built for candidates who take preparation seriously."
              description="Clear structure, honest evaluation, and measurable progression."
            />
            <div className="pt-2">
              <Link to="/about">
                <Button variant="secondary" size="md">
                  About Our Approach
                </Button>
              </Link>
            </div>
          </Reveal>

          <StaggerContainer className="space-y-3.5 lg:col-span-7">
            {PLATFORM_BENEFITS.map((benefit, idx) => (
              <StaggerItem key={benefit.title}>
                <div className="flex gap-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 transition-colors hover:border-[var(--border-strong)]">
                  <span className="font-mono-code text-xs font-semibold text-[var(--accent-primary)]">
                    0{idx + 1}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
                      {benefit.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {benefit.description}
                    </p>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* 7. Key Features (Asymmetric Bento Grid) */}
      <section className="border-y border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 py-16 sm:py-22">
        <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
          <Reveal>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <SectionHeader
                eyebrow="Key Features"
                title="Everything needed for structured rehearsal."
              />
              <Link
                to="/features"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline"
              >
                Explore all features
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>

          <StaggerContainer className="grid gap-5 md:grid-cols-6">
            {KEY_FEATURES.map((feature, idx) => {
              const spanClass = idx < 2 ? "md:col-span-3" : "md:col-span-3 lg:col-span-3";
              return (
                <StaggerItem key={feature.title} className={spanClass}>
                  <HoverLift className="h-full">
                    <div className="flex h-full flex-col justify-between rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 transition-shadow hover:shadow-[var(--shadow-sm)]">
                      <div>
                        <div className="flex items-center justify-between">
                          <div className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                            {idx % 2 === 0 ? (
                              <Layers className="h-4 w-4" />
                            ) : (
                              <SlidersHorizontal className="h-4 w-4" />
                            )}
                          </div>
                          <Badge variant="neutral">{feature.tag}</Badge>
                        </div>
                        <h3 className="mt-4 text-base font-bold text-[var(--text-primary)]">
                          {feature.title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                          {feature.description}
                        </p>
                      </div>
                    </div>
                  </HoverLift>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* 8. Testimonials (Clearly Marked Sample Content) */}
      <section className="py-16 sm:py-22">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
          <Reveal>
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <SectionHeader
                eyebrow="Candidate Perspectives"
                title="How structured feedback sharpens delivery."
              />
              <Badge variant="warning">Illustrative Sample Content</Badge>
            </div>
          </Reveal>

          <StaggerContainer className="grid gap-6 md:grid-cols-2">
            {SAMPLE_TESTIMONIALS.map((item) => (
              <StaggerItem key={item.author}>
                <figure className="flex h-full flex-col justify-between rounded-[var(--radius-md)] border border-[var(--border-ink)] bg-[var(--bg-ink)] p-6 text-white">
                  <blockquote className="text-base leading-relaxed text-slate-200">
                    &ldquo;{item.quote}&rdquo;
                  </blockquote>
                  <figcaption className="mt-6 flex items-center justify-between border-t border-[var(--border-ink)] pt-4">
                    <div>
                      <p className="text-sm font-bold text-white">
                        {item.author}
                      </p>
                      <p className="text-xs text-slate-400">{item.role}</p>
                    </div>
                    <span className="font-mono-code text-[11px] text-teal-300">
                      {item.sampleLabel}
                    </span>
                  </figcaption>
                </figure>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* 9. FAQ Preview */}
      <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-16 sm:py-22">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <Reveal className="space-y-4 lg:col-span-4">
            <SectionHeader
              eyebrow="FAQ"
              title="Common questions."
              description="Quick answers about tracks, session format, and privacy."
            />
            <Link
              to="/faq"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline"
            >
              Browse all FAQs
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-8">
            <Accordion items={previewFaqs} defaultOpenIndex={0} />
          </Reveal>
        </div>
      </section>

      {/* Bottom CTA Strip */}
      <section className="border-t border-[var(--border-ink)] bg-[var(--accent-primary)] py-14 text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
          <div className="space-y-1.5">
            <h2 className="font-display text-3xl font-bold tracking-tight">
              Ready to structure your next interview loop?
            </h2>
            <p className="text-sm text-blue-100">
              Explore the practice workflow or reach out to our team with
              questions.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/how-it-works">
              <Button
                variant="secondary"
                size="lg"
                className="border-transparent bg-white text-[var(--accent-primary)] hover:bg-[var(--bg-canvas)]"
              >
                Start Practicing
              </Button>
            </Link>
            <Link to="/contact">
              <Button
                variant="ghost"
                size="lg"
                className="border border-white/30 text-white hover:bg-white/10 hover:text-white"
              >
                Contact Us
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
