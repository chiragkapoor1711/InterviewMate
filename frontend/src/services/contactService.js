import apiClient from "./apiClient";

export async function submitContactInquiry(payload) {
  const response = await apiClient.post("/api/v1/contact", payload);
  return response.data;
}
