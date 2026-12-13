# Test Report — Incubyte Event Ticket Booking System

> **Report Scope & Verification Policy:** This report documents the automated test suites, configurations, and verified results observed in the repository. Automated tests executed in this session are distinguished from suites and manual checks not executed in this session. No unverified pass counts are claimed.

---

## 1. Backend Automated Tests (Vitest + Supertest + `MongoMemoryReplSet`)

- **Configuration:** [`backend/vitest.config.js`](../backend/vitest.config.js)
  - Environment: `node`, `globals: true`, `testTimeout: 30000`, `hookTimeout: 60000`
  - Test database helper: [`backend/tests/helpers/mongoTestEnv.js`](../backend/tests/helpers/mongoTestEnv.js) using `mongodb-memory-server` (`MongoMemoryReplSet`) for real replica-set ACID transactions.
- **Command:**
  ```bash
  cd backend
  npm test
  ```
- **Verified Execution Result (Executed after Zod `4.6.7` & Mongoose `9.13.4` upgrades):**
  - **Status:** **PASSED** — **9 test files passed (9)**, **50 tests passed (50)**, Duration: `24.54s`.
  - **Unit Test Files (14 tests):**
    - `tests/unit/time.test.js` — 3 passed
    - `tests/unit/errorHandler.test.js` — 4 passed
    - `tests/unit/env.test.js` — 4 passed
    - `tests/unit/authMiddleware.test.js` — 3 passed
  - **Integration Test Files (36 tests):**
    - `tests/integration/health.test.js` — 2 passed
    - `tests/integration/auth.test.js` — 8 passed
    - `tests/integration/events.test.js` — 16 passed
    - `tests/integration/bookings.test.js` — 9 passed
    - `tests/integration/e2e-flow.test.js` — 1 passed
- **Additional Backend Verification Executed:**
  - Direct Zod 4 schema & middleware regression check (`validateBody` / `validateQuery` + `errorHandler`) verified standardized `{ success: false, message, error: { code: "VALIDATION_ERROR", details } }` responses.
  - Full backend dependency audit (`cd backend && npm audit`): **0 vulnerabilities** (with `vitest@^4.1.12`, `vite@^6.4.6`, `mongodb-memory-server@^12.0.0`, `supertest@^7.0.0`, `zod@^4.6.7`, and `mongoose@9.13.4`).

---

## 2. Frontend Unit & Component Tests (Vitest + React Testing Library)

- **Configuration:** [`frontend/vite.config.js`](../frontend/vite.config.js)
  - Environment: `jsdom`, `globals: true`, `setupFiles: './src/setupTests.js'`, `exclude: ['e2e/**', 'node_modules/**']`.
- **Command:**
  ```bash
  cd frontend
  npm test
  ```
- **Execution Status:** **PASSED** *(verified locally; exact test count not recorded here)*.
- **Test File Inventory (`frontend/tests/`):**
  - API client & modules: `tests/api/apiClient.test.js`, `tests/api/authApi.test.js`, `tests/api/eventApi.test.js` *(updated with `addSeats` test)*, `tests/api/bookingApi.test.js`
  - Components: `tests/components/EventCard.test.jsx`, `tests/components/EventSearchBar.test.jsx`, `tests/components/RouteGuards.test.jsx`
  - Context & Layouts: `tests/context/AuthContext.test.jsx`, `tests/layouts/MainLayout.test.jsx`
  - Pages: `tests/pages/LoginPage.test.jsx`, `tests/pages/RegisterPage.test.jsx`, `tests/pages/HomePage.test.jsx`, `tests/pages/EventDetailsPage.test.jsx`, `tests/pages/MyBookingsPage.test.jsx`, `tests/pages/AdminDashboardPage.test.jsx` *(updated with Add Seats validation, loading/duplicate-submit, availability update, and error-handling tests)*
  - Utils & App integration: `tests/utils/dateTime.test.js`, `tests/App.test.jsx`, `tests/integration/AppIntegration.test.jsx`

---

## 3. Playwright End-to-End Tests

- **Configuration:** [`frontend/playwright.config.js`](../frontend/playwright.config.js)
  - `testDir: './e2e'`, `workers: 1`, `fullyParallel: false`, `retries: 0`, `timeout: 30000`
  - `globalSetup: './e2e/globalSetup.js'`
  - Spawns both backend (`node src/server.js`) and frontend (`npx vite --strictPort`) via `webServer`.
- **Command:**
  ```bash
  cd frontend
  npm run test:e2e
  ```
- **Execution Status:** **PASSED** — **3 tests passed** across the 3 E2E spec files.
- **E2E Spec Inventory (`frontend/e2e/`):**
  - `e2e/auth-rbac.spec.js` — Unauthenticated redirect to `/login`, customer registration RBAC (`/admin` blocked for `user`), logout, seeded Admin login and `/admin` access.
  - `e2e/admin-events.spec.js` — Admin event creation, partial edit (verifying `Seats Available` is absent on edit), reload persistence, HomePage visibility, and soft-delete.
  - `e2e/booking-cancellation.spec.js` — Admin event creation, customer registration, booking 2 of 10 seats, reload persistence (`8` seats), cancellation in `/my-bookings`, and seat restoration back to `10`.

