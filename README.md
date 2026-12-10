# Portfolio – live met Docker, GitHub Actions en Azure (WPFW opdracht 6)

Dit is mijn portfoliosite uit opdracht 5: een **React-frontend**, een **ASP.NET Core API** (controllers) en een **SQL Server-database**. In opdracht 6 draait alles in **containers**. Een **GitHub Actions-workflow** test en bouwt de app en zet een nieuwe versie op **Azure**.

- **Live website:** https://portfolio-web.gentledune-7d843bab.swedencentral.azurecontainerapps.io
- **Repository:** https://github.com/MMesto/MywebAPI-opdr5/tree/opd-6 (branch `opd-6`; `main` is opdracht 5)

Iedereen kan lezen. Een nieuw account krijgt de rol **Gast**. Alleen een **Editor** of **Admin** mag projecten en blogposts toevoegen, wijzigen en verwijderen. De API controleert dit zelf (401 als je niet bent ingelogd, 403 als je rol het niet mag).

## Waarmee is het gebouwd?

- **Frontend:** React 19, Vite en React Router (JavaScript), in productie geserveerd door **nginx**
- **Backend:** .NET 10, ASP.NET Core Web API met controllers, Entity Framework Core, Identity (cookie)
- **Database:** lokaal SQL Server in een container, online **Azure SQL Database**
- **Containers:** Docker en Docker Compose
- **CI/CD:** GitHub Actions
- **Azure:** Azure Container Registry (images) en Azure Container Apps (de twee containers)
- **Tests:** xUnit + EF Core InMemory

## Hoe zit het in elkaar?

```
MywebAPI-opdr5 (branch opd-6)
 ├─ compose.yaml                → lokaal: db + api + web samen starten
 ├─ .env.example                → voorbeeld voor .env (echte .env staat in .gitignore)
 ├─ .dockerignore               → bin, obj, node_modules, .env en tests gaan niet mee in de images
 ├─ .github/workflows/ci-cd.yml → verify → publish → deploy
 ├─ azure-setup.sh              → eenmalige Azure-inrichting (Cloud Shell)
 ├─ MywebAPI/
 │   ├─ Dockerfile              → image van de API (SDK bouwt, aspnet-runtime draait)
 │   ├─ Controllers/SecurityController.cs → GET /api/security/csrf
 │   └─ Program.cs              → Secure/HttpOnly-cookies en CSRF-controle
 ├─ MywebAPI.Tests/             → de bestaande xUnit-tests (worden niet gedeployed)
 └─ frontend/
     ├─ Dockerfile              → image van de React-app (node bouwt, nginx serveert)
     ├─ nginx/default.conf.template → /api doorsturen en React-routes opvangen
     └─ src/api/client.js       → stuurt bij schrijven het CSRF-token mee
```

## Hoe bereiken de onderdelen elkaar?

```
Lokaal (Docker Compose):
browser → http://localhost:8080 → web (nginx) ──/api──► api:8080 ──► db:1433 (volume portfolio-data)

Azure:
browser → https://<web>.azurecontainerapps.io → web (nginx) ──/api, HTTPS intern──► api ──► Azure SQL Database
GitHub Actions → images naar Azure Container Registry → Container Apps halen de images op
```

De browser praat alleen met de **web-container**. nginx stuurt alles onder `/api` door naar de API. Voor de browser is het dus één adres (geen CORS nodig) en de API is op Azure **niet publiek** (interne ingress).

## Wat heb je nodig?

- Docker Desktop (Linux-containers)
- .NET 10 SDK en de EF Core tools: `dotnet tool install -g dotnet-ef`
- Node.js 22.12 of nieuwer (alleen voor ontwikkelen zonder containers)
- Voor publiceren: een GitHub-repository en een Azure-abonnement (Azure for Students)

---

## 1. Lokaal starten met Docker Compose

### 1.1 Configuratie invullen

```powershell
Copy-Item .env.example .env
```

Vul in `.env` eigen waarden in:

| Naam | Wat |
| --- | --- |
| `MSSQL_SA_PASSWORD` | wachtwoord van de lokale SQL Server (min. 8 tekens, hoofdletter, kleine letter, cijfer en teken) |
| `EDITOR_EMAIL`, `EDITOR_WACHTWOORD` | lokale testgebruiker met rol Editor |
| `ADMIN_EMAIL`, `ADMIN_WACHTWOORD` | lokale testgebruiker met rol Admin |

Gebruik geen `;`, `"` of `$` in de wachtwoorden. `.env` staat in `.gitignore` en `.dockerignore` en komt dus nooit in Git of in een image.

### 1.2 Database starten

```powershell
docker compose up -d --wait db
docker compose ps
```

De database draait in de container `db` met het benoemde volume **`portfolio-data`**. Vanaf mijn laptop is hij alleen bereikbaar op `127.0.0.1,14330`.

### 1.3 Migraties toepassen (eenmalig)

Gebruik hetzelfde wachtwoord als in `.env`:

