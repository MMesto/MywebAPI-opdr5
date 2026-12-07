import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../auth/AuthContext.jsx";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [wachtwoord, setWachtwoord] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(email, wachtwoord);
      navigate("/projecten");
    } catch (err) {
      // Bij login betekent 401: e-mail of wachtwoord klopt niet.
      setError(err.status === 401 ? "E-mailadres of wachtwoord klopt niet." : err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Inloggen</h1>
      <form onSubmit={submit}>
        <div className="formulierveld">
          <label htmlFor="login-email">E-mailadres</label>
          <input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            required autoComplete="username" />
        </div>
        <div className="formulierveld">
          <label htmlFor="login-wachtwoord">Wachtwoord</label>
          <input id="login-wachtwoord" type="password" value={wachtwoord}
            onChange={(e) => setWachtwoord(e.target.value)} required autoComplete="current-password" />
        </div>
        {error && <p role="alert" className="foutmelding">{error}</p>}
        <button type="submit" className="button projecten" disabled={busy}>
          {busy ? "Bezig…" : "Inloggen"}
        </button>
      </form>
      <p>Nog geen account? <Link to="/registreren">Registreren</Link></p>
    </section>
  );
}