---

## 4. Production Build Verification

- **Frontend Build Command:**
  ```bash
  cd frontend
  npm run build
  ```
- **Status:** **PASSED** — Production build succeeded (`frontend/dist/`). Frontend `npm audit` also passed in the latest local run.

---

## 5. Manual Browser Smoke Testing

Manual browser smoke testing is tracked separately from the automated Vitest and Playwright suites:
- **Prior Stage 4 QA:** Real-browser smoke testing was performed previously during Stage 4 integration and QA against running local backend, frontend, and MongoDB replica-set instances (no formal test-count log was recorded in the repository).
- **Current Session:** No new manual browser smoke tests were executed in this session, though all 10 genuine application screenshots (`5` Customer Panel, `5` Admin Panel) have been captured and embedded in `README.md`.
- **Manual Smoke Checklist (Local `backend` + `frontend` + MongoDB `rs0`):**
  1. Register a customer, browse/search events, book tickets, and confirm seat count decrements.
  2. Cancel the booking in **My Bookings** and confirm seats restore and `cancelled` status persists.
  3. Sign in as seeded Admin, create/edit/delete an event, and test **Add Seats** (positive integer validation, loading state, and updated seat count).

---

## 6. Business Rules Verified (Automated Coverage Mapping)

| Business Rule | Verified Backend Tests (`npm test` — Passed) | Frontend / E2E Coverage |
| --- | --- | --- |
| **Authentication & RBAC** | `auth.test.js` (register, password hashing, login, wrong-password `401`); `authMiddleware.test.js`; `events.test.js` (`401`/`403` guards) | `RouteGuards.test.jsx` (Vitest passed); `e2e/auth-rbac.spec.js` (Playwright passed) |
| **Event CRUD & Add Seats** | `events.test.js` (create, free events `ticketPrice = 0`, duplicate `eventCode` `409`, partial `PUT` excluding `seatsAvailable`, soft-delete `DELETE`, `POST /api/events/:id/add-seats` positive integer & started/deleted rejection) | `eventApi.test.js`, `AdminDashboardPage.test.jsx` (Vitest passed, including Add Seats); `e2e/admin-events.spec.js` (Playwright passed for CRUD; Add Seats not in E2E) |
| **Booking & Atomic Seat Deduction** | `bookings.test.js` (decrements `seatsAvailable` inside replica-set transaction, rejects `0`/negative/fractional/`> seatsAvailable`, rejects past/deleted events) | `EventDetailsPage.test.jsx` (Vitest passed); `e2e/booking-cancellation.spec.js` (Playwright passed) |
| **Prevention of Overselling** | `bookings.test.js` (*"prevents overselling when multiple requests race for the last seats"* + *"rolls back seat decrement when Booking.create fails inside the active transaction"*) | Verified at backend integration level |
| **Price Snapshots** | `bookings.test.js` (*"books tickets, decrements seatsAvailable, and snapshots totalPrice"*) & `e2e-flow.test.js` | `MyBookingsPage.test.jsx` (Vitest passed) |
| **Booking Cancellation & Seat Restoration** | `bookings.test.js` (owner-only cancel, restores seats atomically, preserves `cancelled` record newest-first with soft-deleted event info, blocks duplicate cancel/other users/started events, prevents double seat restoration under race) | `MyBookingsPage.test.jsx` (Vitest passed); `e2e/booking-cancellation.spec.js` (Playwright passed) |

---

## 7. Test Limitations & Untested Scenarios

1. **Playwright E2E Gap for Add Seats:** `frontend/e2e/admin-events.spec.js` tests Admin create, edit, and delete flows, but does not yet include an E2E browser scenario for **Add Seats** (Add Seats is covered by backend integration tests and frontend Vitest tests).
2. **Frontend Vitest Exact Count:** Verified as passing locally (`npm test`), though the exact per-file test count is not enumerated in this report.
3. **Sandbox Network/Loopback Constraint:** On Windows sandboxed environments, `MongoMemoryReplSet` and Supertest fail with `EACCES 127.0.0.1:<port>` unless executed outside the sandbox (backend tests passed when run unsandboxed).
4. **Dependency Audit Status:** Both backend (`npm audit`: **0 vulnerabilities** with `mongodb-memory-server@^12.0.0` and `vitest@^4.1.12`) and frontend (`npm audit`: passed) are clean in the latest local run.
5. **UI Screenshots & Manual Smoke Testing Record:** Real-browser smoke testing was performed during Stage 4 QA (no formal test-count log was recorded), and all 10 genuine UI screenshots have been captured and referenced in `README.md`.