```powershell
dotnet ef database update --project .\MywebAPI --connection "Server=127.0.0.1,14330;Database=PortfolioDb;User ID=sa;Password=JOUW_WACHTWOORD;TrustServerCertificate=True"
```

Dit maakt de tabellen `Projects` en `Blogposts`, de Identity-tabellen en de rollen **Gast**, **Editor** en **Admin**.

### 1.4 Alles starten

```powershell
docker compose up -d --build
docker compose ps
```

Open **http://localhost:8080**. Je ziet drie services: `db`, `api` en `web`.

### 1.5 Testrollen

De API draait in Compose als `Development`. Dan maakt `GebruikerSeeder` de Editor en Admin uit `.env` aan. Een **Gast** maak je via de pagina **Registreren**.

### 1.6 Gegevensbehoud controleren

1. Log in als Editor en maak een project of blogpost aan.
2. Vervang de containers (het volume blijft):
   ```powershell
   docker compose up -d --force-recreate
   ```
3. Open hetzelfde item opnieuw: het staat er nog.

`docker compose down` verwijdert containers en netwerk, maar **niet** het volume. **`docker compose down -v` verwijdert ook het volume en dus alle lokale data.**

## 2. Ontwikkelen zonder containers (zoals opdracht 5)

Dit werkt nog steeds met SQL Server Express (`appsettings.json`) en user-secrets voor de testgebruikers:

```powershell
dotnet run --project .\MywebAPI      # terminal 1, API op http://localhost:5229
cd frontend; npm install; npm run dev # terminal 2, open http://localhost:5173
```

## 3. Tests en productiebuild

```powershell
dotnet test .\MywebAPI.Tests\MywebAPI.Tests.csproj -c Release
cd frontend; npm ci; npm run build
```

Dit zijn precies de twee controles die de workflow ook doet.

## 4. Beveiliging

- **HTTPS:** Azure Container Apps geeft de website een HTTPS-adres met certificaat. "Allow insecure connections" staat uit.
- **Cookies:** het login-cookie en het antiforgery-cookie zijn **HttpOnly** (JavaScript kan er niet bij), **SameSite=Lax** en buiten Development **Secure** (alleen via HTTPS).
- **CSRF:** elke POST, PUT en DELETE moet een geldig token in de header `X-CSRF-TOKEN` meesturen (`AutoValidateAntiforgeryTokenAttribute`). React haalt vóór elke schrijfactie een vers token op via `GET /api/security/csrf`. Zonder geldig token geeft de API **400**. Authenticatie en autorisatie gaan eerst, dus zonder login blijft het **401** en als Gast **403**.
- **Geheimen:** lokaal in `.env` (niet in Git). Op Azure staat de connectionstring als **secret** in de API Container App. In de repo staan geen wachtwoorden.
- **Forwarded headers:** op Azure staat `ASPNETCORE_FORWARDEDHEADERS_ENABLED=true`. Azure stopt HTTPS vóór de container. Hierdoor weet de API toch dat het verzoek HTTPS was (nodig voor de Secure-cookies en CSRF). Dit kan veilig omdat de API alleen intern bereikbaar is.

> Let op: omdat de API nu een CSRF-token eist, werken de POST/PUT/DELETE-verzoeken uit `MywebAPI.http` en Swagger niet meer zonder token. Test schrijven via de React-site.

## 5. De workflow (`.github/workflows/ci-cd.yml`)

Eén workflow met drie jobs. Hij start bij een push of pull request naar de branch `opd-6`.

1. **verify** – voert de bestaande xUnit-tests uit en de React-productiebuild.
2. **publish** – `needs: verify`: draait alleen als verify geslaagd is. Bouwt de twee images (API en web) en zet ze in Azure Container Registry met de **commit-SHA** als tag. Het testproject zit niet in een image.
3. **deploy** – `needs: publish`: zet de nieuwe images in de twee Container Apps. De API krijgt interne ingress, de web-app publieke HTTPS-ingress. De URL komt in de samenvatting van de run.

`publish` en `deploy` draaien alleen als de repositoryvariabele `ENABLE_AZURE_DEPLOYMENT` op `true` staat, vanaf `opd-6` en niet bij een pull request. Mislukt een test of de build, dan wordt er niets gepubliceerd.

GitHub logt bij Azure in met **OIDC** (een federated credential op een managed identity). Er staat geen Azure-wachtwoord in GitHub.

## 6. Azure eenmalig inrichten

Alle Azure-stappen staan in **`azure-setup.sh`**. Ik voer dat script uit in **Azure Cloud Shell (Bash)**:

1. Azure Portal → Cloud Shell (`>_`) → Bash → *Manage files* → **Upload** → `azure-setup.sh`.
2. Uitvoeren:
   ```bash
   sed -i 's/\r$//' azure-setup.sh && bash azure-setup.sh
   ```
   Het script vraagt een SQL-wachtwoord (komt niet in de geschiedenis). Geeft `az group create` een fout over de regio, dan kies je een toegestane regio: `LOC=westeurope bash azure-setup.sh`. Het script mag opnieuw draaien: wat al bestaat, slaat het over.

