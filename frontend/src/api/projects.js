import { apiRequest } from "./client.js";

// GET /api/projects (signal = om het ophalen af te breken)
export function getProjects(signal) {
  return apiRequest("/projects", { signal });
}

// GET /api/projects/{id}
export function getProject(id, signal) {
  return apiRequest(`/projects/${id}`, { signal });
}

// POST /api/projects (alleen Editor/Admin)
export function createProject(project) {
  return apiRequest("/projects", { method: "POST", body: project });
}

// PUT /api/projects/{id} (alleen Editor/Admin)
export function updateProject(id, project) {
  return apiRequest(`/projects/${id}`, { method: "PUT", body: project });
}

// DELETE /api/projects/{id} (alleen Editor/Admin)
export function deleteProject(id) {
  return apiRequest(`/projects/${id}`, { method: "DELETE" });
}