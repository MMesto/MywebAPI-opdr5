import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { getProject } from "../api/projects.js";

export default function ProjectPage() {
  const { projectId } = useParams(); // het id uit de URL /projecten/:projectId
  const [project, setProject] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | success | notfound | error

  // Bij elk nieuw id opnieuw ophalen. Het vorige verzoek wordt afgebroken,
  // zodat een oud antwoord nooit het gekozen project overschrijft.
  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    getProject(projectId, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setProject(data);
        setStatus("success");
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setStatus(err.status === 404 ? "notfound" : "error");
        }
      });
    return () => controller.abort();
  }, [projectId]);

  if (status === "loading") return <p role="status">Project laden…</p>;
  if (status === "notfound") return <p>Project niet gevonden. <Link to="/projecten">Terug naar projecten</Link></p>;
  if (status === "error") return <p role="alert">Het project kon niet worden opgehaald.</p>;

  return (
    <article className="project-card">
      <h1>{project.titel}</h1>
      <p>Categorie: {project.categorie}</p>
      <p>Datum: {new Date(project.datum).toLocaleDateString("nl-NL")}</p>
      <p>{project.beschrijving}</p>
      <p><a href={project.gitHubUrl}>Bekijk op GitHub</a></p>
      <p><Link to="/projecten">← Terug naar projecten</Link></p>
    </article>
  );
}   