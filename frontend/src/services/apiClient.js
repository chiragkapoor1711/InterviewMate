import axios from "axios";

export const TOKEN_STORAGE_KEY = "interviewmate_token";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status ?? 0;
    const requestUrl = error.config?.url || "";
    const isAuthAttempt =
      requestUrl.includes("/auth/login") || requestUrl.includes("/auth/register");

    if (status === 401 && !isAuthAttempt) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.dispatchEvent(new CustomEvent("interviewmate:unauthorized"));
    }

    const normalizedError = {
      status,
      code: error.response?.data?.error?.code ?? "network_error",
      message:
        error.response?.data?.error?.message ??
        error.message ??
        "Unable to reach the backend service.",
      details: error.response?.data?.error?.details ?? null,
    };
    return Promise.reject(normalizedError);
  }
);

export default apiClient;
