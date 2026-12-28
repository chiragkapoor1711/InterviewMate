import { PageHeader } from "../components/common/PageHeader";

const PRIVACY_SECTIONS = [
  {
    title: "1. Information We Collect",
    body: "When you submit a contact inquiry on InterviewMate, we collect the name, email address, topic, and message you provide. We do not collect payment details or unrelated personal data on the public website.",
  },
  {
    title: "2. How We Use Information",
    body: "Contact details are used solely to respond to your inquiry, provide requested platform information, and improve support quality. We do not sell, rent, or trade your personal information.",
  },
  {
    title: "3. Data Storage and Security",
    body: "Submitted inquiries are stored in our relational database with restricted access and environment-isolated credentials. While no system is completely immune to risk, we apply standard safeguards to protect stored records.",
  },
  {
    title: "4. Retention and Deletion",
    body: "We retain inquiry records only for as long as necessary to address your request or meet legal obligations. You may request deletion of your contact submission by reaching out through our Contact Us page.",
  },
  {
    title: "5. Policy Updates",
    body: "We may update this Privacy Policy as InterviewMate evolves. Material changes will be reflected on this page with an updated effective date.",
  },
];

export function PrivacyPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Legal"
        title="Privacy Policy"
        description="Effective date: December 28, 2026. How InterviewMate collects, stores, and protects information."
      />

      <section className="py-14 sm:py-18">
        <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6">
          {PRIVACY_SECTIONS.map((section) => (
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