Wat het script doet:

| Stap | Wat |
| --- | --- |
| 1 | Resource group `rg-wpfw-portfolio`, Azure Container Registry (Basic, admin-account uit) en een Container Apps-omgeving |
| 2 | Container App `portfolio-api` met **interne** ingress (altijd 1 replica) en `portfolio-web` met **publieke HTTPS**-ingress (0–1 replica), eerst met een quickstart-image |
| 3 | Beide apps krijgen een managed identity met de rol **AcrPull** op de registry |
| 4 | Azure SQL Database `PortfolioDb` met het **gratis aanbod**; de firewall laat alleen de uitgaande IP-adressen van de API toe |
| 5 | De connectionstring als **secret** in de API-app, plus `ASPNETCORE_ENVIRONMENT=Production` en `ASPNETCORE_FORWARDEDHEADERS_ENABLED=true` |
| 6 | Een managed identity voor GitHub met een **federated credential** (`repo:MMesto/MywebAPI-opdr5:environment:azure`), Contributor op de resource group en AcrPush op de registry |

Aan het eind print het script de website-URL, de SQL-servernaam en de 8 variabelen voor GitHub.

**In GitHub:**

1. **Settings → Environments → New environment** `azure`. Zet bij *Deployment branches* alleen `opd-6`.
2. Voeg in dat environment de 8 **variables** toe die het script print (`AZURE_CLIENT_ID` t/m `WEB_APP`). Dit zijn geen geheimen, maar namen en IDs.
3. **Settings → Secrets and variables → Actions → Variables**: maak de repositoryvariabele `ENABLE_AZURE_DEPLOYMENT` met waarde `true` (pas als de database klaar is, zie stap 7).

> Faalt `azure/login` met *No matching federated identity record*? Dan staat in de foutmelding het subject dat GitHub stuurt. Zet dat subject in de federated credential.
> Kan de API de database niet bereiken (*Client with IP address ... is not allowed*)? Voeg dat IP toe als firewallregel bij de SQL-server.

## 7. Database op Azure: migraties en testrollen

**Migraties (eenmalig, vanaf mijn laptop):**

1. Azure Portal → SQL-server → **Networking** → *Add your client IPv4 address* → **Save**.
2. Vanuit de projectroot:
   ```powershell
   dotnet ef database update --project .\MywebAPI --connection "Server=tcp:SQL_SERVER_UIT_HET_SCRIPT.database.windows.net,1433;Initial Catalog=PortfolioDb;User ID=portfolioadmin;Password=JOUW_WACHTWOORD;Encrypt=True;Connection Timeout=60;"
   ```
3. Haal daarna de firewallregel van je eigen IP weer weg.

De migraties maken dezelfde tabellen en rollen als lokaal. De Azure-database begint leeg (geen lokale data). De workflow voert geen migraties uit. Komt er later een nieuwe migratie, dan doe ik deze stap opnieuw vóór de push.

**Testrollen op Azure:**

1. Registreer via de live website een account. Dat wordt **Gast**.
2. Azure Portal → database `PortfolioDb` → **Query editor** → log in met de SQL-admin en voer uit (eigen e-mailadres invullen):
   ```sql
   INSERT INTO AspNetUserRoles (UserId, RoleId)
   SELECT Id, 'rol-editor' FROM AspNetUsers WHERE NormalizedEmail = UPPER('jouw-editor@mail.nl');
   ```
   Voor een Admin gebruik je `'rol-admin'`.
3. Log op de website opnieuw in (de rollen zitten in het cookie).

De wachtwoorden blijven gehasht door Identity. Via de website kan niemand zichzelf Editor of Admin maken.

## 8. Opnieuw publiceren

1. Pas iets aan (bijvoorbeeld de footertekst in `frontend/src/App.jsx`).
2. `git commit` en `git push` naar `opd-6`.
3. In **Actions** draait **Portfolio CI en CD**: verify → publish → deploy.
4. Open de URL uit de samenvatting en controleer de wijziging en een eerder aangemaakt item.

De database blijft staan bij een nieuwe versie, alleen de containers worden vervangen. Na een publicatie moet je opnieuw inloggen (nieuwe container = nieuwe sleutels voor de cookies), dat is toegestaan.

## 9. Kosten en opruimen

- Azure SQL Database gebruikt het **gratis aanbod** en pauzeert als de maandlimiet op is. Na 15 minuten niets doen pauzeert hij ook; het eerste verzoek daarna kan even duren.
- De API houdt 1 replica aan (zodat je niet steeds wordt uitgelogd), de web-app mag naar 0.
- De registry (Basic) kost een klein bedrag per dag. Controleer je verbruik in **Cost Management**.
- Na het feedbackgesprek alles weggooien: `az group delete -n rg-wpfw-portfolio`.
