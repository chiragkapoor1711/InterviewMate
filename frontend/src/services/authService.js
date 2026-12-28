import apiClient from "./apiClient";

export async function registerUser(payload) {
  const response = await apiClient.post("/api/v1/auth/register", payload);
  return response.data;
}

export async function loginUser(payload) {
  const response = await apiClient.post("/api/v1/auth/login", payload);
  return response.data;
}

export async function fetchCurrentUser() {
  const response = await apiClient.get("/api/v1/auth/me");
  return response.data;
}

export async function requestPasswordReset(payload) {
  const response = await apiClient.post(
    "/api/v1/auth/forgot-password",
    payload
  );
  return response.data;
}

export async function confirmPasswordReset(payload) {
  const response = await apiClient.post("/api/v1/auth/reset-password", payload);
  return response.data;
}
