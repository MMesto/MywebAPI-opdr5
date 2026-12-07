// Een fout van de API, met de HTTP-status erbij zodat een pagina erop kan reageren.
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

// Begrijpelijke uitleg per statuscode.
const meldingen = {
  400: "Controleer de invoer.",
  401: "Je bent niet ingelogd (401). Log in en probeer het opnieuw.",
  403: "Je bent ingelogd, maar je rol mag dit niet (403). Alleen een Editor of Admin mag dit.",
  404: "Niet gevonden (404)."
};

// Alle API-aanroepen gaan via deze functie: /api ervoor, cookie mee, JSON heen en terug.
export async function apiRequest(path, { body, ...options } = {}) {
  const request = { ...options, credentials: "include", headers: {} };
  if (body !== undefined) {
    request.headers["Content-Type"] = "application/json";
    request.body = JSON.stringify(body);
  }

  // Schrijven (POST, PUT, DELETE) eerst een vers CSRF-token ophalen en meesturen.
  const method = (options.method ?? "GET").toUpperCase();
  if (method !== "GET") {
    const csrf = await fetch("/api/security/csrf", {
      credentials: "include",
      cache: "no-store",
      signal: options.signal
    });
    if (!csrf.ok) {
      throw new ApiError("Beveiligingstoken ophalen is mislukt.", csrf.status);
    }
    request.headers["X-CSRF-TOKEN"] = (await csrf.json()).token;
  }

  const result = await fetch(`/api${path}`, request);

  if (!result.ok) {
    // De body kan leeg zijn (bijv. bij 401), dus dan een leeg object.
    const details = await result.json().catch(() => ({}));
    let message = meldingen[result.status] ?? `Er ging iets mis (HTTP ${result.status}).`;
    if (Array.isArray(details)) {
      // register geeft een lijst met teksten terug, bijv. ["Passwords must have at least one digit..."]
      message = details.join(" ");
    } else if (details.errors) {
      // validatie van [ApiController]: { errors: { Titel: ["..."] } }
      message = Object.values(details.errors).flat().join(" ");
    }
    throw new ApiError(message, result.status);
  }

  // 204 No Content heeft geen body.
  if (result.status === 204) {
    return null;
  }
  return result.json();
}
