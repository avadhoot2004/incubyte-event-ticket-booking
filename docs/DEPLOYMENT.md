# Deployment & CI/CD Documentation

This document describes the production deployment architecture, Continuous Integration (CI) pipeline, Continuous Deployment (CD) flow, required environment variable names, and basic troubleshooting guidance for the **Incubyte Event Ticket Booking System**.

> **Security Note:** Never commit or paste secret values, passwords, JWT secrets, or MongoDB connection strings into this repository. Only environment variable **names** are documented below.

---

## 1. Production URLs

| Service | Platform | URL |
| :--- | :--- | :--- |
| **Frontend (SPA)** | Vercel | https://incubyte-event-ticket-booking-q9tk.vercel.app |
| **Backend (REST API)** | Render | https://incubyte-event-booking-api-u9nb.onrender.com |
| **Health Endpoint** | Render | https://incubyte-event-booking-api-u9nb.onrender.com/api/health |

Expected health response (`200 OK`):

```json
{
  "success": true,
  "message": "Service is healthy",
  "data": {
    "status": "ok",
    "timezone": "Asia/Kolkata"
  }
}
```

---

## 2. Deployment Architecture

The application is deployed as a **MERN Modular Monolith** split across three managed cloud services:

- **Vercel** serves the built React 18 / Vite single-page application (`frontend/`).
- **Render** runs the Node.js / Express REST API (`backend/`).
- **MongoDB Atlas** (`Incubyte-Events` project, `Cluster0`, database `incubyte_events`) hosts the managed replica-set database used for multi-document ACID transactions (`bookTickets`, `cancelBooking`).
- **GitHub Actions** handles **Continuous Integration (CI)** only. It does **not** deploy the application.
- **Vercel and Render Git integrations** handle **Continuous Deployment (CD)** independently.

```mermaid
flowchart LR
    Dev["Developer"] -->|git push| GH["GitHub Repository (deployment/vercel)"]

    subgraph CI["GitHub Actions (CI Only)"]
        BT["Backend Tests (Vitest + MongoMemoryReplSet)"]
        FT["Frontend Tests (Vitest + RTL)"]
        FB["Frontend Build (Vite)"]
        E2E["Playwright E2E (MongoDB 7 rs0 + Chromium)"]
    end

    GH -->|push / PR triggers| CI

    GH -->|Git integration| Vercel["Vercel (Frontend CD)"]
    GH -->|Git integration| Render["Render (Backend CD)"]

    User["Browser / User"] --> Vercel
    Vercel -->|"HTTPS /api (CORS)"| Render
    Render -->|"mongoose.connect(MONGODB_URI)"| Atlas["MongoDB Atlas (Cluster0 / incubyte_events)"]
```

---

## 3. Production Branch Configuration

- **Production branch:** `deployment/vercel`
- **Pushes to `deployment/vercel`:** Trigger **GitHub Actions CI** as well as **Vercel** and **Render** automatic production deployments via their Git integrations.
- **Pull requests targeting `main`:** Trigger **GitHub Actions CI checks only** (PRs to `main` are not production deployments).
- **Repository note:** No `vercel.json` or `render.yaml` files are committed in this repository; hosting configuration is managed in the Vercel and Render dashboards.
- GitHub Actions CI runs on:
  - `push` to `main` and `deployment/vercel`
  - `pull_request` targeting `main`

---

## 4. Service Deployment Configuration

### Frontend — Vercel (`frontend/`)
- **Source directory:** `frontend` *(configured in Vercel dashboard — verify if needed)*
- **Build command:** `npm run build` (`vite build`)
- **Output directory:** `dist`
- **API communication:** [frontend/src/api/apiClient.js](../frontend/src/api/apiClient.js) reads `import.meta.env.VITE_API_BASE_URL` at **build time**, falling back to `/api` if unset. Any change to `VITE_API_BASE_URL` in Vercel requires a frontend rebuild/redeploy.
- **Continuous Deployment:** Automatically triggered by Vercel's Git integration.

### Backend — Render (`backend/`)
- **Source directory:** `backend` *(configured in Render dashboard — verify if needed)*
- **Start command:** `npm start` (`node src/server.js`)
- **Startup validation:** [backend/src/server.js](../backend/src/server.js) calls `assertJwtSecret()` (requires `JWT_SECRET` ≥ 32 characters when `NODE_ENV !== 'test'`) before connecting to `MONGODB_URI` and listening on `PORT`.
- **Health check endpoint:** `GET /api/health`
- **CORS:** [backend/src/app.js](../backend/src/app.js) configures `cors({ origin: env.corsOrigin })`. `CORS_ORIGIN` must match the deployed Vercel origin (`https://incubyte-event-ticket-booking-q9tk.vercel.app`) without a trailing slash.
- **Continuous Deployment:** Automatically triggered by Render's Git integration.
- **Runtime note:** GitHub Actions CI runs on **Node.js 22**. Render runtime standardization to Node.js 22 (e.g., via `engines` or `.nvmrc`) is tracked separately and has not been applied in the repository yet.

