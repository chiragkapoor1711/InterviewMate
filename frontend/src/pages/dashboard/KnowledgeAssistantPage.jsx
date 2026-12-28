import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  FileText,
  Send,
  Trash2,
  Upload,
} from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import {
  askRagAssistant,
  deleteRagDocument,
  fetchRagDocuments,
  uploadRagDocument,
} from "../../services/advancedService";

export function KnowledgeAssistantPage() {
  const [documents, setDocuments] = useState([]);
  const [docTitle, setDocTitle] = useState("");
  const [roleTag, setRoleTag] = useState("");
  const [question, setQuestion] = useState("");
  const [filterRole, setFilterRole] = useState("");
  const [messages, setMessages] = useState([]);

  const [isUploading, setIsUploading] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const [error, setError] = useState(null);

  const loadDocs = useCallback(async () => {
    try {
      const list = await fetchRagDocuments();
      setDocuments(list);
    } catch (err) {
      setError(err?.message || "Unable to load documents.");
    }
  }, []);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setIsUploading(true);
    try {
      await uploadRagDocument(file, docTitle.trim(), roleTag.trim());
      setDocTitle("");
      await loadDocs();
    } catch (err) {
      setError(err?.message || "Document upload failed.");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const handleDeleteDoc = async (id) => {
    setError(null);
    try {
      await deleteRagDocument(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      setError(err?.message || "Failed to delete document.");
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    const q = question.trim();
    if (!q) return;
    setError(null);
    setIsAsking(true);
    setQuestion("");

    setMessages((prev) => [...prev, { role: "user", text: q }]);
    try {
      const res = await askRagAssistant({
        question: q,
        role_tag: filterRole.trim() || null,
        top_k: 4,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: res.answer,
          sufficient: res.sufficient_context,
          provider: res.provider,
          sources: res.sources,
        },
      ]);
    } catch (err) {
      setError(err?.message || "Assistant query failed.");
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          RAG Knowledge Assistant
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Upload your private study guides, system design notes, or PDFs and ask
          questions with source citations.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-[#ECC7C4] bg-[var(--status-danger-bg)] p-3.5 text-sm text-[var(--status-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Private Knowledge Base */}
        <div className="space-y-4 lg:col-span-4">
          <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Upload Study Document
            </h2>
            <input
              type="text"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder="Document title (optional)"
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={roleTag}
              onChange={(e) => setRoleTag(e.target.value)}
              placeholder="Role tag (e.g. Backend Developer)"
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
            />
            <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)]">
              <Upload className="h-4 w-4" />
              <span>{isUploading ? "Indexing..." : "Upload PDF / DOCX"}</span>
              <input
                type="file"
                accept=".pdf,.docx"
                onChange={handleUpload}
                disabled={isUploading}
                className="hidden"
              />
            </label>
          </div>

          <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Your Indexed Documents ({documents.length})
            </h2>
            {documents.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                No documents uploaded yet.
              </p>
            ) : (
              <div className="space-y-2">
                {documents.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-start justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="truncate font-semibold text-[var(--text-primary)]">
                        <FileText className="mr-1 inline h-3.5 w-3.5 text-[var(--accent-primary)]" />
                        {d.title}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="success">{d.chunk_count} chunks</Badge>
                        {d.role_tag && <Badge variant="teal">{d.role_tag}</Badge>}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteDoc(d.id)}
                      className="text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Assistant Chat */}
        <div className="flex flex-col rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:col-span-8 min-h-[520px]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3.5">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <BookOpen className="h-4 w-4 text-[var(--accent-teal)]" />
              Grounded Q&amp;A
            </div>
            <input
              type="text"
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              placeholder="Filter by role tag..."
              className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1 text-xs"
            />
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.length === 0 ? (
              <div className="py-16 text-center text-sm text-[var(--text-muted)]">
                Ask any question about your uploaded notes or study guides.
                Answers include exact document and page citations.
              </div>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`rounded-[var(--radius-md)] p-4 text-sm ${
                    m.role === "user"
                      ? "ml-auto max-w-xl bg-[var(--accent-primary)] text-white"
                      : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] space-y-3"
                  }`}
                >
                  <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>
                  {m.sources && m.sources.length > 0 && (
                    <div className="border-t border-[var(--border-subtle)] pt-3 space-y-1.5">
                      <p className="font-mono-code text-[11px] uppercase text-[var(--text-muted)]">
                        Retrieved Sources ({m.provider})
                      </p>
                      {m.sources.map((s, sIdx) => (
                        <div
                          key={sIdx}
                          className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                        >
                          <div className="flex justify-between font-semibold">
                            <span>
                              [Source {sIdx + 1}] {s.document_title}
                              {s.page_number ? ` (p.${s.page_number})` : ""}
                            </span>
                            <span className="font-mono-code text-[var(--accent-teal)]">
                              sim {s.similarity}
                            </span>
                          </div>
                          <p className="mt-1 text-[var(--text-secondary)]">
                            {s.snippet}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleAsk}
            className="flex gap-2 border-t border-[var(--border-subtle)] p-4"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask a question from your uploaded documents..."
              className="flex-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm focus:border-[var(--accent-primary)] focus:outline-none"
            />
            <Button type="submit" variant="primary" size="md" disabled={isAsking}>
              <Send className="h-4 w-4" />
              {isAsking ? "Searching..." : "Ask"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
