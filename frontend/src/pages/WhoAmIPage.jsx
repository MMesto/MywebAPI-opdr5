import { Link } from "react-router";

// Who Am I: vaste tekst uit de oude index.html (opdracht 1).
export default function WhoAmIPage() {
  return (
    <>
      <section className="intro">
        <img
          className="intro-portret"
          src="/img/portret-foto.jpg"
          alt="Portretfoto van Mohamad Mesto"
          width="400"
          height="400"
        />
        <h1>Welkom bij mijn portfolio</h1>
        <p>
          Student Software Engineering aan De Haagse Hogeschool. Op deze site verzamel ik mijn
          projecten en schrijf ik over wat ik onderweg leer.
        </p>
        <p className="buttons">
          <Link className="button projecten" to="/projecten">Bekijk mijn projecten</Link>{" "}
          <Link className="button blog" to="/blog">Lees mijn blog</Link>
        </p>
      </section>

      <section>
        <h2>Over mij</h2>
        <p>
          Ik ben Mohamad Mesto, een student Software Engineering aan De Haagse Hogeschool. Op deze
          site verzamel ik mijn projecten en schrijf ik over wat ik onderweg leer.
        </p>
      </section>
    </>
  );
}