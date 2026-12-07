import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../auth/AuthContext.jsx";
import ProjectForm from "../components/ProjectForm.jsx";
import { createProject, deleteProject, getProjects, updateProject } from "../api/projects.js";

export default function ProjectsPage() {
  const { canEdit } = useAuth();
  const [projects, setProjects] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | success | empty | error
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(undefined); // undefined = dicht, null = nieuw, object = wijzigen
  const [busy, setBusy] = useState(false);

  async function loadProjects(signal) {
    const data = await getProjects(signal);
    if (signal?.aborted) return;
    setProjects(data);
    setStatus(data.length > 0 ? "success" : "empty");
  }

  // Na de eerste render de lijst ophalen. Bij het verlaten van de pagina het verzoek afbreken.
  useEffect(() => {
    const controller = new AbortController();
    loadProjects(controller.signal).catch((err) => {
      if (err.name !== "AbortError") {
        setError(err.message);
        setStatus("error");
      }
    });
    return () => controller.abort();
  }, []);

  // POST (nieuw) of PUT (wijzigen), daarna de lijst opnieuw ophalen.
  async function saveProject(gegevens) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (editing) {
        await updateProject(editing.id, gegevens);
      } else {
        await createProject(gegevens);
      }
      setEditing(undefined);
      await loadProjects();
      setMessage("Project opgeslagen.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // Eerst bevestigen, dan DELETE en de lijst opnieuw ophalen.
  async function removeProject(project) {
    if (!window.confirm(`Project '${project.titel}' verwijderen?`)) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await deleteProject(project.id);
      await loadProjects();
      setMessage("Project verwijderd.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Projecten</h1>

      {message && <p role="status">{message}</p>}
      {error && <p role="alert" className="foutmelding">{error}</p>}

      {canEdit && editing === undefined && (
        <button type="button" className="button projecten" onClick={() => setEditing(null)} disabled={busy}>
          Nieuw project
        </button>
      )}
      {canEdit && editing !== undefined && (
        <ProjectForm project={editing} onSave={saveProject} onCancel={() => setEditing(undefined)} busy={busy} />
      )}

      {status === "loading" && <p role="status">Projecten laden…</p>}
      {status === "empty" && <p>Er zijn nog geen projecten.</p>}
      {status === "error" && <p>De projecten konden niet worden opgehaald.</p>}

      {status === "success" && (
        <ul className="project-grid">
          {projects.map((project) => (
            <li key={project.id} className="project-card">
              <h2>
                <Link to={`/projecten/${project.id}`}>{project.titel}</Link>
              </h2>
              <p>{project.categorie}</p>
              {canEdit && (
                <p>
                  <button type="button" onClick={() => setEditing(project)} disabled={busy}>Wijzigen</button>{" "}
                  <button type="button" onClick={() => removeProject(project)} disabled={busy}>Verwijderen</button>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}