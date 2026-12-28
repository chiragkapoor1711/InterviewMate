import { motion } from "framer-motion";

export function AuthShell({ eyebrow, title, description, children }) {
  return (
    <section className="py-12 sm:py-18">
      <div className="mx-auto max-w-md px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)] sm:p-8"
        >
          <div className="space-y-2 border-b border-[var(--border-subtle)] pb-5">
            {eyebrow && (
              <p className="font-mono-code text-xs font-semibold uppercase tracking-wider text-[var(--accent-teal)]">
                {eyebrow}
              </p>
            )}
            <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {title}
            </h1>
            {description && (
              <p className="text-sm text-[var(--text-secondary)]">
                {description}
              </p>
            )}
          </div>
          <div className="pt-6">{children}</div>
        </motion.div>
      </div>
    </section>
  );
}
