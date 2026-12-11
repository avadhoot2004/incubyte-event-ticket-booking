# Testing Strategy — Mandatory TDD (Red → Green → Refactor)

**Process Requirement:** Strict Test-Driven Development (`Assessment, p. 2`; `JD, p. 2`)  
**Commit Evidence Requirement:** Visible `Red -> Green -> Refactor` commit progression, especially for backend business logic, plus a final **Test Report** deliverable (`Assessment, p. 3`).  
*Note: This is a planning document. No tests are written in Stage 1.*

---

## 1. TDD Workflow & Git Discipline

Every feature and business rule will be built in strict cycles:
1. **RED**: Write a failing unit or integration test for the smallest next requirement/rule; verify it fails for the right reason.
2. **GREEN**: Write the minimal clean code to make the test pass.
3. **REFACTOR**: Clean up duplication, improve naming/SOLID structure, and verify all tests remain green.
4. **COMMIT**: Commit frequently with clear, descriptive messages (including the mandatory `Co-authored-by` trailer with two leading empty lines when AI-assisted).

---

## 2. Recommended Testing Tools

| Layer | Recommended Tools | Purpose |
| :--- | :--- | :--- |
| **Backend Unit & Integration Runner** | **Vitest** | Fast test runner, assertions, mocking, and coverage/test report generation (`--reporter` / HTML & JSON reports). |
| **Backend HTTP / API Testing** | **Supertest** | Sends real HTTP requests against `app.js` without binding a network port. |
| **Database Testing (Transactions)** | **`mongodb-memory-server` (`MongoMemoryReplSet`)** | Spins up an in-process MongoDB **replica set** so real ACID transactions and atomic `$inc` updates are tested accurately in isolation. |
| **Frontend Component Testing** | **Vitest + React Testing Library + `@testing-library/user-event`** | Tests React components, form validation, disabled `"Book"` states, conditional `"Cancel"` buttons, and mocked API states. |
| **End-to-End (E2E) Testing** | **Playwright** *(Recommended)* | Verifies full browser workflows (register, login, search, book, cancel, Admin CRUD) against running backend + frontend. |

---

## 3. Testing Scope & Coverage Matrix

| Test Type | What It Covers |
| :--- | :--- |
| **Unit Testing** | Pure domain logic: IST (`Asia/Kolkata`) date/time boundary checks (`now >= event.dateTime`), ticket price calculation (`ticketPrice * tickets`), positive integer validation, `category` enum & `ticketPrice >= 0` validation, partial-update merge validation, `AppError` mapping. |
| **Authentication Testing** | Registration (`201` with `name`, `email`, `password` min 8 chars; password hashed; duplicate email `409`; forced `user` role even if `role: "admin"` sent), Login (`200` with `email`, `password` returning JWT; `401` on wrong password/email), invalid/expired JWT rejection (`401`). |
| **Authorization Testing** | Non-admin blocked (`403`) on `POST/PUT/DELETE /api/events` and `POST /api/events/:id/add-seats`; user blocked (`403`) from cancelling another user's booking; Admin allowed to book tickets (`Decision #3`); unauthenticated requests blocked (`401`) on `GET /api/events` and `GET /api/events/search` (`Events (Protected)`). |
| **Business Rule Testing** | Unique `eventCode` on create & update (`BR-02`), integer `tickets >= 1` (`BR-03`), `seatsAvailable >= 1` and future `dateTime` on event creation, `seatsAvailable` excluded/rejected on `PUT /api/events/:id`, no booking past/started events (`now >= event.dateTime` in IST, `BR-05`), `totalPrice` snapshot unaffected by later event price edits (`BR-06`), positive integer `add-seats` rejecting soft-deleted/started events (`Decision #8`). |
| **Database & Soft-Delete Testing** | Unique indexes (`email`, `eventCode`), transaction rollback on simulated mid-transaction failure (no partial seat decrement), soft-deleted events hidden from listing/search/booking while preserved in `GET /api/bookings/me` (`Decision #4`). |
| **Booking & Cancellation Testing** | Valid booking decrements seats and stores `confirmed` booking; `GET /api/bookings/me` returns newest-first (`Decision #11`); cancellation before start sets `cancelled`, restores seats, preserves record, and rejects second cancel (`409 ALREADY_CANCELLED`, `Decision #12`); cancellation after start rejected (`400`). |
| **Concurrent Booking Testing** | **Critical:** `Promise.all` firing multiple simultaneous `POST /api/events/:id/book` requests for remaining seats (e.g., 2 seats left, 5 concurrent requests for 1 or 2 tickets). Verifies total confirmed tickets `<= initial seats`, `seatsAvailable >= 0` (never negative), and losing requests receive `409 INSUFFICIENT_SEATS` with zero partial booking records. |
| **Frontend Component Testing** | `EventCard` disables `"Book"` when `seatsAvailable === 0` or event started (IST); `"My Bookings"` shows `"Cancel"` only for cancellable `confirmed` future bookings; search bar filter interactions; loading, error, and empty states. |
| **End-to-End (E2E) Testing** | Full user journey: Admin seeds/logs in -> creates event -> Customer registers -> searches event -> books tickets -> sees reduced seats -> cancels booking -> sees restored seats & preserved `cancelled` record. |

---

## 4. Recommended TDD Implementation Order (Stage 2 Preview)

1. **Foundation & Utilities**: `AppError` classes, standardized error middleware, IST (`Asia/Kolkata`) time helpers.
2. **Auth & Admin Seed**: `User` model + password hashing -> `POST /api/auth/register` (role forced to `user`) -> `POST /api/auth/login` -> `authenticate` & `requireRole` middleware -> repeatable Admin seed script.
3. **Events Domain**: `Event` model & unique `eventCode` -> `POST /api/events` -> `GET /api/events` (protected, active, upcoming) -> `GET /api/events/search` (protected, `AND` filters, case-insensitive `name`/`venue`) -> `PUT /api/events/:id` (partial, excluding `seatsAvailable`) -> `DELETE /api/events/:id` (soft delete) -> `POST /api/events/:id/add-seats`.
4. **Bookings & Concurrency**: `Booking` model -> `POST /api/events/:id/book` (transaction + atomic `$inc` + concurrency tests) -> `GET /api/bookings/me` (newest-first, soft-delete history) -> `POST /api/bookings/:id/cancel` (ownership, IST cutoff, seat restore, no double-cancel).
5. **Frontend SPA (TDD)**: `apiClient` & `AuthContext` -> Auth pages -> `HomePage` & `EventSearchBar` -> `BookTicketModal` -> `MyBookingsPage` -> `AdminDashboardPage`.
6. **E2E & Test Report**: Run full backend + frontend + E2E suites and export the mandatory **Test Report** (`Assessment, p. 3`).
