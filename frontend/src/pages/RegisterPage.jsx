import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { register } from "../api/auth.js";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [wachtwoord, setWachtwoord] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await register(email, wachtwoord); // de API geeft het account de rol Gast
      navigate("/inloggen");
    } catch (err) {
      setError(err.message); // bijv. wachtwoord te zwak of e-mail bestaat al
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Registreren</h1>
      <p>Een nieuw account krijgt de rol Gast: je kunt alles bekijken, maar niets wijzigen.</p>
      <form onSubmit={submit}>
        <div className="formulierveld">
          <label htmlFor="register-email">E-mailadres</label>
          <input id="register-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            required autoComplete="username" />
        </div>
        <div className="formulierveld">
          <label htmlFor="register-wachtwoord">
            Wachtwoord (min. 6 tekens, met hoofdletter, kleine letter, cijfer en speciaal teken)
          </label>
          <input id="register-wachtwoord" type="password" value={wachtwoord}
            onChange={(e) => setWachtwoord(e.target.value)} required minLength="6" autoComplete="new-password" />
        </div>
        {error && <p role="alert" className="foutmelding">{error}</p>}
        <button type="submit" className="button projecten" disabled={busy}>
          {busy ? "Bezig…" : "Account maken"}
        </button>
      </form>
      <p>Al een account? <Link to="/inloggen">Inloggen</Link></p>
    </section>
  );
}