import apiClient from "./apiClient";

export async function fetchAdminOverview() {
  const res = await apiClient.get("/api/v1/admin/overview");
  return res.data;
}

export async function fetchAdminUsers(params = {}) {
  const res = await apiClient.get("/api/v1/admin/users", { params });
  return res.data;
}

export async function fetchAdminUserDetail(userId) {
  const res = await apiClient.get(`/api/v1/admin/users/${userId}`);
  return res.data;
}

export async function updateAdminUserStatus(userId, isActive) {
  const res = await apiClient.patch(`/api/v1/admin/users/${userId}/status`, {
    is_active: isActive,
  });
  return res.data;
}

export async function updateAdminUserRole(userId, role) {
  const res = await apiClient.patch(`/api/v1/admin/users/${userId}/role`, {
    role,
  });
  return res.data;
}

export async function fetchAdminInterviews() {
  const res = await apiClient.get("/api/v1/admin/interviews");
  return res.data;
}

export async function fetchAdminContacts() {
  const res = await apiClient.get("/api/v1/admin/contacts");
  return res.data;
}

export async function fetchAdminRoles() {
  const res = await apiClient.get("/api/v1/admin/roles");
  return res.data;
}

export async function createAdminRole(name) {
  const res = await apiClient.post("/api/v1/admin/roles", { name });
  return res.data;
}

export async function updateAdminRole(id, payload) {
  const res = await apiClient.patch(`/api/v1/admin/roles/${id}`, payload);
  return res.data;
}

export async function deleteAdminRole(id) {
  const res = await apiClient.delete(`/api/v1/admin/roles/${id}`);
  return res.data;
}

export async function fetchAdminCategories() {
  const res = await apiClient.get("/api/v1/admin/categories");
  return res.data;
}

export async function createAdminCategory(name) {
  const res = await apiClient.post("/api/v1/admin/categories", { name });
  return res.data;
}

export async function updateAdminCategory(id, payload) {
  const res = await apiClient.patch(`/api/v1/admin/categories/${id}`, payload);
  return res.data;
}

export async function deleteAdminCategory(id) {
  const res = await apiClient.delete(`/api/v1/admin/categories/${id}`);
  return res.data;
}

export async function createAdminQuestion(payload) {
  const res = await apiClient.post("/api/v1/admin/questions", payload);
  return res.data;
}

export async function updateAdminQuestion(id, payload) {
  const res = await apiClient.put(`/api/v1/admin/questions/${id}`, payload);
  return res.data;
}

export async function deleteAdminQuestion(id) {
  const res = await apiClient.delete(`/api/v1/admin/questions/${id}`);
  return res.data;
}
