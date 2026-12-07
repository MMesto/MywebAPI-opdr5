import { createContext, useContext, useEffect, useState } from "react";
import * as authApi from "../api/auth.js";

// Eén plek waar alle pagina's de ingelogde gebruiker kunnen lezen.
const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // { email, rollen } of null
  const [authStatus, setAuthStatus] = useState("loading");

  // Vraag de API wie er bij het cookie hoort. 401 = niet ingelogd (geen fout).
  async function refreshUser() {
    try {
      setUser(await authApi.getMe());
    } catch {
      setUser(null);
    } finally {
      setAuthStatus("ready");
    }
  }

  // Bij het laden van de site (ook na F5): aanmeldstatus ophalen.
  useEffect(() => {
    refreshUser();
  }, []);

  async function login(email, wachtwoord) {
    await authApi.login(email, wachtwoord);
    await refreshUser();
  }

  async function logout() {
    await authApi.logout();
    setUser(null);
  }

  // Alleen Editor en Admin zien beheerknoppen. De API controleert dit zelf ook!
  const canEdit = user?.rollen.some((rol) => rol === "Editor" || rol === "Admin") ?? false;

  return (
    <AuthContext.Provider value={{ user, authStatus, canEdit, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}