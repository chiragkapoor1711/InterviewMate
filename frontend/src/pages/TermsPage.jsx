import { PageHeader } from "../components/common/PageHeader";

const TERMS_SECTIONS = [
  {
    title: "1. Acceptance of Terms",
    body: "By accessing or using the InterviewMate website, you agree to be bound by these Terms and Conditions. If you do not agree, please discontinue use of the site.",
  },
  {
    title: "2. Platform Purpose",
    body: "InterviewMate provides structured mock interview preparation resources. Content and sample rubrics are intended for educational practice and do not guarantee hiring outcomes.",
  },
  {
    title: "3. Acceptable Use",
    body: "You agree not to misuse the site, submit automated spam through contact forms, attempt unauthorized access to backend services, or interfere with platform availability.",
  },
  {
    title: "4. Intellectual Property",
    body: "All branding, interface layouts, rubric structures, and original copy on InterviewMate belong to InterviewMate and may not be redistributed commercially without permission.",
  },
  {
    title: "5. Limitation of Liability",
    body: "InterviewMate is provided on an 'as-is' basis. To the fullest extent permitted by law, InterviewMate is not liable for indirect or consequential damages arising from use of the website.",
  },
];

export function TermsPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Legal"
        title="Terms and Conditions"
        description="Effective date: December 28, 2026. Guidelines governing use of the InterviewMate website."
      />

      <section className="py-14 sm:py-18">
        <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6">
          {TERMS_SECTIONS.map((section) => (
            <article
              key={section.title}
              className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
            >
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                {section.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {section.body}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
