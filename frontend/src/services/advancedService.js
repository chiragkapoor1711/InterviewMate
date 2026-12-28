import apiClient from "./apiClient";

// ---- Resume Analyzer ----
export async function uploadResume(file) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await apiClient.post("/api/v1/resumes/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
}

export async function fetchResumes() {
  const res = await apiClient.get("/api/v1/resumes");
  return res.data;
}

export async function deleteResume(id) {
  const res = await apiClient.delete(`/api/v1/resumes/${id}`);
  return res.data;
}

export async function analyzeResume(id, payload) {
  const res = await apiClient.post(`/api/v1/resumes/${id}/analyze`, payload);
  return res.data;
}

export async function fetchResumeAnalyses(id) {
  const res = await apiClient.get(`/api/v1/resumes/${id}/analyses`);
  return res.data;
}

// ---- RAG Knowledge Assistant ----
export async function uploadRagDocument(file, title, roleTag) {
  const formData = new FormData();
  formData.append("file", file);
  if (title) formData.append("title", title);
  if (roleTag) formData.append("role_tag", roleTag);
  const res = await apiClient.post("/api/v1/rag/documents/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
}

export async function fetchRagDocuments() {
  const res = await apiClient.get("/api/v1/rag/documents");
  return res.data;
}

export async function deleteRagDocument(id) {
  const res = await apiClient.delete(`/api/v1/rag/documents/${id}`);
  return res.data;
}

export async function askRagAssistant(payload) {
  const res = await apiClient.post("/api/v1/rag/ask", payload);
  return res.data;
}

// ---- Live Coding Interview ----
export async function fetchCodingQuestions() {
  const res = await apiClient.get("/api/v1/coding/questions");
  return res.data;
}

export async function fetchCodingQuestion(id) {
  const res = await apiClient.get(`/api/v1/coding/questions/${id}`);
  return res.data;
}

export async function submitCodingSolution(id, payload) {
  const res = await apiClient.post(`/api/v1/coding/questions/${id}/submit`, payload);
  return res.data;
}

// ---- Learning Roadmap ----
export async function fetchRoadmap() {
  const res = await apiClient.get("/api/v1/roadmap");
  return res.data;
}

export async function generateRoadmap(targetRole) {
  const res = await apiClient.post("/api/v1/roadmap/generate", {
    target_role: targetRole,
  });
  return res.data;
}

export async function toggleRoadmapTask(taskId, isCompleted) {
  const res = await apiClient.patch(`/api/v1/roadmap/tasks/${taskId}`, {
    is_completed: isCompleted,
  });
  return res.data;
}

// ---- Job Application Tracker ----
export async function fetchApplications() {
  const res = await apiClient.get("/api/v1/applications");
  return res.data;
}

export async function createApplication(payload) {
  const res = await apiClient.post("/api/v1/applications", payload);
  return res.data;
}

export async function updateApplication(id, payload) {
  const res = await apiClient.put(`/api/v1/applications/${id}`, payload);
  return res.data;
}

export async function deleteApplication(id) {
  const res = await apiClient.delete(`/api/v1/applications/${id}`);
  return res.data;
}
