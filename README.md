# Incubyte Event Ticket Booking System

> **Live Demo:** [https://incubyte-event-ticket-booking-q9tk.vercel.app](https://incubyte-event-ticket-booking-q9tk.vercel.app)

A full-stack **Event Ticket Booking System** built for the Incubyte Software Craftsperson Apprentice TDD Kata, emphasizing clean modular architecture, Test-Driven Development (`Red -> Green -> Refactor`), SOLID principles, and transparent AI-assisted engineering.

> **Project Status:** Stages 1–4 Complete (Discovery & Architecture, Backend Engineering, Frontend Engineering, Integration & QA). Close to final submission; documentation and final local verification in progress.

---

## 1. Project Overview & Capabilities

The system enables authenticated users to discover and search upcoming events, book tickets with concurrency-safe seat management, and manage their booking history, while allowing administrators to create, update, soft-delete, and add seats to events.

### User Roles & Capabilities

- **Standard User (`user`)**
  - Register (`POST /api/auth/register`) and log in (`POST /api/auth/login`) with JWT authentication.
  - Browse upcoming non-deleted events and search/filter with `AND` logic across `name`, `venue` (case-insensitive partial match), `category`, `startDate`/`endDate` (`Asia/Kolkata` / IST), and `minPrice`/`maxPrice`.
  - View event details and book tickets (`POST /api/events/:id/book`) with transactional atomic seat deduction and price-at-booking snapshots.
  - View personal booking history (`GET /api/bookings/me`, newest-first, retaining soft-deleted event details) and cancel confirmed bookings before the event starts (`POST /api/bookings/:id/cancel`), restoring seats atomically.
- **Admin User (`admin`)**
  - All Standard User capabilities (including booking tickets).
  - Create new events (`POST /api/events`), including free events (`ticketPrice = 0`).
  - Partially update event metadata (`PUT /api/events/:id`) with `seatsAvailable` strictly excluded.
  - Soft-delete events (`DELETE /api/events/:id`) so they are hidden from listings while preserving historical booking references.
  - Add seats to active upcoming events (`POST /api/events/:id/add-seats`) via the Admin Dashboard.

---

## 2. Technology Stack

- **Backend (`backend/`)**
  - **Runtime & Framework:** Node.js, Express.js (`^4.21.2`)
  - **Database & ODM:** MongoDB (replica set `rs0` for ACID transactions), Mongoose (`^9.13.4`, `mongodb` driver `7.9.1`)
  - **Validation & Auth:** Zod (`^4.6.7`), `jsonwebtoken` (`^9.0.2`), `bcryptjs` (`^2.4.3`), `cors`, `dotenv`
- **Frontend (`frontend/`)**
  - **Framework & Routing:** React 18 (`^18.3.1`), Vite (`^6.0.11`), React Router (`^7.18.7`)
  - **Styling:** Tailwind CSS (`^3.4.17`), PostCSS, Autoprefixer
- **Testing**
  - **Backend:** Vitest (`^4.1.12`), Supertest (`^7.0.0`), `mongodb-memory-server` (`^12.0.0` / `MongoMemoryReplSet`)
  - **Frontend Unit/Integration:** Vitest (`^5.1.2`), React Testing Library (`^16.1.0`), `@testing-library/user-event`, `jsdom`
  - **End-to-End:** Playwright (`^1.66.0`)

---

## 3. Architecture & Folder Structure

The application is structured as a **MERN Modular Monolith**:
- **Backend** separates HTTP routing, JWT/RBAC middleware, Zod schema validation, domain services (`auth`, `events`, `bookings`), and Mongoose models, returning standardized `{ success, message, data }` or `{ success, message, error: { code, details? } }` responses.
- **Database** models `users`, `events`, and `bookings` with unique indexes (`email`, `eventCode`), soft deletion (`isDeleted`), and MongoDB `ClientSession` transactions (`session.withTransaction`).
- **Frontend** implements a React SPA with `AuthContext`, route guards (`ProtectedRoute`, `AdminRoute`), a centralized `apiClient`, and dedicated user/admin pages.

```text
incubytes-project/
├── backend/
│   ├── src/
│   │   ├── config/          # env.js, db.js, time.js (Asia/Kolkata)
│   │   ├── middleware/      # auth.js, validateRequest.js, errorHandler.js, notFound.js
│   │   ├── modules/
│   │   │   ├── auth/        # auth.routes.js, auth.controller.js, auth.service.js, auth.validation.js, user.model.js
│   │   │   ├── events/      # event.routes.js, event.controller.js, event.service.js, event.validation.js, event.model.js
│   │   │   └── bookings/    # booking.routes.js, booking.controller.js, booking.service.js, booking.validation.js, booking.model.js
│   │   ├── seeds/           # adminSeed.js
│   │   ├── utils/           # AppError.js, response.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   ├── helpers/         # mongoTestEnv.js
│   │   ├── unit/            # authMiddleware, env, errorHandler, time
│   │   └── integration/     # auth, events, bookings, health, e2e-flow
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/             # apiClient.js, authApi.js, eventApi.js, bookingApi.js
│   │   ├── components/      # EventCard.jsx, EventSearchBar.jsx, ProtectedRoute.jsx, AdminRoute.jsx
│   │   ├── context/         # AuthContext.jsx
│   │   ├── layouts/         # MainLayout.jsx
│   │   ├── pages/           # HomePage, EventDetailsPage, MyBookingsPage, AdminDashboardPage, LoginPage, RegisterPage
│   │   ├── utils/           # dateTime.js
│   │   └── App.jsx
│   ├── tests/               # Vitest + React Testing Library unit/integration tests
│   ├── e2e/                 # Playwright E2E specs (auth-rbac, admin-events, booking-cancellation)
│   ├── .env.example
│   └── package.json
├── docs/                    # Stage 1 requirements, architecture, DB design, API contracts, ADRs, TDD strategy
├── prompts/                 # AI session records
└── README.md
```

### Architecture & Planning Docs
- [Requirements Analysis](docs/requirements/requirements-analysis.md)
- [System Architecture](docs/architecture/system-architecture.md)
- [Database Design](docs/architecture/database-design.md)
- [API Contracts](docs/architecture/api-contracts.md)
- [Folder Structure](docs/architecture/folder-structure.md)
- [Architecture Decisions (ADRs)](docs/architecture/architecture-decisions.md)
- [Testing Strategy (TDD)](docs/architecture/testing-strategy.md)

---

## 4. Prerequisites & Local Setup

### Prerequisites
- **Node.js** (v20+ / v22 LTS recommended) and **npm**
- **MongoDB** (v7+ / v8+) configured as a **replica set (`rs0`)** for multi-document ACID transactions

### 1. MongoDB Replica-Set Configuration (`rs0`)
Booking and cancellation use MongoDB multi-document transactions (`session.withTransaction`), which require a replica set:
1. Start `mongod` with `--replSet rs0` (e.g., `mongod --replSet rs0 --dbpath <your-db-path>`).
2. Initialize the replica set once via `mongosh`:
   ```javascript
   rs.initiate({ _id: "rs0", members: [{ _id: 0, host: "127.0.0.1:27017" }] })
   ```

### 2. Backend Setup & Admin Seeding
```bash
cd backend
npm install
```
Create `backend/.env` from `backend/.env.example` and replace placeholder secrets:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/incubyte_events?replicaSet=rs0
JWT_SECRET=replace_with_a_strong_random_secret_at_least_32_chars
JWT_EXPIRES_IN=1d
CORS_ORIGIN=http://localhost:5173

ADMIN_NAME=Platform Admin
ADMIN_EMAIL=admin@example.local
ADMIN_PASSWORD=replace_with_strong_admin_password
```
> **Note:** `JWT_SECRET` must be at least 32 characters when `NODE_ENV !== 'test'`, and `ADMIN_PASSWORD` must be at least 8 characters.

Seed the initial Admin user (idempotent; skips if already present):
```bash
npm run seed:admin
```
Start the backend server:
```bash
npm run dev     # development with node --watch
# or
npm start       # production start
```

### 3. Frontend Setup
```bash
cd frontend
npm install
```
Create `frontend/.env` from `frontend/.env.example`:
```env
VITE_API_BASE_URL=http://localhost:5000/api
```
Start the frontend dev server (default `http://localhost:5173`):
```bash
npm run dev
```

---

## 5. API Endpoint Reference

All responses use a standardized JSON envelope:
- **Success:** `{ "success": true, "message": "...", "data": ... }`
- **Error:** `{ "success": false, "message": "...", "error": { "code": "...", "details": [...] } }`

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Service health check (`status`, `timezone: "Asia/Kolkata"`). |
| `POST` | `/api/auth/register` | Public | Register a new `user` account (`name`, `email`, `password` min 8 chars). |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT + user profile. |
| `GET` | `/api/events` | Authenticated | List upcoming non-deleted events sorted by `dateTime`. |
| `GET` | `/api/events/search` | Authenticated | Search/filter events (`name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`). |
| `POST` | `/api/events` | Admin | Create a new upcoming event (`ticketPrice >= 0`, `seatsAvailable >= 1`). |
| `PUT` | `/api/events/:id` | Admin | Partially update event fields (`seatsAvailable` strictly rejected). |
| `DELETE` | `/api/events/:id` | Admin | Soft-delete an event (`isDeleted: true`). |
| `POST` | `/api/events/:id/add-seats` | Admin | Atomically add seats (`{ seats }`, integer `>= 1`) to an upcoming active event. |
| `POST` | `/api/events/:id/book` | Authenticated | Atomically book tickets (`{ tickets }`, integer `>= 1`) inside a transaction. |
| `GET` | `/api/bookings/me` | Authenticated | Fetch current user's bookings (newest-first, with populated event details). |
| `POST` | `/api/bookings/:id/cancel` | Authenticated | Owner-only cancellation before event start; atomically restores seats. |

---

## 6. Add Seats Functionality

- **Backend (`POST /api/events/:id/add-seats`):** Protected by `authenticate` and `requireRole('admin')`. Validates `{ seats }` via Zod (`addSeatsSchema`: positive whole number `>= 1`), rejects soft-deleted (`404`) or already-started (`400 PAST_EVENT_ERROR`) events, and atomically increments `seatsAvailable` via `$inc`.
- **Frontend (`AdminDashboardPage.jsx` & `eventApi.addSeats`):** Each event card in **Manage Events** provides an inline numeric input and **Add Seats** button with positive whole-number validation, duplicate-submission prevention (`Adding...` disabled state), live `seatsAvailable` update on success, and inline error alerts that preserve the event list.

---

## 7. Security Controls

- **Authentication & Password Hashing:** Passwords hashed with `bcryptjs` (10 rounds); JWT tokens signed with `JWT_SECRET` (enforced `>= 32` characters outside `test` via `assertJwtSecret()`).
- **Role-Based Access Control (RBAC):** `requireRole('admin')` middleware guards event creation, editing, deletion, and Add Seats endpoints; frontend routes are guarded by `ProtectedRoute` and `AdminRoute`.
- **Input & Schema Validation:** Zod 4 schemas validate all request bodies and query parameters (`validateBody`, `validateQuery`). `updateEventSchema` uses `z.strictObject` to reject disallowed fields such as `seatsAvailable`.
- **Dependency Security Audits:** Backend full `npm audit` reports **0 vulnerabilities** (including production dependencies `zod@4.6.7`, `mongoose@9.13.4` / `mongodb@7.9.1`, and dev dependencies `vitest@^4.1.12`, `vite@^6.4.6`, `mongodb-memory-server@^12.0.0`). Frontend full npm audit: 0 vulnerabilities.

---

## 8. Testing Commands & Verification Status

### Commands
```bash
# Backend unit + integration tests (MongoMemoryReplSet)
cd backend
npm test
npm run test:coverage

# Frontend unit & component tests
cd frontend
npm test

# Frontend Playwright E2E tests (requires running backend/MongoDB per playwright.config.js)
cd frontend
npm run test:e2e
```

### Verification Status
- **Automated Backend Suite (`backend/npm test`):** Verified passing — **9 test files, 50 tests passed** (covering unit tests for `authMiddleware`, `env`, `errorHandler`, `time`, and integration tests for `health`, `auth`, `events`, `bookings` concurrency/transactions/rollback, and `e2e-flow`).
- **Automated Frontend Suite (`frontend/npm test`):** Verified passing in the latest local run (Vitest + React Testing Library across `frontend/tests/`), and production build (`frontend/npm run build`) succeeded.
- **Automated Playwright E2E Suite (`frontend/npm run test:e2e`):** Verified passing — **3 tests passed** across `auth-rbac.spec.js`, `admin-events.spec.js`, and `booking-cancellation.spec.js`.
- **Manual Smoke Testing:** Tracked separately from automated test runs; real-browser smoke testing was performed during Stage 4 QA, and all 10 genuine application screenshots are embedded below.

---

## 9. Application Screenshots

### Customer Panel

- **Registration Page (`/register`):** Account creation form for standard users.
  ![Customer Registration Page](screenshots/user_panel/Screenshot%202026-12-13%20162350.png)

- **Event Discovery & Search (`/`):** Upcoming events listing with multi-criteria search and filters.
  ![Event Discovery and Search Page](screenshots/user_panel/Screenshot%202026-12-13%20162632.png)

- **Event Details & Ticket Booking (`/events/:id`):** Event metadata and ticket quantity selection.
  ![Event Details and Book Tickets](screenshots/user_panel/Screenshot%202026-12-13%20162640.png)

- **Booking Confirmation (`/events/:id`):** Confirmed booking summary with updated available seat count.
  ![Booking Confirmation Summary](screenshots/user_panel/Screenshot%202026-12-13%20162647.png)

- **My Bookings (`/my-bookings`):** Reservation history showing confirmed status and cancellation action.
  ![Customer My Bookings Page](screenshots/user_panel/Screenshot%202026-12-13%20162658.png)

### Admin Panel

- **Sign In Page (`/login`):** Authentication form for users and administrators.
  ![Sign In Page](screenshots/admin/Screenshot%202026-12-13%20162233.png)

- **Authenticated Home with Admin Navigation (`/`):** Upcoming events view with role-based `Admin` navigation link.
  ![Admin Authenticated Home Page](screenshots/admin/Screenshot%202026-12-13%20162300.png)

- **Event Listing State (`/`):** Earlier event listing capture showing 10 available seats before Add Seats.
  ![Event Listing Before Add Seats](screenshots/admin/Screenshot%202026-12-12%20110124.png)

- **My Bookings Empty State (`/my-bookings`):** Empty bookings state when an account has no reservations.
  ![My Bookings Empty State](screenshots/admin/Screenshot%202026-12-13%20162317.png)

- **Admin Dashboard (`/admin`):** Create Event form and Manage Events list with inline Add Seats, Edit, and Delete controls.
  ![Admin Dashboard](screenshots/admin/Screenshot%202026-12-13%20162325.png)

---

## 10. My AI Usage & Assessment Compliance Checklist

### AI Tools Used & Reflection
- **Antigravity (Gemini AI Assistant):** Used across Stages 1–4 for requirements analysis, architecture/ADR documentation, TDD `Red -> Green -> Refactor` implementation of backend and frontend modules, Add Seats frontend integration, and Zod 4 / Mongoose 9 security upgrades.
- **Impact:** Accelerated edge-case discovery (replica-set transactions, `Asia/Kolkata` timezone consistency, soft-delete booking history retention, and strict update payload validation) while keeping all changes verified against automated tests.

### Assessment Compliance Checklist
- [x] Architecture, DB design, API contracts, ADRs, and TDD strategy documented in `docs/`.
- [x] Backend and frontend implementations completed with automated test suites.
- [x] Raw AI session records and project prompts preserved under `prompts/`.
- [x] Run final frontend Vitest & Playwright E2E suites locally and record test report.
- [x] Capture and embed genuine application screenshots in `README.md`.
- [x] Verify Git commit history (`Red -> Green -> Refactor` and `Co-authored-by` trailers) prior to submission.
