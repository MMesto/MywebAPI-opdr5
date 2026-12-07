import { useEffect, useState } from "react";

// Formulier voor toevoegen (project = null) of wijzigen (project = bestaand project).
// Props: project, onSave(gegevens), onCancel(), busy
export default function ProjectForm({ project, onSave, onCancel, busy }) {
  const [titel, setTitel] = useState("");
  const [beschrijving, setBeschrijving] = useState("");
  const [categorie, setCategorie] = useState("");
  const [gitHubUrl, setGitHubUrl] = useState("");
  const [datum, setDatum] = useState("");

  // Bij wijzigen de velden vullen, bij toevoegen leegmaken.
  useEffect(() => {
    setTitel(project?.titel ?? "");
    setBeschrijving(project?.beschrijving ?? "");
    setCategorie(project?.categorie ?? "");
    setGitHubUrl(project?.gitHubUrl ?? "");
    setDatum(project?.datum?.slice(0, 10) ?? ""); // "2026-11-01T00:00:00" -> "2026-11-01"
  }, [project]);

  function submit(event) {
    event.preventDefault(); // geen pagina herladen
    onSave({ titel, beschrijving, categorie, gitHubUrl, datum });
  }

  return (
    <form onSubmit={submit}>
      <h2>{project ? "Project wijzigen" : "Project toevoegen"}</h2>

      <div className="formulierveld">
        <label htmlFor="project-titel">Titel</label>
        <input id="project-titel" value={titel} onChange={(e) => setTitel(e.target.value)}
          required maxLength="100" disabled={busy} />
      </div>
      <div className="formulierveld">
        <label htmlFor="project-beschrijving">Beschrijving</label>
        <textarea id="project-beschrijving" rows="4" value={beschrijving}
          onChange={(e) => setBeschrijving(e.target.value)} required disabled={busy} />
      </div>
      <div className="formulierveld">
        <label htmlFor="project-categorie">Categorie</label>
        <input id="project-categorie" value={categorie} onChange={(e) => setCategorie(e.target.value)}
          required maxLength="50" disabled={busy} />
      </div>
      <div className="formulierveld">
        <label htmlFor="project-github">GitHub-url</label>
        <input id="project-github" type="url" value={gitHubUrl}
          onChange={(e) => setGitHubUrl(e.target.value)} required disabled={busy} />
      </div>
      <div className="formulierveld">
        <label htmlFor="project-datum">Datum</label>
        <input id="project-datum" type="date" value={datum} onChange={(e) => setDatum(e.target.value)}
          required disabled={busy} />
      </div>

      <button type="submit" className="button projecten" disabled={busy}>
        {busy ? "Bezig…" : "Opslaan"}
      </button>{" "}
      <button type="button" className="button blog" onClick={onCancel} disabled={busy}>
        Annuleren
      </button>
    </form>
  );
}