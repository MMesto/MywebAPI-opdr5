import { Link, NavLink, Route, Routes } from "react-router";
import { AuthProvider, useAuth } from "./auth/AuthContext.jsx";
import WhoAmIPage from "./pages/WhoAmIPage.jsx";
import ProjectsPage from "./pages/ProjectsPage.jsx";
import ProjectPage from "./pages/ProjectPage.jsx";
import BlogPage from "./pages/BlogPage.jsx";
import BlogpostPage from "./pages/BlogpostPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";

// Vaste layout (header, nav, footer). Alleen het deel in <main> wisselt per URL.
function Layout() {
  const { user, authStatus, logout } = useAuth();

  return (
    <>
      <header className="site-header">
        <p className="site-title">MEST<span>O</span></p>
        <nav className="main-nav" aria-label="Hoofdnavigatie">
          <ul>
            {/* NavLink zet zelf aria-current="page" op de actieve link */}
            <li><NavLink to="/" end>Home</NavLink></li>
            <li><NavLink to="/projecten">Projecten</NavLink></li>
            <li><NavLink to="/blog">Blog</NavLink></li>
            {authStatus === "ready" && !user && (
              <>
                <li><NavLink to="/inloggen">Inloggen</NavLink></li>
                <li><NavLink to="/registreren">Registreren</NavLink></li>
              </>
            )}
            {authStatus === "ready" && user && (
              <>
                <li>{user.email} ({user.rollen.join(", ")})</li>
                <li><button type="button" className="button blog" onClick={logout}>Uitloggen</button></li>
              </>
            )}
          </ul>
        </nav>
      </header>

      <main>
        <Routes>
          <Route path="/" element={<WhoAmIPage />} />
          <Route path="/projecten" element={<ProjectsPage />} />
          <Route path="/projecten/:projectId" element={<ProjectPage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/:blogpostId" element={<BlogpostPage />} />
          <Route path="/inloggen" element={<LoginPage />} />
          <Route path="/registreren" element={<RegisterPage />} />
          <Route
            path="*"
            element={<p>Pagina niet gevonden. <Link to="/">Naar home</Link></p>}
          />
        </Routes>
      </main>

      <footer className="site-footer">
        <p>&copy; 2026 Mohamad Mesto. Gebouwd met React en ASP.NET Core. Versie 2</p>
      </footer>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Layout />
    </AuthProvider>
  );
}