import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../auth/AuthContext.jsx";
import BlogpostForm from "../components/BlogpostForm.jsx";
import { createBlogpost, deleteBlogpost, getBlogposts, updateBlogpost } from "../api/blogposts.js";

export default function BlogPage() {
  const { canEdit } = useAuth();
  const [blogposts, setBlogposts] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | success | empty | error
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(undefined); // undefined = dicht, null = nieuw, object = wijzigen
  const [busy, setBusy] = useState(false);

  async function loadBlogposts(signal) {
    const data = await getBlogposts(signal);
    if (signal?.aborted) return;
    setBlogposts(data);
    setStatus(data.length > 0 ? "success" : "empty");
  }
// project ophalen 
  useEffect(() => {
    const controller = new AbortController();
    loadBlogposts(controller.signal).catch((err) => {
      if (err.name !== "AbortError") {
        setError(err.message);
        setStatus("error");
      }
    });
    return () => controller.abort();
  }, []);

  async function saveBlogpost(gegevens) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (editing) {
        await updateBlogpost(editing.id, gegevens);
      } else {
        await createBlogpost(gegevens);
      }
      setEditing(undefined);
      await loadBlogposts();
      setMessage("Blogpost opgeslagen.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function removeBlogpost(blogpost) {
    if (!window.confirm(`Blogpost '${blogpost.titel}' verwijderen?`)) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await deleteBlogpost(blogpost.id);
      await loadBlogposts();
      setMessage("Blogpost verwijderd.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Blog</h1>

      {message && <p role="status">{message}</p>}
      {error && <p role="alert" className="foutmelding">{error}</p>}

      {canEdit && editing === undefined && (
        <button type="button" className="button projecten" onClick={() => setEditing(null)} disabled={busy}>
          Nieuwe blogpost
        </button>
      )}
      {canEdit && editing !== undefined && (
        <BlogpostForm blogpost={editing} onSave={saveBlogpost} onCancel={() => setEditing(undefined)} busy={busy} />
      )}

      {status === "loading" && <p role="status">Blogposts laden…</p>}
      {status === "empty" && <p>Er zijn nog geen blogposts.</p>}
      {status === "error" && <p>De blogposts konden niet worden opgehaald.</p>}

      {status === "success" && (
        <ul className="blog-list">
          {blogposts.map((blogpost) => (
            <li key={blogpost.id}>
              <article>
                <h2>
                  <Link to={`/blog/${blogpost.id}`}>{blogpost.titel}</Link>
                </h2>
                <p>{new Date(blogpost.publicatiedatum).toLocaleDateString("nl-NL")}</p>
                {canEdit && (
                  <p>
                    <button type="button" onClick={() => setEditing(blogpost)} disabled={busy}>Wijzigen</button>{" "}
                    <button type="button" onClick={() => removeBlogpost(blogpost)} disabled={busy}>Verwijderen</button>
                  </p>
                )}
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}