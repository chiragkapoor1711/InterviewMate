import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "../components/common/PageHeader";
import { Reveal } from "../components/motion/MotionPrimitives";
import { Accordion } from "../components/ui/Accordion";
import { Button } from "../components/ui/Button";
import { FAQ_ITEMS } from "../data/siteContent";

export function FaqPage() {
  const categories = useMemo(
    () => ["All", ...new Set(FAQ_ITEMS.map((item) => item.category))],
    []
  );
  const [activeCategory, setActiveCategory] = useState("All");

  const filteredFaqs = useMemo(() => {
    if (activeCategory === "All") return FAQ_ITEMS;
    return FAQ_ITEMS.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  return (
    <div>
      <PageHeader
        eyebrow="Frequently Asked Questions"
        title="Clear answers about InterviewMate."
        description="Browse questions by topic or contact us directly if you need additional details."
      />

      <section className="py-16 sm:py-20">
        <Reveal className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="FAQ categories">
            {categories.map((cat) => {
              const isActive = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(cat)}
                  className={`rounded-[var(--radius-sm)] border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <Accordion items={filteredFaqs} defaultOpenIndex={0} />

          <div className="flex flex-col items-start justify-between gap-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Still have a question?
              </h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Send us a message and we will get back to you.
              </p>
            </div>
            <Link to="/contact">
              <Button variant="primary" size="md">
                Contact Us
              </Button>
            </Link>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
