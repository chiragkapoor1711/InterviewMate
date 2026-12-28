import { useState } from "react";
import { AlertCircle, CheckCircle2, Mail, MapPin } from "lucide-react";
import { PageHeader } from "../components/common/PageHeader";
import { Button } from "../components/ui/Button";
import { submitContactInquiry } from "../services/contactService";
import { formatTimestamp } from "../utils/formatters";

const INITIAL_FORM = {
  name: "",
  email: "",
  topic: "General Inquiry",
  message: "",
};

const TOPICS = [
  "General Inquiry",
  "Interview Tracks & Content",
  "Team & University Access",
  "Technical Support",
];

function validateForm(values) {
  const errors = {};
  if (!values.name.trim() || values.name.trim().length < 2) {
    errors.name = "Please enter your name (at least 2 characters).";
  }
  const email = values.email.trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Please enter a valid email address.";
  }
  if (!values.topic.trim()) {
    errors.topic = "Please select a topic.";
  }
  if (!values.message.trim() || values.message.trim().length < 15) {
    errors.message = "Please enter a message of at least 15 characters.";
  }
  return errors;
}

export function ContactPage() {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submittedReceipt, setSubmittedReceipt] = useState(null);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    if (submitError) {
      setSubmitError(null);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError(null);

    const errors = validateForm(formData);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    try {
      const receipt = await submitContactInquiry({
        name: formData.name.trim(),
        email: formData.email.trim(),
        topic: formData.topic,
        message: formData.message.trim(),
      });
      setSubmittedReceipt(receipt);
      setFormData(INITIAL_FORM);
      setFieldErrors({});
    } catch (err) {
      setSubmitError(
        err?.message ||
          "Unable to submit your message right now. Please verify the backend service is running."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Contact Us"
        title="Get in touch with the InterviewMate team."
        description="Questions about preparation tracks, university cohorts, or technical issues? Send us a note below."
      />

      <section className="py-14 sm:py-18">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-12">
          {/* Contact Details */}
          <div className="space-y-6 lg:col-span-4">
            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Direct Channels
              </h2>
              <div className="flex items-start gap-3 text-sm text-[var(--text-secondary)]">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                <div>
                  <p className="font-medium text-[var(--text-primary)]">Email</p>
                  <p className="font-mono-code text-xs text-[var(--text-muted)]">
                    support@interviewmate.local
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 text-sm text-[var(--text-secondary)]">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                <div>
                  <p className="font-medium text-[var(--text-primary)]">
                    Response Window
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Monday – Friday, within 1–2 business days
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-8">
            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
              {submittedReceipt ? (
                <div className="space-y-4" role="status">
                  <div className="flex items-start gap-3 rounded-[var(--radius-sm)] border border-[#C6E2D2] bg-[var(--status-success-bg)] p-4 text-[var(--status-success)]">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                    <div className="space-y-1 text-sm">
                      <p className="font-semibold">
                        Inquiry received and saved (Reference #{submittedReceipt.id})
                      </p>
                      <p>
                        Thank you, {submittedReceipt.name}. Your message under{" "}
                        <span className="font-medium">
                          {submittedReceipt.topic}
                        </span>{" "}
                        was recorded at{" "}
                        {formatTimestamp(submittedReceipt.created_at)}.
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setSubmittedReceipt(null)}
                  >
                    Send another message
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  {submitError && (
                    <div
                      role="alert"
                      className="flex items-start gap-3 rounded-[var(--radius-sm)] border border-[#ECC7C4] bg-[var(--status-danger-bg)] p-4 text-sm text-[var(--status-danger)]"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-sm font-medium text-[var(--text-primary)]"
                      >
                        Full Name
                      </label>
                      <input
                        id="contact-name"
                        name="name"
                        type="text"
                        value={formData.name}
                        onChange={handleChange}
                        placeholder="Aarav Patel"
                        aria-invalid={Boolean(fieldErrors.name)}
                        className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                      />
                      {fieldErrors.name && (
                        <p className="mt-1 text-xs text-[var(--status-danger)]">
                          {fieldErrors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-sm font-medium text-[var(--text-primary)]"
                      >
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        name="email"
                        type="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="aarav@example.com"
                        aria-invalid={Boolean(fieldErrors.email)}
                        className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                      />
                      {fieldErrors.email && (
                        <p className="mt-1 text-xs text-[var(--status-danger)]">
                          {fieldErrors.email}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-topic"
                      className="block text-sm font-medium text-[var(--text-primary)]"
                    >
                      Topic
                    </label>
                    <select
                      id="contact-topic"
                      name="topic"
                      value={formData.topic}
                      onChange={handleChange}
                      className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                    >
                      {TOPICS.map((topic) => (
                        <option key={topic} value={topic}>
                          {topic}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.topic && (
                      <p className="mt-1 text-xs text-[var(--status-danger)]">
                        {fieldErrors.topic}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-sm font-medium text-[var(--text-primary)]"
                    >
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={5}
                      value={formData.message}
                      onChange={handleChange}
                      placeholder="Tell us how we can help..."
                      aria-invalid={Boolean(fieldErrors.message)}
                      className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                    />
                    {fieldErrors.message && (
                      <p className="mt-1 text-xs text-[var(--status-danger)]">
                        {fieldErrors.message}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-end">
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? "Submitting..." : "Send Message"}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
