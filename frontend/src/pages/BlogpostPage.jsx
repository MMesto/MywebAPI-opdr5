import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { getBlogpost } from "../api/blogposts.js";

export default function BlogpostPage() {
  const { blogpostId } = useParams();
  const [blogpost, setBlogpost] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | success | notfound | error

  // Bij elk nieuw id opnieuw ophalen en het vorige verzoek afbreken.
  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    getBlogpost(blogpostId, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setBlogpost(data);
        setStatus("success");
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setStatus(err.status === 404 ? "notfound" : "error");
        }
      });
    return () => controller.abort();
  }, [blogpostId]);

  if (status === "loading") return <p role="status">Blogpost laden…</p>;
  if (status === "notfound") return <p>Blogpost niet gevonden. <Link to="/blog">Terug naar de blog</Link></p>;
  if (status === "error") return <p role="alert">De blogpost kon niet worden opgehaald.</p>;

  return (
    <article>
      <h1>{blogpost.titel}</h1>
      <p>Gepubliceerd op {new Date(blogpost.publicatiedatum).toLocaleDateString("nl-NL")}</p>
      <p>{blogpost.inhoud}</p>
      <p><Link to="/blog">← Terug naar de blog</Link></p>
    </article>
  );
}