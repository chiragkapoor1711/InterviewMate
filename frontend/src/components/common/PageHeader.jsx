import { motion } from "framer-motion";

export function PageHeader({ eyebrow, title, description, children }) {
  return (
    <section className="border-b border-[var(--border-ink)] bg-[var(--bg-ink)] py-14 text-white sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-3xl space-y-4"
        >
          {eyebrow && (
            <span className="inline-block rounded-[var(--radius-sm)] border border-white/15 bg-white/10 px-2.5 py-1 font-mono-code text-xs font-medium uppercase tracking-wider text-teal-300">
              {eyebrow}
            </span>
          )}
          <h1 className="font-display text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl">
            {title}
          </h1>
          {description && (
            <p className="text-base leading-relaxed text-slate-300 sm:text-lg">
              {description}
            </p>
          )}
          {children && <div className="pt-2">{children}</div>}
        </motion.div>
      </div>
    </section>
  );
}
