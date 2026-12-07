# Portfolio – React-frontend + API (WPFW opdracht 5)

Dit is mijn portfoliosite als **Single-Page Application**. In opdracht 1 en 2 waren het losse HTML-pagina's. Nu is het één React-app die de projecten en blogposts ophaalt uit mijn eigen **ASP.NET Core API** (opdracht 3 en 4) met **SQL Server**. Iedereen kan lezen. Een **Editor** of **Admin** kan na het inloggen projecten en blogposts toevoegen, wijzigen en verwijderen.

## Waarmee is het gebouwd?

- **Frontend:** React 19, Vite en React Router (JavaScript)
- **Backend:** .NET 10, ASP.NET Core Web API met controllers, Entity Framework Core
- **Database:** SQL Server Express
- **Inloggen:** ASP.NET Core Identity met een cookie, rollen Gast / Editor / Admin
- **Tests:** xUnit + EF Core InMemory

## Hoe zit het in elkaar?

```
MywebAPI-opdr5
 ├─ MywebAPI.slnx            → de solution (API + tests)
 ├─ MywebAPI/                → de API
 ├─ MywebAPI.Tests/          → de xUnit-tests
 └─ frontend/                → de React-app (Vite)
     ├─ vite.config.js       → proxy: /api → http://localhost:5229
     └─ src/
         ├─ api/             → alle fetch-aanroepen (client.js, projects.js, blogposts.js, auth.js)
         ├─ auth/            → AuthContext: wie is ingelogd en met welke rol
         ├─ components/      → ProjectForm, BlogpostForm
         └─ pages/           → Who Am I, projecten, blog, inloggen, registreren
```

## Wat heb je nodig?

- .NET 10 SDK
- SQL Server Express (`localhost\SQLEXPRESS`), inloggen met Windows-account
- EF Core tools: `dotnet tool install -g dotnet-ef`
- Node.js **22.12 of nieuwer** (met npm)

## 1. Database maken

De connectionstring staat in `MywebAPI/appsettings.json` (zonder wachtwoord, want Windows-login).

```powershell
dotnet ef database update --project .\MywebAPI
```

Dit maakt de tabellen `Projects` en `Blogposts`, de Identity-tabellen en de rollen **Gast**, **Editor** en **Admin**.

## 2. Testgebruikers Editor en Admin (alleen lokaal)

Wachtwoorden staan niet in de repo, maar in **user-secrets** op mijn eigen computer. Bij het starten in Development maakt `GebruikerSeeder` de Editor en Admin aan.

```powershell
dotnet user-secrets set "SeedUsers:Editor:Email" "editor@portfolio.local" --project .\MywebAPI
dotnet user-secrets set "SeedUsers:Editor:Wachtwoord" "<eigen wachtwoord>" --project .\MywebAPI
dotnet user-secrets set "SeedUsers:Admin:Email" "admin@portfolio.local" --project .\MywebAPI
dotnet user-secrets set "SeedUsers:Admin:Wachtwoord" "<eigen wachtwoord>" --project .\MywebAPI
```

Wachtwoordregels: minimaal 6 tekens, met een hoofdletter, een kleine letter, een cijfer en een speciaal teken.
Een **Gast** maak je gewoon via de pagina **Registreren** in de React-app.

> Na een rolwijziging moet je opnieuw inloggen, want de rollen zitten in het cookie.

## 3. Starten (twee terminals)

**Terminal 1 – API** (in de hoofdmap):
```powershell
dotnet run --project .\MywebAPI
```
De API draait op http://localhost:5229 (Swagger: http://localhost:5229/swagger).

