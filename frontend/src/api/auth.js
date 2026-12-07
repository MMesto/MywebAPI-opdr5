import { apiRequest } from "./client.js";

// POST /api/auth/register: nieuw account, de API geeft het de rol Gast
export function register(email, wachtwoord) {
  return apiRequest("/auth/register", { method: "POST", body: { email, wachtwoord } });
}

// POST /api/auth/login: de API zet het Identity-cookie
export function login(email, wachtwoord) {
  return apiRequest("/auth/login", { method: "POST", body: { email, wachtwoord } });
}

// GET /api/auth/me: wie hoort bij het cookie? (401 = niet ingelogd)
export function getMe() {
  return apiRequest("/auth/me");
}

// POST /api/auth/logout: de API verwijdert het cookie
export function logout() {
  return apiRequest("/auth/logout", { method: "POST" });
}