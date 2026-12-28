import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Code2, Play, XCircle } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import {
  fetchCodingQuestion,
  fetchCodingQuestions,
  submitCodingSolution,
} from "../../services/advancedService";

export function CodingInterviewPage() {
  const [questions, setQuestions] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [language, setLanguage] = useState("python");
  const [code, setCode] = useState("");
  const [submission, setSubmission] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchCodingQuestions()
      .then((list) => {
        setQuestions(list);
        if (list.length > 0) setSelectedId(list[0].id);
      })
      .catch((err) => setError(err?.message || "Unable to load coding questions."))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    setSubmission(null);
    fetchCodingQuestion(selectedId)
      .then((d) => {
        setDetail(d);
        setCode(d.starter_code?.[language] || "");
      })
      .catch((err) => setError(err?.message || "Unable to load problem."));
  }, [selectedId, language]);

  const handleRunCode = async () => {
    if (!detail) return;
    setError(null);
    setIsRunning(true);
    try {
      const res = await submitCodingSolution(detail.id, { language, code });
      setSubmission(res);
    } catch (err) {
      setError(err?.message || "Code execution failed.");
    } finally {
      setIsRunning(false);
    }
  };

  if (isLoading) {
    return <div className="h-64 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-subtle)]" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Live Coding Sandbox
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Solve algorithmic challenges and execute test cases safely inside an
            isolated subprocess sandbox.
          </p>
        </div>

        <select
          aria-label="Select coding problem"
          value={selectedId || ""}
          onChange={(e) => setSelectedId(Number(e.target.value))}
          className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-semibold"
        >
          {questions.map((q) => (
            <option key={q.id} value={q.id}>
              {q.title} ({q.difficulty})
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-[#ECC7C4] bg-[var(--status-danger-bg)] p-3.5 text-sm text-[var(--status-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {detail && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Problem Spec */}
          <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5 lg:col-span-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="navy">{detail.difficulty}</Badge>
              <Badge variant="teal">{detail.topic}</Badge>
            </div>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              {detail.title}
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {detail.description}
            </p>

            <div className="space-y-2">
              <p className="font-mono-code text-xs uppercase text-[var(--text-muted)]">
                Examples
              </p>
              {detail.examples.map((ex, i) => (
                <div
                  key={i}
                  className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono-code text-xs space-y-1"
                >
                  <div>Input: {ex.input}</div>
                  <div>Output: {ex.output}</div>
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <p className="font-mono-code text-xs uppercase text-[var(--text-muted)]">
                Constraints
              </p>
              <ul className="space-y-1 font-mono-code text-xs text-[var(--text-secondary)]">
                {detail.constraints.map((c, i) => (
                  <li key={i}>• {c}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Code Editor + Test Results */}
          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
              <div className="flex items-center justify-between border-b border-[var(--border-ink)] bg-[var(--bg-ink)] px-4 py-2.5 text-white">
                <div className="flex items-center gap-2 text-xs font-mono-code">
                  <Code2 className="h-4 w-4 text-teal-400" />
                  <span>Solution Editor</span>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Programming language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="rounded-[var(--radius-sm)] border border-[var(--border-ink)] bg-[var(--bg-ink-card)] px-2.5 py-1 text-xs text-white"
                  >
                    <option value="python">Python</option>
                    <option value="javascript">JavaScript</option>
                    <option value="java">Java</option>
                  </select>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleRunCode}
                    disabled={isRunning}
                  >
                    <Play className="h-3.5 w-3.5" />
                    {isRunning ? "Running..." : "Run & Submit"}
                  </Button>
                </div>
              </div>

              <textarea
                rows={14}
                spellCheck={false}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full bg-[#11161C] p-4 font-mono-code text-xs leading-relaxed text-slate-100 focus:outline-none"
              />
            </div>

            {submission && (
              <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {submission.status === "accepted" ? (
                      <CheckCircle2 className="h-5 w-5 text-[var(--status-success)]" />
                    ) : (
                      <XCircle className="h-5 w-5 text-[var(--status-danger)]" />
                    )}
                    <span className="font-bold text-sm uppercase">
                      {submission.status.replace(/_/g, " ")} ({submission.passed_count}/
                      {submission.total_count} passed)
                    </span>
                  </div>
                  <span className="font-mono-code text-xs text-[var(--text-muted)]">
                    {submission.complexity_note}
                  </span>
                </div>

                <div className="space-y-2">
                  {submission.results.map((r) => (
                    <div
                      key={r.case_index}
                      className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono-code text-xs space-y-1"
                    >
                      <div className="flex justify-between">
                        <span className="font-semibold">Case #{r.case_index}</span>
                        <Badge variant={r.passed ? "success" : "danger"}>
                          {r.passed ? "Passed" : "Failed"}
                        </Badge>
                      </div>
                      <div>Input: {r.input_preview}</div>
                      <div>Expected: {r.expected} | Actual: {r.actual}</div>
                      {r.error && (
                        <div className="text-[var(--status-danger)]">
                          Error: {r.error}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
