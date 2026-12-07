import { useEffect, useState } from "react";

// Formulier voor toevoegen (blogpost = null) of wijzigen (blogpost = bestaande blogpost).
// Props: blogpost, onSave(gegevens), onCancel(), busy
export default function BlogpostForm({ blogpost, onSave, onCancel, busy }) {
  const [titel, setTitel] = useState("");
  const [inhoud, setInhoud] = useState("");
  const [publicatiedatum, setPublicatiedatum] = useState("");

  useEffect(() => {
    setTitel(blogpost?.titel ?? "");
    setInhoud(blogpost?.inhoud ?? "");
    setPublicatiedatum(blogpost?.publicatiedatum?.slice(0, 10) ?? "");
  }, [blogpost]);

  function submit(event) {
    event.preventDefault();
    onSave({ titel, inhoud, publicatiedatum });
  }

  return (
    <form onSubmit={submit}>
      <h2>{blogpost ? "Blogpost wijzigen" : "Blogpost toevoegen"}</h2>

      <div className="formulierveld">
        <label htmlFor="blog-titel">Titel</label>
        <input id="blog-titel" value={titel} onChange={(e) => setTitel(e.target.value)}
          required maxLength="150" disabled={busy} />
      </div>
      <div className="formulierveld">
        <label htmlFor="blog-inhoud">Inhoud</label>
        <textarea id="blog-inhoud" rows="6" value={inhoud} onChange={(e) => setInhoud(e.target.value)}
          required disabled={busy} />
      </div>
      <div className="formulierveld">
        <label htmlFor="blog-datum">Publicatiedatum</label>
        <input id="blog-datum" type="date" value={publicatiedatum}
          onChange={(e) => setPublicatiedatum(e.target.value)} required disabled={busy} />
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