import apiClient from "./apiClient";

export async function fetchDashboardOverview() {
  const response = await apiClient.get("/api/v1/dashboard/overview");
  return response.data;
}

export async function fetchInterviewOptions() {
  const response = await apiClient.get("/api/v1/interviews/options");
  return response.data;
}

export async function fetchInterviewPreferences() {
  const response = await apiClient.get("/api/v1/interviews/preferences");
  return response.data;
}

export async function saveInterviewPreferences(payload) {
  const response = await apiClient.put("/api/v1/interviews/preferences", payload);
  return response.data;
}

export async function configureInterview(payload) {
  const response = await apiClient.post("/api/v1/interviews/configure", payload);
  return response.data;
}

export async function startInterviewSession(payload) {
  const response = await apiClient.post("/api/v1/interviews", payload);
  return response.data;
}

export async function fetchUserInterviews() {
  const response = await apiClient.get("/api/v1/interviews");
  return response.data;
}

export async function fetchInterviewSession(id) {
  const response = await apiClient.get(`/api/v1/interviews/${id}`);
  return response.data;
}

export async function submitInterviewAnswer(id, payload) {
  const response = await apiClient.post(`/api/v1/interviews/${id}/answers`, payload);
  return response.data;
}

export async function submitInterviewFollowUp(id, payload) {
  const response = await apiClient.post(
    `/api/v1/interviews/${id}/follow-up`,
    payload
  );
  return response.data;
}

export async function completeInterviewSession(id, abandoned = false) {
  const response = await apiClient.post(`/api/v1/interviews/${id}/complete`, {
    abandoned,
  });
  return response.data;
}

export async function fetchInterviewReport(id) {
  const response = await apiClient.get(`/api/v1/interviews/${id}/report`);
  return response.data;
}

export async function fetchInterviewHistory(params = {}) {
  const cleaned = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") {
      cleaned[k] = v;
    }
  });
  const response = await apiClient.get("/api/v1/interviews/history", {
    params: cleaned,
  });
  return response.data;
}

export async function deleteInterview(id) {
  const response = await apiClient.delete(`/api/v1/interviews/${id}`);
  return response.data;
}

export async function downloadInterviewReportPdf(id) {
  const response = await apiClient.get(`/api/v1/interviews/${id}/report/pdf`, {
    responseType: "blob",
  });
  const blobUrl = window.URL.createObjectURL(
    new Blob([response.data], { type: "application/pdf" })
  );
  const link = document.createElement("a");
  link.href = blobUrl;
  link.setAttribute("download", `interviewmate-report-${id}.pdf`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}

export async function fetchPerformanceAnalytics() {
  const response = await apiClient.get("/api/v1/analytics/performance");
  return response.data;
}
