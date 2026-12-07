import { apiRequest } from "./client.js";

// GET /api/blogposts
export function getBlogposts(signal) {
  return apiRequest("/blogposts", { signal });
}

// GET /api/blogposts/{id}
export function getBlogpost(id, signal) {
  return apiRequest(`/blogposts/${id}`, { signal });
}

// POST /api/blogposts (alleen Editor/Admin)
export function createBlogpost(blogpost) {
  return apiRequest("/blogposts", { method: "POST", body: blogpost });
}

// PUT /api/blogposts/{id} (alleen Editor/Admin)
export function updateBlogpost(id, blogpost) {
  return apiRequest(`/blogposts/${id}`, { method: "PUT", body: blogpost });
}

// DELETE /api/blogposts/{id} (alleen Editor/Admin)
export function deleteBlogpost(id) {
  return apiRequest(`/blogposts/${id}`, { method: "DELETE" });
}