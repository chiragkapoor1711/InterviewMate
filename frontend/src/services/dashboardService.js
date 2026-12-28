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

export async function completeInterviewSession(id, abandoned = false) {
  const response = await apiClient.post(`/api/v1/interviews/${id}/complete`, {
    abandoned,
  });
  return response.data;
}
