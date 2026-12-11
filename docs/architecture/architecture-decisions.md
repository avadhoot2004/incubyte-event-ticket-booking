# Architecture Decision Records (ADRs)

This document records the core technical and product architecture decisions for the **Incubyte Event Ticket Booking System**, including reasoning, trade-offs, and assessment alignment notes.

---

## ADR-01: Technology Stack — MERN (MongoDB, Express.js, React, Node.js, JavaScript, Tailwind CSS)
- **Decision**: Build with MongoDB, Express.js, React, Node.js (JavaScript), and Tailwind CSS.
- **Reasoning**: Satisfies the assessment's Node.js backend option (`Assessment, p. 1`), persistent non-in-memory database requirement (`p. 1`), and mandatory React + Tailwind + HTML5 + CSS3 frontend (`p. 2`), using a unified JavaScript language across backend and frontend.
- **Trade-offs**: JavaScript lacks compile-time TypeScript type checking, mitigated via strict schema validation, clear JSDoc/naming conventions, ESLint, and thorough TDD test coverage.

## ADR-02: Modular Monolith Architecture
- **Decision**: Structure the backend as a single Express.js modular monolith divided by domain (`auth`, `events`, `bookings`).
- **Reasoning**: Avoids distributed-systems complexity, network latency, and deployment overhead while maintaining clean SOLID boundaries and clear folder organization (`FAQ, p. 1`).
- **Trade-offs**: Tightly coupled to a single runtime process, which is ideal for this kata's scale and simplifies ACID transactions.

## ADR-03: Protected Event Browsing (Aligned with `Events (Protected)`, `Assessment, p. 1`)
- **Decision**: `GET /api/events` and `GET /api/events/search` require a valid JWT (`authenticate` middleware). Only authenticated users (Standard Users and Admins) can access them; unauthenticated requests return `401 UNAUTHORIZED`.
- **Reasoning**: Strictly aligns with the assessment's `Events (Protected)` heading (`Assessment, p. 1`) and resolves the earlier public-browsing deviation.
- **Trade-offs**: Unauthenticated visitors must register or log in before viewing the event dashboard.

## ADR-04: Authentication Strategy (Stateless JWT + Repeatable Admin Seed, `Decision #2`)
- **Decision**: Use Bearer JWT tokens signed with an environment secret; hash passwords with `bcrypt`; seed the initial Admin via an idempotent script using environment variables; block Admin role assignment on `POST /api/auth/register`.
- **Reasoning**: Directly satisfies `Assessment, p. 1` ("token-based authentication (e.g., JWT)"), prevents privilege escalation, and guarantees repeatable local/CI setup.
- **Trade-offs**: Stateless JWTs cannot be individually revoked before expiry without a blocklist; mitigated by reasonable token lifetimes.

## ADR-05: Authorization Strategy (RBAC + Ownership + Dual-Role Admin, `Decision #3`)
- **Decision**: Enforce `requireRole('admin')` on event CRUD and `add-seats`, enforce ownership (`booking.userId === req.user.id`) on booking cancellation, and permit Admins to also book/cancel tickets as customers.
- **Reasoning**: Matches all `(Admin only)` and owner-only rules while letting Admin accounts participate in booking flows without needing a second account.
- **Trade-offs**: UI must clearly separate Admin management views from customer booking views.

## ADR-06: MongoDB Schema Approach (Referenced Collections + Price Snapshot)
- **Decision**: Model `users`, `events`, and `bookings` as separate referenced collections, storing `unitPriceAtBooking` and `totalPrice` directly on `bookings`.
- **Reasoning**: Prevents unbounded array growth on `users`/`events`, enforces unique indexes (`email`, `eventCode`), and satisfies `BR-06` (immutable price at time of booking even if event price changes later).
- **Trade-offs**: `GET /api/bookings/me` requires `.populate('eventId')` (a fast indexed lookup in MongoDB).

## ADR-07: Booking Transaction & Concurrency Strategy (`Decision #9`)
- **Decision**: Execute booking and cancellation mutations inside MongoDB multi-document transactions (`ClientSession.withTransaction()`) combined with atomic conditional `findOneAndUpdate()` (`seatsAvailable >= tickets` / `status === 'confirmed'`).
- **Reasoning**: Prevents overselling under concurrent requests (`BR-03`) and guarantees zero partial updates if booking creation or seat restoration fails.
- **Trade-offs**: Requires MongoDB to run as a replica set (locally via `--replSet` or Docker, in tests via `MongoMemoryReplSet`, and natively in MongoDB Atlas).

## ADR-08: Seat Availability & Add-Seats Management (`Decision #5`, `Decision #8`)
- **Decision**: `POST /api/events/:id/add-seats` accepts positive whole integers (`>= 1`) only and rejects soft-deleted or already-started events (`now >= event.dateTime` in IST). `PUT /api/events/:id` performs partial updates on supplied fields and **excludes `seatsAvailable`** so all seat inventory changes flow exclusively through `add-seats`, `book`, and `cancel`.
- **Reasoning**: Keeps seat inventory mutations auditable and race-safe.
- **Trade-offs**: Admins adjust capacity exclusively via `add-seats` rather than overwriting `seatsAvailable` in edit forms.

## ADR-09: Soft Deletion & Preserved Booking History (`Decision #4`, `Decision #11`, `Decision #12`)
- **Decision**: `DELETE /api/events/:id` sets `isDeleted: true` and `deletedAt`. Soft-deleted events are excluded from listings/search/new bookings/add-seats, while `GET /api/bookings/me` (ordered newest-first) continues to return historical bookings (both `confirmed` and `cancelled`) with populated event details.
- **Reasoning**: Preserves user booking history and referential integrity without cascading deletes.
- **Trade-offs**: Every active event query must consistently include `isDeleted: false`.

## ADR-10: Standardized Error Handling (`Decision #10`)
- **Decision**: Route all operational and validation failures through custom `AppError` classes and a centralized Express error middleware returning `{ success: false, message, error: { code, details? } }`.
- **Reasoning**: Guarantees consistent, predictable error contracts for frontend UI feedback and automated API tests.
- **Trade-offs**: Requires disciplined error throwing in services rather than ad-hoc `res.status().json()` calls.

## ADR-11: Timezone Handling (`Decision #7`)
- **Decision**: Use IST (`Asia/Kolkata`, UTC+05:30) consistently for event date/time interpretation, `"already started"` checks (`now >= event.dateTime`), booking/cancellation cutoffs, and UI formatting, while storing ISO/UTC `Date` instants in MongoDB.
- **Reasoning**: Eliminates client/server timezone drift across local development, test runners, and cloud deployments.
- **Trade-offs**: Requires explicit `Asia/Kolkata` timezone conversion helpers in both backend and frontend.

## ADR-12: Frontend State Management & Validation Strategy
- **Decision**: Use React Context (`AuthContext`) for global auth/session state and local component state for page data/filters/modals; validate inputs declaratively on the backend (Zod/Joi middleware + Mongoose schema invariants) and mirror basic UX validation in React forms.
- **Reasoning**: Avoids unnecessary Redux/Zustand boilerplate for a 5-page SPA while keeping backend validation as the authoritative security boundary.
- **Trade-offs**: Cross-page cache invalidation is handled via straightforward re-fetches on navigation/mutation.