### Database — MongoDB Atlas
- **Project:** `Incubyte-Events`
- **Cluster:** `Cluster0` (MongoDB `8.0.40`, Free tier replica set)
- **Database name:** `incubyte_events`
- **Collections & indexes:**
  - `users` (2 indexes)
  - `events` (4 indexes)
  - `bookings` (3 indexes)
- **Replica-set requirement:** Booking creation and cancellation use Mongoose multi-document transactions (`mongoose.startSession()` + `session.withTransaction(...)`). MongoDB Atlas provides replica-set support out of the box.
- **Important URI caveat:** [backend/src/config/db.js](../backend/src/config/db.js) uses whatever database name is specified in `MONGODB_URI`. If the path segment before `?` is omitted, Mongoose silently defaults to the `test` database. Always ensure `/incubyte_events` is explicitly present in `MONGODB_URI`.
- **Admin seeding:** The initial admin account is created using [backend/src/seeds/adminSeed.js](../backend/src/seeds/adminSeed.js) (`npm run seed:admin`). The script is idempotent by email: it skips creation if the admin already exists and throws if the email belongs to a non-admin user.

---

## 5. Environment Variables (Names Only)

### Backend (Render)

| Variable | Purpose | Notes |
| :--- | :--- | :--- |
| `PORT` | HTTP server port | Managed/provided by Render (defaults to `5000` locally) |
| `NODE_ENV` | Runtime environment | Set to `production` on Render |
| `MONGODB_URI` | MongoDB Atlas connection string | Must include `/incubyte_events` before `?` |
| `JWT_SECRET` | JWT signing/verification secret | Required; must be ≥ 32 chars when `NODE_ENV !== 'test'` |
| `JWT_EXPIRES_IN` | JWT expiration duration | Defaults to `1d` if unset |
| `CORS_ORIGIN` | Allowed frontend origin | Must match the exact Vercel production URL |
| `ADMIN_NAME` | Initial admin display name | Used only by `adminSeed.js` (not required at server runtime) |
| `ADMIN_EMAIL` | Initial admin email | Used only by `adminSeed.js` (not required at server runtime) |
| `ADMIN_PASSWORD` | Initial admin password (≥ 8 chars) | Used only by `adminSeed.js` (not required at server runtime) |

### Frontend (Vercel)

| Variable | Purpose | Notes |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Backend API base URL | Read at build time; defaults to `/api` if unset. Example format: `https://<render-service>.onrender.com/api` |

---

## 6. GitHub Actions CI Pipeline

Workflow file: [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)

**Important:** GitHub Actions performs **CI verification only**. It does **not** run deployment steps, touch MongoDB Atlas, or access production secrets.

- **Runner:** `ubuntu-latest`
- **Node.js:** `22` (`actions/setup-node@v4`)
- **Install command:** `npm ci` with separate npm caches for `backend/package-lock.json` and `frontend/package-lock.json`
- **Concurrency:** Outdated workflow runs for the same branch or PR are automatically cancelled (`cancel-in-progress: true`).
- **Permissions:** `contents: read`

### CI Jobs (All 4 Run Independently in Parallel)

| Job ID | Display Name | Timeout | Working Directory | Command(s) | Database / Browser |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `backend-test` | **Backend Tests** | 15 min | `backend` | `npm ci` → `npm test` | `MongoMemoryReplSet` (in-memory, no external DB) |
| `frontend-test` | **Frontend Tests** | 10 min | `frontend` | `npm ci` → `npm test` | `jsdom` (no DB) |
| `frontend-build` | **Frontend Build** | 10 min | `frontend` | `npm ci` → `npm run build` | None |
| `e2e` | **Playwright E2E** | 20 min | `backend` & `frontend` | `npm ci` (both) → Docker MongoDB 7 `rs0` → `npx playwright install --with-deps chromium` → `npm run test:e2e` | Docker `mongo:7` replica set `rs0` on `127.0.0.1:27017` + Chromium |

