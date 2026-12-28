import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import {
  analyzeResume,
  deleteResume,
  fetchResumeAnalyses,
  fetchResumes,
  uploadResume,
} from "../../services/advancedService";

export function ResumeAnalyzerPage() {
  const [resumes, setResumes] = useState([]);
  const [selectedResume, setSelectedResume] = useState(null);
  const [analyses, setAnalyses] = useState([]);
  const [latestAnalysis, setLatestAnalysis] = useState(null);

  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [jdText, setJdText] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState(null);

  const loadResumes = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await fetchResumes();
      setResumes(list);
      if (list.length > 0 && !selectedResume) {
        setSelectedResume(list[0]);
      }
    } catch (err) {
      setError(err?.message || "Unable to load resumes.");
    } finally {
      setIsLoading(false);
    }
  }, [selectedResume]);

  useEffect(() => {
    loadResumes();
  }, [loadResumes]);

  useEffect(() => {
    if (!selectedResume) {
      setAnalyses([]);
      return;
    }
    fetchResumeAnalyses(selectedResume.id)
      .then((data) => {
        setAnalyses(data);
        if (data.length > 0) setLatestAnalysis(data[0]);
      })
      .catch((err) => {
        setError(err?.message || "Unable to load resume analyses.");
      });
  }, [selectedResume]);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setIsUploading(true);
    try {
      const created = await uploadResume(file);
      setResumes((prev) => [created, ...prev]);
      setSelectedResume(created);
      setLatestAnalysis(null);
    } catch (err) {
      setError(err?.message || "Resume upload failed.");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const handleDelete = async (id) => {
    setError(null);
    try {
      await deleteResume(id);
      const next = resumes.filter((r) => r.id !== id);
      setResumes(next);
      if (selectedResume?.id === id) {
        setSelectedResume(next[0] || null);
        setLatestAnalysis(null);
      }
    } catch (err) {
      setError(err?.message || "Failed to delete resume.");
    }
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!selectedResume) return;
    setError(null);
    setIsAnalyzing(true);
    try {
      const result = await analyzeResume(selectedResume.id, {
        job_title: jobTitle.trim() || "Target Role",
        company: company.trim() || null,
        job_description_text: jdText.trim() || null,
      });
      setLatestAnalysis(result);
      setAnalyses((prev) => [result, ...prev]);
    } catch (err) {
      setError(err?.message || "Analysis failed.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Resume Analyzer &amp; ATS Matcher
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Upload a PDF or DOCX resume, inspect extracted sections, and match
            against any Job Description.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)]">
          <Upload className="h-4 w-4" />
          <span>{isUploading ? "Uploading..." : "Upload PDF / DOCX"}</span>
          <input
            type="file"
            accept=".pdf,.docx"
            onChange={handleFileChange}
            disabled={isUploading}
            className="hidden"
          />
        </label>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-[#ECC7C4] bg-[var(--status-danger-bg)] p-3.5 text-sm text-[var(--status-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <div className="h-48 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-subtle)]" />
      ) : resumes.length === 0 ? (
        <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center space-y-2">
          <FileText className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            No resumes uploaded yet
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            Upload a PDF or DOCX resume (max 5 MB) to calculate your ATS score.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Resumes + Parsed Sections */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Your Resumes
              </h2>
              <div className="space-y-2">
                {resumes.map((r) => (
                  <div
                    key={r.id}
                    onClick={() => setSelectedResume(r)}
                    className={`flex items-center justify-between rounded-[var(--radius-sm)] border px-3.5 py-2.5 text-sm cursor-pointer ${
                      selectedResume?.id === r.id
                        ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]/50"
                        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[var(--text-primary)]">
                        {r.original_filename}
                      </p>
                      <p className="font-mono-code text-[11px] text-[var(--text-muted)]">
                        {r.file_type.toUpperCase()} ·{" "}
                        {Math.round(r.file_size_bytes / 1024)} KB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(r.id);
                      }}
                      className="text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {selectedResume && (
              <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  Extracted Resume Profile
                </h2>
                <div>
                  <p className="font-mono-code text-xs uppercase text-[var(--text-muted)] mb-1.5">
                    Detected Skills ({selectedResume.parsed_sections.skills.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedResume.parsed_sections.skills.map((s) => (
                      <Badge key={s} variant="navy">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>
                {selectedResume.parsed_sections.education.length > 0 && (
                  <div>
                    <p className="font-mono-code text-xs uppercase text-[var(--text-muted)] mb-1">
                      Education
                    </p>
                    <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                      {selectedResume.parsed_sections.education.map((ed, i) => (
                        <li key={i}>• {ed}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {selectedResume.parsed_sections.projects.length > 0 && (
                  <div>
                    <p className="font-mono-code text-xs uppercase text-[var(--text-muted)] mb-1">
                      Projects
                    </p>
                    <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                      {selectedResume.parsed_sections.projects.slice(0, 4).map((p, i) => (
                        <li key={i}>• {p}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: JD Matcher + ATS Report */}
          <div className="space-y-6 lg:col-span-7">
            <form
              onSubmit={handleAnalyze}
              className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4"
            >
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Match Against Job Description (Optional)
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Target Job Title (e.g. Backend Engineer)"
                  className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Company (optional)"
                  className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <textarea
                rows={4}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder="Paste the Job Description here to compute skill-gap matching, or leave blank for general ATS scoring..."
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-sm"
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={isAnalyzing || !selectedResume}
                >
                  <Sparkles className="h-4 w-4" />
                  {isAnalyzing ? "Analyzing..." : "Calculate ATS Score"}
                </Button>
              </div>
            </form>

            {latestAnalysis && (
              <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
                  <div>
                    <p className="font-mono-code text-xs uppercase text-[var(--text-muted)]">
                      ATS Compatibility Score
                    </p>
                    <p className="font-display text-4xl font-bold text-[var(--accent-primary)]">
                      {latestAnalysis.ats_score}%
                    </p>
                  </div>
                  {latestAnalysis.job_title && (
                    <Badge variant="teal">{latestAnalysis.job_title}</Badge>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {Object.entries(latestAnalysis.score_breakdown).map(([k, v]) => (
                    <div
                      key={k}
                      className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 flex justify-between text-xs"
                    >
                      <span className="capitalize text-[var(--text-secondary)]">
                        {k.replace(/_/g, " ")}
                      </span>
                      <span className="font-mono-code font-semibold text-[var(--text-primary)]">
                        {v}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="grid gap-4 sm:grid-cols-2 text-xs">
                  <div>
                    <p className="font-mono-code uppercase text-[var(--status-success)] mb-1.5">
                      Matched Skills
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {latestAnalysis.matched_skills.map((s) => (
                        <Badge key={s} variant="success">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="font-mono-code uppercase text-[var(--status-warning)] mb-1.5">
                      Missing JD Keywords
                    </p>
                    {latestAnalysis.missing_keywords.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {latestAnalysis.missing_keywords.map((k) => (
                          <Badge key={k} variant="warning">
                            {k}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[var(--text-muted)]">
                        No missing JD keywords detected
                      </span>
                    )}
                  </div>
                </div>

                <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--accent-primary)]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Improvement Suggestions
                  </p>
                  <ul className="space-y-1 text-sm text-[var(--text-secondary)]">
                    {latestAnalysis.suggestions.map((s) => (
                      <li key={s}>• {s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {analyses.length > 1 && (
              <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-2">
                <h3 className="text-xs font-bold uppercase text-[var(--text-muted)]">
                  Previous Analyses
                </h3>
                <div className="divide-y divide-[var(--border-subtle)] text-xs">
                  {analyses.slice(0, 5).map((a) => (
                    <div key={a.id} className="flex justify-between py-2">
                      <span>{a.job_title || "General ATS Check"}</span>
                      <span className="font-mono-code font-semibold text-[var(--accent-primary)]">
                        {a.ats_score}%
                      </span>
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
