import apiClient from "./apiClient";

export async function fetchQuestions(params = {}) {
  const cleaned = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      cleaned[key] = value;
    }
  });
  const response = await apiClient.get("/api/v1/questions", { params: cleaned });
  return response.data;
}

export async function fetchQuestionById(id) {
  const response = await apiClient.get(`/api/v1/questions/${id}`);
  return response.data;
}

export async function fetchRoles() {
  const response = await apiClient.get("/api/v1/roles");
  return response.data.items;
}

export async function fetchCategories() {
  const response = await apiClient.get("/api/v1/categories");
  return response.data.items;
}