### Playwright E2E Safeguards in CI
- Uses the repository's hardcoded E2E database URI (`mongodb://127.0.0.1:27017/incubyte_events_e2e?replicaSet=rs0`) and ports (`5001` backend, `5174` frontend) from [frontend/e2e/e2eConfig.js](../frontend/e2e/e2eConfig.js).
- Playwright's `globalSetup` validates that the target database name equals `incubyte_events_e2e` before dropping and seeding the E2E admin.
- On failure, `frontend/playwright-report/` and `frontend/test-results/` are uploaded as the `playwright-e2e-artifacts` artifact (7-day retention).

---

## 7. Deployment Workflow (Git Push → Production)

1. Push changes to `deployment/vercel` (or open a PR targeting `main` to run CI checks only).
2. **GitHub Actions (CI)** automatically triggers all 4 independent jobs (`backend-test`, `frontend-test`, `frontend-build`, `e2e`) on pushes to `main` / `deployment/vercel` and on PRs targeting `main`.
3. On pushes to `deployment/vercel`, **Vercel (CD)** detects the push via its Git integration, runs the frontend production build, and publishes the updated SPA.
4. On pushes to `deployment/vercel`, **Render (CD)** detects the push via its Git integration, installs backend dependencies, starts `node src/server.js`, and serves the API.
5. Verify the deployment:
   - Check `GET https://incubyte-event-booking-api-u9nb.onrender.com/api/health`.
   - Open `https://incubyte-event-ticket-booking-q9tk.vercel.app` and confirm events load without CORS or network errors.
   - Review GitHub Actions status, Vercel deployment logs, and Render service logs.

---

## 8. Basic Troubleshooting Guidance

| Symptom | Likely Cause | What to Check |
| :--- | :--- | :--- |
| Frontend requests fail with CORS error | `CORS_ORIGIN` mismatch | Confirm `CORS_ORIGIN` in Render matches `https://incubyte-event-ticket-booking-q9tk.vercel.app` with no trailing slash. |
| Frontend calls `/api/...` on Vercel domain instead of Render | `VITE_API_BASE_URL` missing at build time | Set `VITE_API_BASE_URL` in Vercel (including `/api`) and trigger a **redeploy** so Vite bakes it into the bundle. |
| Backend fails to start on Render | Missing/short `JWT_SECRET` or invalid `MONGODB_URI` | Check Render logs; verify `JWT_SECRET` ≥ 32 chars when `NODE_ENV !== 'test'`. |
| Data appears in `test` DB instead of `incubyte_events` | `MONGODB_URI` omits database name | Confirm `/incubyte_events` appears right after `.mongodb.net` and before `?` in `MONGODB_URI`. |
| Booking/cancellation fails with transaction error | MongoDB not running as a replica set | Confirm Atlas cluster (replica set by default) or local `rs0` replica set is active. |
| `MongoServerError: bad auth` from local script | Stale/wrong Atlas user password or unencoded special chars | Use the exact working URI from Render Environment and URL-encode special characters in the password. |
| `MongooseServerSelectionError` from local machine | Local IP not in Atlas Network Access | Add a **temporary** single-IP entry in Atlas → Security → Network Access (avoid `0.0.0.0/0`). |
| First API request is slow after inactivity | Render Free tier cold start | Wait for the Render instance to wake up and retry `/api/health`. |
| Playwright E2E fails in GitHub Actions | Test regression, server startup timeout, or browser issue | Download the `playwright-e2e-artifacts` zip from the failed CI run to inspect `playwright-report/` and `test-results/`. |

---

## 9. Verification Status & Uninspected Settings

### Verified
- **GitHub Actions CI:** All four jobs (`Backend Tests`, `Frontend Tests`, `Frontend Build`, `Playwright E2E`) verified passing.
- **Vercel CD:** Production branch `deployment/vercel` verified.
- **Render CD:** Automatic deployment verified.
- **End-to-end push test:** Pushing to `deployment/vercel` triggered GitHub Actions, Vercel, and Render successfully.
- **MongoDB Atlas:** `incubyte_events` database with `users`, `events`, and `bookings` collections and indexes verified.

### Outstanding Issue
- **Node.js version mismatch:** GitHub Actions CI runs on **Node.js 22**, while Render has been observed running **Node.js 26.15.1**. Standardizing on Node.js 22 (e.g., via `engines` or `.nvmrc`) remains pending.

### Not Yet Inspected in Hosting Dashboards
Because no `vercel.json` or `render.yaml` is committed in the repository, the following dashboard settings have not been inspected directly here:
- Exact **Root Directory**, **Build Command**, and **Install Command** configured in Vercel and Render.
- Whether Vercel and Render are configured to wait for GitHub Actions status checks before deploying or deploy immediately on push.
- Active pinned **Node.js version** configured in the Vercel dashboard.