**Terminal 2 – React:**
```powershell
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173**.

## 4. Hoe werken React, API en database samen?

1. De browser praat alleen met Vite op **localhost:5173**.
2. React roept `/api/...` aan via de functies in `frontend/src/api/`. Alle aanroepen gaan door `client.js`, dat `credentials: "include"` meestuurt, zodat het cookie meegaat.
3. De **Vite-proxy** (`vite.config.js`) stuurt alles wat met `/api` begint door naar de API op **localhost:5229**. Voor de browser is dat één origin, dus CORS is lokaal niet nodig.
4. In de API leest `UseAuthentication()` het Identity-cookie en weet zo wie de gebruiker is. `UseAuthorization()` controleert met de policy `KanSchrijven` of die gebruiker Editor of Admin is.
5. De controller roept de service aan. Die leest of schrijft via Entity Framework Core in SQL Server.

**Inloggen:** `POST /api/auth/login` zet een **HttpOnly-cookie**. JavaScript kan dat cookie niet lezen. Daarom vraagt React bij het laden (ook na F5) `GET /api/auth/me` op: wie ben ik en welke rollen heb ik? Een 401 betekent "niet ingelogd".

**Beveiliging:** React verbergt de beheerknoppen voor bezoekers en Gasten, maar dat is alleen gemak. De **API controleert zelf** elke schrijfactie: niet ingelogd geeft **401**, ingelogd zonder Editor/Admin geeft **403**. React legt die codes in gewone taal uit.
Er staan geen wachtwoorden of sleutels in de frontendcode en er wordt niets in localStorage of sessionStorage bewaard.

## 5. Cookie en CSRF: wat moet er gebeuren vóór een deployment?

Hoe het nu (lokaal) is:
- Het cookie is **HttpOnly**, dus JavaScript kan het niet lezen.
- `SameSite` staat op de standaardwaarde (**Lax**) en `SecurePolicy` op de standaard (**SameAsRequest**). Lokaal draait alles via http, dus het cookie is niet als *Secure* gemarkeerd.
- De Vite-proxy bestaat alleen tijdens `npm run dev`.

Wat er vóór een echte deployment moet veranderen:
- **Alles via HTTPS**, en in `ConfigureApplicationCookie` het cookie altijd *Secure* maken: `options.Cookie.SecurePolicy = CookieSecurePolicy.Always`.
- Frontend en API het liefst op **hetzelfde domein** zetten, bijvoorbeeld de `dist/`-map van `npm run build` laten serveren door de API of een reverse proxy. Dan kan `SameSite=Strict` of `Lax` blijven en is CORS niet nodig.
- Staan frontend en API op **verschillende domeinen**? Dan heb je CORS nodig met **alleen het eigen frontend-domein** en `AllowCredentials()`, nooit `AllowAnyOrigin`. Het cookie moet dan `SameSite=None` + `Secure` zijn. Daardoor wordt **CSRF** een echt risico, dus dan is een **antiforgery-token** nodig (ASP.NET Core `IAntiforgery`, token in een header bij elke POST/PUT/DELETE), of een controle op de `Origin`-header.
- Testgebruikers via user-secrets zijn alleen voor lokaal. In productie komen geheimen uit de configuratie van de hosting (bijvoorbeeld environment variables).

## 6. Tests en build

```powershell
dotnet test
cd frontend
npm run build
```

Uitvoer `dotnet test`:
```
Passed!  - Failed:     0, Passed:    51, Skipped:     0, Total:    51, Duration: 3 s - MywebAPI.Tests.dll (net10.0)
```

Uitvoer `npm run build`:
```
vite v8.3.8 building client environment for production...
✓ 107 modules transformed.
dist/index.html                   0.47 kB │ gzip:  0.31 kB
dist/assets/index-BA52UR6Q.css    3.91 kB │ gzip:  1.21 kB
dist/assets/index-BnGLneJD.js   273.52 kB │ gzip: 85.18 kB
✓ built in 519ms
```

## Endpoints

| Methode | Route | Wie | Gelukt | Fout |
|---|---|---|---|---|
| POST | /api/auth/register | iedereen | 201 | 400 |
| POST | /api/auth/login | iedereen | 200 + cookie | 401 |
| GET | /api/auth/me | ingelogd (elke rol) | 200 | 401 |
| POST | /api/auth/logout | iedereen | 204 | – |
| GET | /api/projects | iedereen | 200 | – |
| GET | /api/projects/{id} | iedereen | 200 | 404 |
| POST | /api/projects | Editor, Admin | 201 | 400, 401, 403 |
| PUT | /api/projects/{id} | Editor, Admin | 204 | 400, 401, 403, 404 |
| DELETE | /api/projects/{id} | Editor, Admin | 204 | 401, 403, 404 |
| GET | /api/blogposts | iedereen | 200 | – |
| GET | /api/blogposts/{id} | iedereen | 200 | 404 |
| POST | /api/blogposts | Editor, Admin | 201 | 400, 401, 403 |
| PUT | /api/blogposts/{id} | Editor, Admin | 204 | 400, 401, 403, 404 |
| DELETE | /api/blogposts/{id} | Editor, Admin | 204 | 401, 403, 404 |

## React-routes

| URL | Pagina |
|---|---|
| `/` | Who Am I |
| `/projecten` en `/projecten/:projectId` | projectenlijst en detail (+ beheer voor Editor/Admin) |
| `/blog` en `/blog/:blogpostId` | bloglijst en detail (+ beheer voor Editor/Admin) |
| `/inloggen`, `/registreren` | aanmelden |
| alles anders | "Pagina niet gevonden" |