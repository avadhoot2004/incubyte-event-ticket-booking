# Requirements Discovery & Analysis — Incubyte Event Ticket Booking System

**Stage:** 1 — Complete Discovery, Requirements & Architecture (Finalized)  
**Authoritative Source Documents:**
1. `Instruction docs/Event Ticket Booking System Incubyte Assessment.pdf` (Pages 1–4) — *Primary Authority for Application & Submission Requirements*
2. `Instruction docs/Incubyte pre-placement talk FAQ.pdf` (Pages 1–2) — *Evaluation & Process Context*
3. `Instruction docs/Software Craftsperson Apprentice Job Description.pdf` (Pages 1–4) — *Engineering Craft & Cultural Expectations*

**Related Stage 1 Architecture Documents:**
- [System Architecture](file:///d:/incubytes-project/docs/architecture/system-architecture.md)
- [Database Design](file:///d:/incubytes-project/docs/architecture/database-design.md)
- [API Contracts](file:///d:/incubytes-project/docs/architecture/api-contracts.md)
- [Folder Structure](file:///d:/incubytes-project/docs/architecture/folder-structure.md)
- [Architecture Decisions](file:///d:/incubytes-project/docs/architecture/architecture-decisions.md)
- [Testing Strategy](file:///d:/incubytes-project/docs/architecture/testing-strategy.md)

**Classification Legend:**
- **EXPLICIT**: Directly specified in one or more official documents (with document and page reference).
- **USER-APPROVED DECISION**: Product or design decision approved by the project owner to resolve an assessment ambiguity (not explicitly mandated by Incubyte).
- **RECOMMENDED**: Standard software engineering practice recommended for quality, security, or reliability (not explicitly mandated in the official documents).
- **OPTIONAL**: Explicitly marked as optional ("Brownie Points" / "good to have") or an optional enhancement beyond mandatory scope.

---

## Project Objectives, Scope & Technical Constraints

### Objectives
- Design, build, and test a full-stack **Event Ticket Booking System** following strict **Test-Driven Development (TDD: Red-Green-Refactor)**, **SOLID** principles, and **Software Craftsmanship** practices (`Assessment, p. 1–2`; `JD, p. 1–2`).
- Demonstrate clean modular architecture, persistent database integrity, and transparent AI-assisted engineering (`Assessment, p. 3–4`).

### In-Scope (Mandatory + Approved)
- **Backend RESTful API**: Node.js + Express.js (JavaScript) implementing authentication, event management, public event discovery/search, ticket booking, seat management, and booking history/cancellation.
- **Persistent Database**: MongoDB (with replica-set support for multi-document ACID transactions).
- **Frontend SPA**: React + Tailwind CSS + HTML5 + CSS3 single-page application for authentication, protected event discovery/search, ticket booking, `"My Bookings"`, and Admin event/seat management.
- **Process & Submission Deliverables**: TDD commit history, test report, comprehensive `README.md` with screenshots and `"My AI Usage"`, and unmodified raw AI chat logs in `prompts/`.

### Out-of-Scope (Not Requested)
- Payment gateway integration, email/SMS notifications, PDF/QR ticket generation, third-party OAuth, and microservices.

### Selected Technology Stack (MERN Modular Monolith)
- **Database**: MongoDB (`EXPLICIT` persistent DB constraint, `Assessment, p. 1`)
- **Backend**: Node.js + Express.js in JavaScript (`EXPLICIT` Node.js option, `Assessment, p. 1`)
- **Frontend**: React + Tailwind CSS + HTML5 + CSS3 (`EXPLICIT`, `Assessment, p. 2`)
- **Architecture Style**: Modular Monolith (`USER-APPROVED` stack & architecture directive)

---

## A. Functional Requirements

### 1. Authentication & Authorization

| ID | Requirement | Description | Classification | Source Citation |
| :--- | :--- | :--- | :--- | :--- |
| **FR-01** | User Registration | Users must be able to register an account via the backend API (`POST /api/auth/register`) and a registration form in the frontend SPA. Public registration cannot assign the Admin role (**USER-APPROVED DECISION #2**). | **EXPLICIT** *(Role restriction: USER-APPROVED DECISION #2)* | Assessment, p. 1–2 |
| **FR-02** | User Login | Registered users must be able to log in via the backend API (`POST /api/auth/login`) and a login form in the frontend SPA. | **EXPLICIT** | Assessment, p. 1–2 |
| **FR-03** | Token-Based Authentication | The backend must implement token-based authentication (e.g., JWT) to secure protected API endpoints. | **EXPLICIT** | Assessment, p. 1 |
| **FR-04** | Role-Based Access Control (Admin vs. Standard User) | Administrative operations (`POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`, `POST /api/events/:id/add-seats`) and corresponding frontend UI forms must be restricted to Admin users only. Admins also retain Standard User booking capabilities (**USER-APPROVED DECISION #3**). | **EXPLICIT** *(Dual capability: USER-APPROVED DECISION #3)* | Assessment, p. 1–2 |
| **FR-05** | Booking Ownership Authorization | Viewing user bookings (`GET /api/bookings/me`) must return only the logged-in user's bookings, and cancelling a booking (`POST /api/bookings/:id/cancel`) must only be allowed by the user who created that booking. | **EXPLICIT** | Assessment, p. 1–2 |

### 2. Event Management

| ID | Requirement | Description | Classification | Source Citation |
| :--- | :--- | :--- | :--- | :--- |
| **FR-06** | Event Data Model Attributes | Each event must have: a unique ID, event code, name, venue, category (e.g., concert, conference, sports, theatre), date and time, ticket price, and number of seats available. | **EXPLICIT** | Assessment, p. 1 |
| **FR-07** | Create Event (Admin Only) | Admin users can add a new event via `POST /api/events` and through an Admin UI form in the SPA. | **EXPLICIT** | Assessment, p. 1–2 |
| **FR-08** | Update Event (Admin Only) | Admin users can update an existing event's details via `PUT /api/events/:id` and through an Admin UI form in the SPA. Supports partial updates: only supplied fields are modified, omitted fields remain unchanged, `seatsAvailable` is excluded from `PUT`, and the resulting event is validated before saving (**USER-APPROVED DECISION #5**). | **EXPLICIT** *(Partial update & `PUT` scope: USER-APPROVED DECISION #5)* | Assessment, p. 1–2 |
| **FR-09** | Delete Event (Admin Only) | Admin users can delete an event via `DELETE /api/events/:id` and through an Admin UI control in the SPA. Implemented as soft deletion: deleted events disappear from listings and search, cannot receive new bookings, and retain existing booking history (**USER-APPROVED DECISION #4**). | **EXPLICIT** *(Soft delete: USER-APPROVED DECISION #4)* | Assessment, p. 1–2 |

### 3. Event Listing, Searching & Filtering

| ID | Requirement | Description | Classification | Source Citation |
| :--- | :--- | :--- | :--- | :--- |
| **FR-10** | View Upcoming Events | Authenticated users (Standard Users and Admins) can view a list of all upcoming (non-soft-deleted) events via `GET /api/events` and on the SPA dashboard/homepage. Protected by JWT (**EXPLICIT** `Events (Protected)`). | **EXPLICIT** *(Soft-delete filter: USER-APPROVED DECISION #4)* | Assessment, p. 1–2 |
| **FR-11** | Search and Filter Events | Authenticated users can search and filter events by `name` and `venue` (case-insensitive partial match), `category`, and optional `date range` / `price range` using `AND` logic across supplied filters, excluding soft-deleted events, via `GET /api/events/search` and matching SPA UI controls. Protected by JWT (**EXPLICIT** `Events (Protected)`). | **EXPLICIT** *(Search semantics & soft-delete: USER-APPROVED DECISION #4, #6)* | Assessment, p. 1–2 |

### 4. Ticket Booking & Seat Management

| ID | Requirement | Description | Classification | Source Citation |
| :--- | :--- | :--- | :--- | :--- |
| **FR-12** | Book Tickets for an Event | Authenticated users can book one or more tickets for an active (non-soft-deleted) upcoming event via `POST /api/events/:id/book` (sending ticket count, e.g., `{ "tickets": 2 }`), decreasing the event's available seats atomically within a database transaction (**USER-APPROVED DECISION #4, #9**). | **EXPLICIT** *(Soft-delete guard & concurrency: USER-APPROVED DECISION #4, #9)* | Assessment, p. 1–2 |
| **FR-13** | Booking UI & Disabled States | Each displayed event in the SPA must have a "Book" button allowing the user to choose how many tickets to book. The "Book" button must be disabled if the event is sold out or has already started (evaluated in IST `Asia/Kolkata`, **USER-APPROVED DECISION #7**). | **EXPLICIT** *(Timezone: USER-APPROVED DECISION #7)* | Assessment, p. 2 |
| **FR-14** | Booking Record Persistence | Every successful booking must be persisted with: the user, the event, number of tickets, total price (`ticket price at time of booking * number of tickets`), date and time of booking, and status (`confirmed` or `cancelled`). | **EXPLICIT** | Assessment, p. 2 |
| **FR-15** | Add Seats to Event (Admin Only) | Admin users can add seats to an existing event via `POST /api/events/:id/add-seats` (sending positive whole seat count, e.g., `{ "seats": 50 }`) and through an Admin UI form in the SPA. Rejects additions to soft-deleted or already-started events (**USER-APPROVED DECISION #8**). | **EXPLICIT** *(Validation & state guards: USER-APPROVED DECISION #8)* | Assessment, p. 1–2 |

### 5. Booking Cancellation & User Booking History

| ID | Requirement | Description | Classification | Source Citation |
| :--- | :--- | :--- | :--- | :--- |
| **FR-16** | Cancel a Booking | The user who made a booking can cancel it before the event starts via `POST /api/bookings/:id/cancel`, preserving the booking record, marking status as `cancelled`, returning its tickets to available seats, and rejecting repeated cancellation attempts (**EXPLICIT** + **USER-APPROVED DECISION #12**). | **EXPLICIT** *(Preservation & idempotency reinforcement: USER-APPROVED DECISION #12)* | Assessment, p. 1–2 |
| **FR-17** | View User Booking History | Logged-in users can view their own bookings (including preserved `cancelled` bookings and bookings for soft-deleted events) via `GET /api/bookings/me` and on a dedicated "My Bookings" page in the SPA, ordered newest-first (**USER-APPROVED DECISION #4, #11, #12**). | **EXPLICIT** *(Ordering & history preservation: USER-APPROVED DECISION #4, #11, #12)* | Assessment, p. 1–2 |
| **FR-18** | Conditional Cancel UI | On the "My Bookings" page, the SPA must display a "Cancel" button only on bookings that can still be cancelled. | **EXPLICIT** | Assessment, p. 2 |

### 6. Administrative Functionality Summary

Administrative functionality is explicitly scoped across **FR-04, FR-07, FR-08, FR-09, and FR-15**:
- **Backend**: Admin-only enforcement on `POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`, and `POST /api/events/:id/add-seats` (Assessment, p. 1).
- **Frontend**: Dedicated forms/UI for Admin users to add, update, and delete events, and to add seats to events (Assessment, p. 2).

### 7. Platform & Technology Constraints (Explicit Technical Scope)

| Constraint | Requirement | Classification | Source Citation |
| :--- | :--- | :--- | :--- |
| **Backend Stack** | Choose one of: Node.js/TypeScript (Express/NestJS), Python (Django/FastAPI), or Ruby (Rails). | **EXPLICIT** | Assessment, p. 1 |
| **Database** | Must connect to a persistent database (e.g., PostgreSQL, MongoDB, SQLite). An in-memory database is not sufficient. | **EXPLICIT** | Assessment, p. 1 |
| **Frontend Stack** | Must build a modern Single-Page Application (SPA) using HTML5, CSS3, Tailwind, and React. | **EXPLICIT** | Assessment, p. 2 |

---

## B. Business Rules

| ID | Rule Name | What It Requires | When It Applies | Expected System Behaviour | Behaviour on Violation | Classification | Source Citation |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **BR-01** | Persistent Data Storage | Application state (users, events, bookings) must be persisted in a real database; an in-memory database is not sufficient. | All backend persistence operations across application lifecycle. | All creates, reads, updates, and deletes operate against a persistent database engine. | Fails architectural/core assessment compliance. | **EXPLICIT** | Assessment, p. 1 |
| **BR-02** | Unique Event Code | No two events may share the same event code. | Creating a new event (`POST /api/events`) or updating an existing event (`PUT /api/events/:id`). | Check uniqueness of `event code` across events before saving. | Reject the add or update request with a clear error message; do not create or modify the event. | **EXPLICIT** | Assessment, p. 2 |
| **BR-03** | Ticket Count & Seat Availability | Ticket count must be a whole number `>= 1` and `<= seats available`. | Booking tickets for an event (`POST /api/events/:id/book`) and frontend ticket input. | Validate ticket count is a positive integer within available seat inventory inside a database transaction before creating a booking (**USER-APPROVED DECISION #9**). | Reject the request with a standardized error (`success`, `message`, `error.code`); `seats available` must remain unchanged. | **EXPLICIT** *(Transactional enforcement: USER-APPROVED DECISION #9)* | Assessment, p. 2 |
| **BR-04** | Seat Decrement on Booking | Booking tickets decreases the event's `seats available` by the booked ticket count. | Every valid ticket booking (`POST /api/events/:id/book`). | Atomically decrement `seats available` inside a database transaction so concurrent requests cannot oversell (**USER-APPROVED DECISION #9**). | If validation fails or booking fails, transaction rolls back and `seats available` does not change. | **EXPLICIT** *(Atomic transaction: USER-APPROVED DECISION #9)* | Assessment, p. 1–2 |
| **BR-05** | No Booking for Past Events | An event whose date and time have already passed cannot be booked. | Attempting to book an event (`POST /api/events/:id/book`) and rendering the event "Book" button in the SPA. | Reject bookings if the event start date/time has passed in IST (`Asia/Kolkata`, **USER-APPROVED DECISION #7**); disable the UI "Book" button if the event has already started (or is sold out). | Reject the booking request with a clear error; no booking record created and seats unchanged. | **EXPLICIT** *(Timezone: USER-APPROVED DECISION #7)* | Assessment, p. 2 |
| **BR-06** | Booking Record & Price Snapshot | Every successful booking must store: user, event, number of tickets, total price (`ticket price at time of booking * number of tickets`), date/time of booking, and status (`confirmed` or `cancelled`). | Creating and storing any booking (`POST /api/events/:id/book`). | Capture and persist the calculated total price using the event's price at booking time, timestamp the booking, and set initial status to `confirmed`. | Booking cannot be persisted without complete, accurate fields. | **EXPLICIT** | Assessment, p. 2 |
| **BR-07** | Cancellation Ownership | Only the user who made a booking can cancel it. | Cancelling a booking (`POST /api/bookings/:id/cancel`) and rendering "Cancel" controls in the SPA. | Verify authenticated user ID matches the booking's owner user ID before proceeding. | Reject the request (authorization error); booking remains unchanged and seats are not altered. | **EXPLICIT** | Assessment, p. 1–2 |
| **BR-08** | Cancellation Before Event Start | A booking can only be cancelled before the event starts. | Cancelling a booking (`POST /api/bookings/:id/cancel`) and rendering the "Cancel" button in "My Bookings". | Verify current time in IST (`Asia/Kolkata`, **USER-APPROVED DECISION #7**) is before the event's start date and time; hide/omit the "Cancel" button once the event has started. | Reject cancellation with a clear error; booking stays in its existing state and seats are not altered. | **EXPLICIT** *(Timezone: USER-APPROVED DECISION #7)* | Assessment, p. 2 |
| **BR-09** | Cancellation State & Seat Return | Cancelling a valid booking marks its status as `cancelled`, preserves the booking record, and returns its tickets to the event's `seats available`. | Every valid cancellation (`POST /api/bookings/:id/cancel`). | Update booking status to `cancelled` (retaining the record for history, **USER-APPROVED DECISION #12**) and atomically increment the event's `seats available` by the booking's ticket count. | If cancellation fails validation, status and seat counts must remain unchanged. | **EXPLICIT** *(Record retention & atomic restore: USER-APPROVED DECISION #9, #12)* | Assessment, p. 2 |
| **BR-10** | Single Cancellation (No Double Cancel) | A booking cannot be cancelled twice. | Cancelling a booking (`POST /api/bookings/:id/cancel`) and rendering the "Cancel" button in "My Bookings". | Check booking status is `confirmed` (not already `cancelled`) before allowing cancellation; do not show "Cancel" on already cancelled bookings. | Reject the second cancellation attempt with a clear error; do not return seats a second time. | **EXPLICIT** | Assessment, p. 2 |
| **BR-11** | Upcoming Events Listing Scope | The events listing endpoint and homepage dashboard display upcoming active events. | Listing events (`GET /api/events`), searching (`GET /api/events/search`), and viewing the dashboard/homepage. | Filter out past events (using IST `Asia/Kolkata`, **USER-APPROVED DECISION #7**) and soft-deleted events (**USER-APPROVED DECISION #4, #6**). | Past and soft-deleted events are excluded from upcoming listings and search results. | **EXPLICIT** *(Timezone & soft-delete: USER-APPROVED DECISION #4, #6, #7)* | Assessment, p. 1–2 |
| **BR-12** | Soft Deletion & Booking History Integrity | Deleting an event marks it soft-deleted rather than removing existing booking history. | Admin deleting an event (`DELETE /api/events/:id`), listing/searching events, and booking tickets. | Exclude soft-deleted events from listings and search, reject new bookings on them, and preserve existing booking records in `"My Bookings"`. | New bookings against soft-deleted events are rejected with a clear error. | **USER-APPROVED DECISION** *(Decision #4)* | Product Decision #4 |
| **BR-13** | Add-Seats Validation & Eligibility | Added seats must be a positive whole number; seats cannot be added to soft-deleted or already-started events. | Admin adding seats (`POST /api/events/:id/add-seats`). | Validate `seats` is an integer `>= 1` and verify event is not soft-deleted and has not already started (in IST `Asia/Kolkata`). | Reject invalid seat counts or ineligible events with a standardized error; `seats available` remains unchanged. | **USER-APPROVED DECISION** *(Decisions #7, #8)* | Product Decisions #7, #8 |

---

## C. Non-Functional Requirements

The table below strictly separates **EXPLICIT** requirements documented in the official PDFs from **RECOMMENDED** engineering practices and **OPTIONAL** enhancements.

### 1. Reliability

| ID | Requirement / Practice | Classification | Source Citation / Rationale |
| :--- | :--- | :--- | :--- |
| **NFR-REL-01** | Persistent database storage required (in-memory database is not sufficient). | **EXPLICIT** | Assessment, p. 1 |
| **NFR-REL-02** | Seat availability and booking records must remain consistent on invalid requests or duplicate cancellation attempts (no partial updates). | **EXPLICIT** | Assessment, p. 2 |
| **NFR-REL-03** | Build reliable, sustainable solutions with predictable results. | **EXPLICIT** | JD, p. 1–2 |
| **NFR-REL-04** | Wrap booking and cancellation seat-count updates in database transactions with atomic seat updates to prevent overselling and partial updates under concurrent requests. | **RECOMMENDED** *(Adopted via USER-APPROVED DECISION #9)* | Engineering best practice for transactional integrity. |
| **NFR-REL-05** | Consistent global error handling using a standardized JSON error structure containing `success`, `message`, and `error.code`. | **RECOMMENDED** *(Adopted via USER-APPROVED DECISION #10)* | Supports "rejected with a clear error" (Assessment, p. 2). |

### 2. Security

| ID | Requirement / Practice | Classification | Source Citation / Rationale |
| :--- | :--- | :--- | :--- |
| **NFR-SEC-01** | Token-based authentication (e.g., JWT) to secure protected API endpoints. | **EXPLICIT** | Assessment, p. 1 |
| **NFR-SEC-02** | Admin-only role checks on privileged endpoints (`POST/PUT/DELETE /api/events`, `POST /api/events/:id/add-seats`) and owner-only checks on bookings. | **EXPLICIT** | Assessment, p. 1–2 |
| **NFR-SEC-03** | Plagiarism is strictly forbidden; AI chat logs may redact credentials, personal information, and local file paths. | **EXPLICIT** | Assessment, p. 3–4 |
| **NFR-SEC-04** | Hash user passwords using a strong one-way hashing algorithm (e.g., bcrypt/argon2) before storage; never store plaintext passwords. | **RECOMMENDED** | Standard authentication security practice. |
| **NFR-SEC-05** | Store JWT signing secrets and database credentials in environment variables, excluded from Git via `.gitignore`. | **RECOMMENDED** | Standard secret-management practice. |
| **NFR-SEC-06** | Validate and sanitize all incoming request payloads, configure CORS explicitly, and enforce token expiration. | **RECOMMENDED** | Standard REST API security hardening. |

### 3. Maintainability

| ID | Requirement / Practice | Classification | Source Citation / Rationale |
| :--- | :--- | :--- | :--- |
| **NFR-MNT-01** | Write clean, readable, and maintainable code following SOLID principles and software design best practices. | **EXPLICIT** | Assessment, p. 2; FAQ, p. 1 |
| **NFR-MNT-02** | Code must be well-documented with meaningful comments and clear naming conventions. | **EXPLICIT** | Assessment, p. 2 |
| **NFR-MNT-03** | Clear folder structure and well-organized code. | **EXPLICIT** | FAQ, p. 1 |
| **NFR-MNT-04** | Maintain a comprehensive `README.md` with clear project explanation and local setup/run instructions for both backend and frontend. | **EXPLICIT** | Assessment, p. 3 |
| **NFR-MNT-05** | Separate concerns cleanly across layers (e.g., routing/controllers, domain/services, persistence/repositories) and keep configuration externalized. | **RECOMMENDED** | Standard maintainable architecture practice. |

### 4. Performance

| ID | Requirement / Practice | Classification | Source Citation / Rationale |
| :--- | :--- | :--- | :--- |
| **NFR-PRF-01** | General awareness of complexity analysis and performance optimization is noted as a desirable candidate trait in the Job Description; **no explicit latency, throughput, or SLA targets are specified for the assessment**. | **EXPLICIT** (Context only) | JD, p. 3 |
| **NFR-PRF-02** | Index database columns used for uniqueness (`event_code`, user identifier) and search/filtering (`category`, `date_time`, `ticket_price`), and use efficient query filters. | **RECOMMENDED** | Standard database performance practice. |

### 5. Usability

| ID | Requirement / Practice | Classification | Source Citation / Rationale |
| :--- | :--- | :--- | :--- |
| **NFR-USB-01** | Modern React + Tailwind SPA that is visually appealing, responsive, and provides a great user experience. | **EXPLICIT** | Assessment, p. 2 |
| **NFR-USB-02** | Clear error feedback when business rules are violated; disabled "Book" button on sold-out/started events; "Cancel" button shown only on cancellable bookings. | **EXPLICIT** | Assessment, p. 2 |
| **NFR-USB-03** | Provide loading/empty states, accessible semantics (keyboard focus, form labels, ARIA attributes), and confirmation prompts for destructive actions (e.g., deleting events or cancelling bookings). | **RECOMMENDED** | Standard frontend UX and accessibility practice. |

### 6. Testing

| ID | Requirement / Practice | Classification | Source Citation / Rationale |
| :--- | :--- | :--- | :--- |
| **NFR-TST-01** | Follow Test-Driven Development (TDD): write tests before implementing functionality, demonstrating a clear **"Red-Green-Refactor"** pattern in commit history, especially for backend logic. | **EXPLICIT** | Assessment, p. 2; JD, p. 2 |
| **NFR-TST-02** | Aim for high test coverage with meaningful test cases. | **EXPLICIT** | Assessment, p. 2 |
| **NFR-TST-03** | Provide a test report showing the results of the test suite. | **EXPLICIT** | Assessment, p. 3 |
| **NFR-TST-04** | Include unit tests (business rules/services), API integration tests (endpoints, auth, DB persistence), and frontend component/UI tests, plus automated CI test execution. | **RECOMMENDED** | Supports TDD rigor; CI/CD is noted as "good to have" in FAQ, p. 1. |

### 7. Code Quality & Process

| ID | Requirement / Practice | Classification | Source Citation / Rationale |
| :--- | :--- | :--- | :--- |
| **NFR-QLT-01** | Produce self-explanatory, clean code with predictable results, following SOLID principles. | **EXPLICIT** | Assessment, p. 2; JD, p. 2 |
| **NFR-QLT-02** | Commit changes frequently with clear, descriptive messages that narrate the development journey (including AI co-author trailers where applicable). | **EXPLICIT** | Assessment, p. 3 |
| **NFR-QLT-03** | Use static typing, linters, and code formatters consistently across backend and frontend. | **RECOMMENDED** | Standard clean-code enforcement practice. |
| **NFR-QLT-04** | Configure a CI/CD pipeline (e.g., running tests/linting automatically) and deploy a live application. | **OPTIONAL** | FAQ, p. 1 ("good to have"); Assessment, p. 4 ("Optional, Brownie Points"). |

---

## D. User Roles and Permissions

Only **two authenticated roles** are explicitly defined in the Assessment (`Assessment, p. 1–2`), plus the pre-authentication state for registration and login. No additional roles are invented.

| Role / State | Permitted Actions | Restricted / Disallowed Actions | Source Citation |
| :--- | :--- | :--- | :--- |
| **Unauthenticated Visitor** *(Pre-login state)* | • Register (`POST /api/auth/register` / Registration form; cannot assign Admin role)<br>• Log in (`POST /api/auth/login` / Login form) | • Cannot view or search protected events (`GET /api/events`, `GET /api/events/search` return `401`)<br>• Cannot book tickets, view bookings, cancel bookings, or perform Admin actions | Assessment, p. 1–2; Product Decision #2 |
| **Standard User** *(Authenticated non-admin user)* | • View upcoming events (`GET /api/events` / Dashboard)<br>• Search & filter events (`GET /api/events/search`)<br>• Book tickets for upcoming active events (`POST /api/events/:id/book`)<br>• View own bookings newest-first (`GET /api/bookings/me` / "My Bookings" page)<br>• Cancel own bookings before event start (`POST /api/bookings/:id/cancel`) | • Cannot add, update, or delete events<br>• Cannot add seats to events<br>• Cannot view or cancel another user's bookings | Assessment, p. 1–2; Product Decision #11 |
| **Admin User** *(Authenticated user with Admin privilege; provisioned via idempotent DB seed using env credentials)* | • Add a new event (`POST /api/events` / Admin UI)<br>• Update an event partially (`PUT /api/events/:id` / Admin UI)<br>• Soft-delete an event (`DELETE /api/events/:id` / Admin UI)<br>• Add seats to an active upcoming event (`POST /api/events/:id/add-seats` / Admin UI)<br>• Perform all Standard User actions (browse, search, book tickets, view own bookings, cancel own bookings) (**USER-APPROVED DECISION #3**) | • Cannot cancel another user's booking (Assessment specifies `only the user who made it` for `POST /api/bookings/:id/cancel`)<br>• Cannot self-register as Admin via public registration (**USER-APPROVED DECISION #2**) | Assessment, p. 1–2; Product Decisions #2, #3, #4, #5, #8 |

---

## E. API Requirements

The following **11 endpoints** are extracted verbatim from `Event Ticket Booking System Incubyte Assessment.pdf` (Page 1). No additional endpoints are designed here.

| # | HTTP Method | Endpoint | Purpose | Required Authorization | Expected Request Information | Classification | Source Citation |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `POST` | `/api/auth/register` | Register a new user account. | Public (No auth token required) | Registration credentials/details *(exact fields not specified; see Open Question #3)*. | **EXPLICIT** | Assessment, p. 1 |
| 2 | `POST` | `/api/auth/login` | Authenticate an existing user and return an auth token. | Public (No auth token required) | Login credentials *(exact fields not specified; see Open Question #3)*. | **EXPLICIT** | Assessment, p. 1 |
| 3 | `POST` | `/api/events` | Add a new event. | Protected — Authenticated **Admin only** | Event details: `event code`, `name`, `venue`, `category`, `date and time`, `ticket price`, `number of seats available` (`unique ID` assigned). | **EXPLICIT** | Assessment, p. 1 |
| 4 | `GET` | `/api/events` | View a list of all upcoming active (non-soft-deleted) events. | **Protected — Authenticated user** (`user` or `admin`) per `Events (Protected)` (`Assessment, p. 1`) | None specified. | **EXPLICIT** *(Soft-delete filter: USER-APPROVED DECISION #4)* | Assessment, p. 1 |
| 5 | `GET` | `/api/events/search` | Search for active (non-soft-deleted) events using `AND` logic across supplied filters (`name`/`venue` case-insensitive partial match). | **Protected — Authenticated user** (`user` or `admin`) per `Events (Protected)` (`Assessment, p. 1`) | Query parameters: `name`, `venue`, `category`, optional `startDate`/`endDate`, `minPrice`/`maxPrice`. | **EXPLICIT** *(Search semantics & soft-delete: USER-APPROVED DECISION #4, #6)* | Assessment, p. 1 |
| 6 | `PUT` | `/api/events/:id` | Partially update an event's details (`seatsAvailable` excluded; omitted fields unchanged; resulting event validated). | Protected — Authenticated **Admin only** | Path parameter `:id`; partial event fields (**USER-APPROVED DECISION #5**). | **EXPLICIT** *(Partial update: USER-APPROVED DECISION #5)* | Assessment, p. 1 |
| 7 | `DELETE` | `/api/events/:id` | Soft-delete an event (hidden from listings/search; no new bookings; existing booking history preserved). | Protected — Authenticated **Admin only** | Path parameter `:id`. | **EXPLICIT** *(Soft delete: USER-APPROVED DECISION #4)* | Assessment, p. 1 |
| 8 | `POST` | `/api/events/:id/book` | Book tickets for an active upcoming event and atomically decrease `seats available` inside a DB transaction. | Protected — Authenticated user (Standard or Admin per **USER-APPROVED DECISION #3**) | Path parameter `:id`; JSON body with number of tickets, e.g., `{ "tickets": 2 }`. | **EXPLICIT** *(Concurrency & Admin booking: USER-APPROVED DECISION #3, #9)* | Assessment, p. 1 |
| 9 | `POST` | `/api/events/:id/add-seats` | Add positive whole-number seats to an active, non-started event. | Protected — Authenticated **Admin only** | Path parameter `:id`; JSON body with positive whole seat count, e.g., `{ "seats": 50 }` (**USER-APPROVED DECISION #8**). | **EXPLICIT** *(Validation guards: USER-APPROVED DECISION #8)* | Assessment, p. 1 |
| 10 | `GET` | `/api/bookings/me` | View the logged-in user's bookings in newest-first order (including `cancelled` and soft-deleted event bookings). | Protected — Authenticated user (own bookings) | Authenticated user identity (via auth token). | **EXPLICIT** *(Ordering & retention: USER-APPROVED DECISION #4, #11, #12)* | Assessment, p. 1 |
| 11 | `POST` | `/api/bookings/:id/cancel` | Cancel a booking (only by the user who made it), preserving the record, restoring seats, and rejecting repeats. | Protected — Authenticated user (booking owner only) | Path parameter `:id`. | **EXPLICIT** *(Retention & idempotency: USER-APPROVED DECISION #12)* | Assessment, p. 1–2 |

---

## F. Assessment Deliverables Checklist

| Category | Deliverable / Requirement | Requirement Level | Classification | Source Citation |
| :--- | :--- | :--- | :--- | :--- |
| **Application** | Full-stack application: RESTful Backend API (Node.js/TS, Python, or Ruby) + Persistent Database (no in-memory DB) + React/Tailwind/HTML5/CSS3 SPA. | **Mandatory** | **EXPLICIT** | Assessment, p. 1–2 |
| **Testing** | Comprehensive test suite built with TDD ("Red-Green-Refactor" visible in commit history, especially for backend logic) aiming for high, meaningful coverage. | **Mandatory** | **EXPLICIT** | Assessment, p. 2 |
| **Test Report** | A test report showing the results of the test suite. | **Mandatory** | **EXPLICIT** | Assessment, p. 3 |
| **Git Repository** | A **fresh** Git repository started for this kata (first commit dated after receiving the assessment; reusing/adapting older katas like Sweet Shop or Car Dealership results in rejection). Frequent, descriptive commits narrating the development journey. | **Mandatory** | **EXPLICIT** | Assessment, p. 3–4 |
| **README** | Comprehensive `README.md` containing: (1) clear explanation of the project, (2) detailed local setup & run instructions for both backend and frontend, (3) screenshots of the final application in action, and (4) mandatory `"My AI Usage"` section. | **Mandatory** | **EXPLICIT** | Assessment, p. 3 |
| **Screenshots** | Screenshots of the final application in action (embedded/included in `README.md`). | **Mandatory** | **EXPLICIT** | Assessment, p. 3 |
| **AI Usage Documentation** | Commit co-authorship trailers on every AI-assisted commit + `"My AI Usage"` section in `README.md` + readiness for interview discussion. | **Mandatory** | **EXPLICIT** | Assessment, p. 3 |
| **AI Conversation Preservation** | `prompts/` folder at repository root containing unmodified, complete raw chat histories (`.md`, `.json`, `.jsonl`, `.txt`, or public share links) for **every** AI session used. | **Mandatory** | **EXPLICIT** | Assessment, p. 3–4 |
| **Submission Format** | Submit via either **Option 1**: Public GitHub repository link, OR **Option 2**: Git bundle file created with `git bundle create <your-full-name>.bundle --all`, verified with `git bundle verify <your-full-name>.bundle`, and uploaded at the upload link. | **Mandatory** | **EXPLICIT** | Assessment, p. 3–4 |
| **Submission Deadline** | Deadline stated in FAQ: **13th December, 10 PM** (ensure all work is committed before bundling/submitting). | **Mandatory** | **EXPLICIT** | FAQ, p. 1 |
| **Live Deployment** | Link to the deployed, live application on a platform like Vercel, Netlify, Heroku, or AWS. | **Optional** *(Brownie Points)* | **OPTIONAL** | Assessment, p. 4; FAQ, p. 1 |
| **CI/CD Pipeline** | Automated CI/CD pipeline to help the submission stand out. | **Optional** *(Good to have)* | **OPTIONAL** | FAQ, p. 1 |

---

## G. AI Usage Requirements

The Assessment (`p. 3–4`) establishes strict transparency and authenticity rules for AI-assisted development:

### 1. Git Commit Co-Authorship (`EXPLICIT`, Assessment, p. 3)
- **When required**: For **every commit** where an AI tool was used (for generating boilerplate, writing tests, debugging, etc.).
- **Exact Format**: At the end of the commit message, add **two empty lines**, followed by the `Co-authored-by` trailer:

```text
git commit -m "feat: Implement user registration endpoint

Used an AI assistant to generate the initial boilerplate for the
controller and service, then manually added validation logic.


Co-authored-by: AI Tool Name <AI@users.noreply.github.com>"
```

### 2. `README.md` — `"My AI Usage"` Section (`EXPLICIT`, Assessment, p. 3)
Your `README.md` must include a detailed section titled **`"My AI Usage"`** describing:
1. **Which AI tools** you used (e.g., GitHub Copilot, ChatGPT, Gemini, etc.).
2. **How you used them** (e.g., brainstorming API endpoint structures, generating unit tests for the service layer).
3. **Your reflection** on how AI impacted your workflow.

### 3. Conversation Preservation — `prompts/` Folder (`EXPLICIT`, Assessment, p. 3–4)
- **Location**: A `prompts/` folder at the **root** of the repository.
- **Content**: Every AI conversation/session used on this assessment.
- **Format**: Exactly as your tool exports or saves it (e.g., `.md`, `.json`, `.jsonl`, or `.txt` files), or as public share links.
- **No Editing/Summarization Rule**: **Do not summarise, edit, or convert** the chat history; summarised or edited history **may lead to immediate rejection**.
- **Permitted Redactions**: You may redact **credentials, personal information, and local file paths**.
- **Fallback**: If a tool cannot export or store its history, paste a complete copy of each conversation into a file in `prompts/` and name the tool.

### 4. Plagiarism & Interview Expectations (`EXPLICIT`, Assessment, p. 3–4; JD, p. 2–3; FAQ, p. 2)
- **No Plagiarism**: Submitting code copied from other repositories or developers results in **immediate rejection**.
- **Interview Readiness**: Be prepared to discuss your AI usage in detail during the interview, demonstrating effective and responsible use—understanding *why* code is written a certain way and *why* one approach was chosen over another, using AI within a disciplined TDD workflow where speed and quality go together rather than being traded off.

---

## H. Evaluation Expectations (From FAQ & Job Description)

### Extracted Expectations

1. **The "HOW" Matters as Much as the "WHAT"** (`FAQ, p. 1`; `JD, p. 1`):
   - Submissions are reviewed closely by Incubyte developers supported by internal tools.
   - Code dumping or copy-pasting is easy to detect and viewed negatively.
2. **Software Craftsmanship & Extreme Programming (XP) Discipline** (`JD, p. 1–2`; `FAQ, p. 1`):
   - Core values: *Quality with Pragmatism*, *Extreme Ownership*, *Proactive Collaboration*, *Pursuit of Mastery*, *Effective Feedback*, *Client Success*.
   - Engineering practices valued: *Write Tests First (TDD)*, *Clean Code* (self-explanatory, predictable results), *SOLID principles*, *clear folder structure*, *well-organized code*, *frequent small releases/commits*, and *full-stack ownership*.
3. **Standout Differentiators** (`FAQ, p. 1`; `Assessment, p. 4`):
   - A live deployment and a CI/CD pipeline are explicitly noted as good-to-have differentiators.
4. **Technical & Craft Interview Focus** (`FAQ, p. 1–2`):
   - No dedicated DSA round by default (unless the candidate asks for it or shows strength in it); interviews focus on projects, resume, and fundamentals.
   - The **Craft Round** evaluates thought process: *how you approach a problem*, *what questions you ask about a requirement*, and *how much you care about what you build*.
   - In the AI coding era, Incubyte evaluates *human judgment*: understanding why code is structured a certain way, why one option is chosen over another, thinking with a product mindset, and staying pragmatic. Challenging assumptions constructively when a better approach exists is encouraged.

### Implications for Our Development Approach
- **Explicit Requirement Questioning**: Documenting ambiguities before coding directly aligns with what the Craft Round values ("what questions you ask about a requirement").
- **Visible TDD Commit Discipline**: Commit history must visibly follow `Red -> Green -> Refactor` cycles, especially for backend domain logic and business rules, rather than committing large code dumps.
- **Architectural Clarity & SOLID Design**: Organize backend and frontend with clean, modular separation of concerns and readable naming so reviewers immediately see deliberate engineering rather than boilerplate dumping.
- **Decision Traceability**: Maintain clear rationale for technology and design choices (to be captured in Stage 1.2+) so every design choice can be explained and defended in technical and craft interviews.

---

## Architecture and Product Decisions

The following decisions were finalized during Stage 1 to resolve all requirement ambiguities discovered in the assessment PDFs. Each decision is explicitly distinguished from Incubyte's explicit assessment requirements.

### Recorded Decisions Table

| # | Area | Final Decision | Rationale | Classification | Impacted IDs |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Event browsing** | **Protected event browsing**: `GET /api/events` and `GET /api/events/search` require JWT authentication (`401` if unauthenticated). Both Standard Users and Admins can access them. | Strictly aligns with the assessment's **`Events (Protected)`** heading (`Assessment, p. 1`) and removes any compliance deviation. | **Explicit Assessment Requirement** *(Updated from earlier public-browsing draft)* | FR-10, FR-11, API #4, API #5 |
| **2** | **Admin provisioning** | Create the initial Admin through a repeatable database seed script using environment-provided credentials (no duplicate Admin accounts on re-run). Public registration (`POST /api/auth/register`) cannot assign the Admin role. | Prevents privilege escalation via public registration while ensuring reproducible local and test environments. | **User-Approved Product Decision** + **Recommended Engineering Implementation** | FR-01, FR-04, NFR-SEC-02, NFR-SEC-05 |
| **3** | **Admin booking** | Admins can also book tickets and use normal customer booking functionality. | Avoids forcing Admin users to maintain separate Standard User accounts to test or use customer booking and cancellation flows. | **User-Approved Product Decision** | FR-04, FR-12, FR-16, FR-17, API #8, API #10, API #11 |
| **4** | **Event deletion** | Soft deletion. Deleted events disappear from listings and search, cannot receive new bookings, and retain existing booking history. | Preserves referential integrity and user `"My Bookings"` history without losing historical booking records or breaking foreign keys. | **User-Approved Product Decision** | FR-09, FR-10, FR-11, FR-12, FR-17, BR-11, BR-12, API #7 |
| **5** | **Event updates** | Partial updates on `PUT /api/events/:id`. Only supplied fields are modified; omitted fields remain unchanged. Validate the resulting event before saving. | Improves API usability for Admin edits while ensuring full domain invariants (e.g., unique `event code`, valid price/date) are enforced on the merged state. | **User-Approved Product Decision** | FR-08, BR-02, API #6 |
| **6** | **Event search** | Search by `name`, `venue`, and `category`, with optional filters (`date range`, `price range`). Exclude soft-deleted events. | Supports core discovery workflows with flexible optional criteria while keeping deleted events hidden. | **User-Approved Product Decision** *(Aligned with EXPLICIT FR-11)* | FR-11, BR-11, BR-12, API #5 |
| **7** | **Timezone** | Use IST (`Asia/Kolkata`) consistently for event dates, times, and related business-rule validation. | Eliminates client-server timezone ambiguity when evaluating past events, `"already started"` UI states, and cancellation deadlines. | **User-Approved Product Decision** | FR-13, BR-05, BR-08, BR-11, BR-13 |
| **8** | **Adding seats** | Accept only positive whole numbers (`>= 1`). Reject additions to soft-deleted or already-started events. | Prevents invalid/negative seat mutations and ensures capacity cannot be added to inactive or past events. | **User-Approved Product Decision** | FR-15, BR-13, API #9 |
| **9** | **Booking concurrency** | Use database transactions and atomic seat updates to prevent overselling and partial updates. | Guarantees seat inventory integrity (`seats_available >= 0`) under simultaneous booking or cancellation requests. | **Recommended Engineering Implementation** *(Adopted as User-Approved Decision)* | FR-12, BR-03, BR-04, BR-09, NFR-REL-02, NFR-REL-04 |
| **10** | **API errors** | Use a standardized error response containing `success`, `message`, and an `error.code`. | Ensures predictable, machine- and human-readable error handling across backend tests and frontend UI feedback. | **Recommended Engineering Implementation** *(Adopted as User-Approved Decision)* | NFR-REL-05, NFR-USB-02 |
| **11** | **Booking ordering** | Display `"My Bookings"` in newest-first order. | Surfaces the user's most recent bookings immediately at the top of their booking history. | **User-Approved Product Decision** | FR-17, API #10 |
| **12** | **Cancellation history** | Preserve cancelled booking records. Change status to `cancelled`, restore seats, retain history, and reject repeated cancellation attempts. | Aligns with auditability and booking history requirements while reinforcing explicit single-cancellation and seat-restoration rules. | **Explicit Assessment Requirement** *(FR-16, BR-09, BR-10)* + **User-Approved Product Decision** | FR-16, FR-17, BR-09, BR-10, API #10, API #11 |

### Accepted Stage 1 Engineering Recommendations (Finalized)
1. **Authentication Contract**: `POST /api/auth/register` uses `name`, `email`, `password` (minimum 8 characters); `POST /api/auth/login` uses `email` and `password`.
2. **Event Validation**: `category` enum (`concert`, `conference`, `sports`, `theatre`, `other`); `ticketPrice >= 0` (free events allowed); `seatsAvailable >= 1` on creation; event creation requires a future `dateTime` (IST).
3. **Event Updates (`PUT /api/events/:id`)**: Exclude `seatsAvailable` from `PUT`; inventory changes must use `POST /api/events/:id/add-seats`.
4. **Search Semantics**: Apply `AND` logic across supplied filters; `name` and `venue` support case-insensitive partial matching.
5. **Time Boundary**: `now >= event.dateTime` (in `Asia/Kolkata`) means the event has started.
6. **Testing Tools**: Use **Vitest**, **Supertest**, and **`mongodb-memory-server`** with **`MongoMemoryReplSet`**.

---

## Assumptions, Dependencies & Constraints

### Assumptions
- **Primary Authority**: `Event Ticket Booking System Incubyte Assessment.pdf` remains the primary authority for all mandatory application, TDD, AI usage, and submission requirements.
- **No Unapproved Scope Expansion**: The 12 product decisions clarify ambiguities within the existing assessment scope; no unrequested features (e.g., payments, email notifications, ticket PDFs) are added.
- **MongoDB Replica Set Availability**: Multi-document transactions (`Decision #9`) require MongoDB to run as a replica set (single-node replica set locally / in CI, or MongoDB Atlas in deployment).

### Dependencies
- **Runtime & Platform**: Node.js LTS, npm, MongoDB (local replica set or Atlas), and modern browser support for React SPA.
- **Submission Dependencies**: Fresh Git repository initialized after assessment receipt; `prompts/` raw chat log exports; test runner report generation.

### Constraints
- **Stack Constraint**: MERN stack (MongoDB, Express.js, React, Node.js, JavaScript, Tailwind CSS) in a modular monolithic architecture.
- **Strict Process Constraints**: Fresh Git repository (first commit after assessment receipt), visible TDD `Red-Green-Refactor` history, `Co-authored-by` trailers with two leading empty lines on AI-assisted commits, and unedited raw chat logs in `prompts/`.

---

## Measurable Acceptance Criteria

| Area | Acceptance Criteria | Linked IDs |
| :--- | :--- | :--- |
| **Auth & Roles** | Users can register (`201`) and log in (`200`) to receive a JWT; public registration always assigns `user` role; seeded Admin logs in via env-configured credentials; protected routes return `401` without valid JWT and `403` for non-Admin access on Admin routes. | FR-01..FR-05, Decision #2, #3 |
| **Event CRUD & Soft Delete** | Admins can create (`201`, requiring `seatsAvailable >= 1`, `ticketPrice >= 0`, `category` enum, future `dateTime` in IST), partially update (`200`, excluding `seatsAvailable`), and soft-delete (`200`) events; duplicate `eventCode` returns `409`; soft-deleted events are excluded from `GET /api/events`, `GET /api/events/search`, and rejected on booking/add-seats (`404`), while booking history retains event info. | FR-06..FR-11, BR-02, BR-12, Decision #4, #5 |
| **Discovery & Search** | `GET /api/events` and `GET /api/events/search` require valid JWT (`401` if unauthenticated); `GET /api/events` returns upcoming active events; `GET /api/events/search` applies `AND` logic across supplied filters (`name`/`venue` case-insensitive partial match, `category`, optional `date range` and `price range`), excluding soft-deleted events. | FR-10, FR-11, BR-11, Decision #1, #6 |
| **Booking & Concurrency** | Booking validates integer `tickets >= 1`, `tickets <= seatsAvailable`, active non-started event in `Asia/Kolkata`, atomically decrements `seatsAvailable` in a DB transaction, and stores `totalPrice = ticketPrice * tickets` + `confirmed` status; concurrent requests for last seats never produce `seatsAvailable < 0`. | FR-12..FR-14, BR-03..BR-06, Decision #7, #9 |
| **Seat Addition** | `POST /api/events/:id/add-seats` accepts integer `seats >= 1` only; rejects non-positive/fractional values (`400`) and soft-deleted or already-started events (`400`/`409`). | FR-15, BR-13, Decision #8 |
| **Cancellation & History** | `GET /api/bookings/me` returns user's bookings newest-first; `POST /api/bookings/:id/cancel` succeeds only for owner, before event start (`Asia/Kolkata`), and on `confirmed` bookings; sets status `cancelled`, restores seats atomically, preserves record, and rejects duplicate cancellation (`409`/`400`). | FR-16..FR-18, BR-07..BR-10, Decision #11, #12 |
| **Error Format & UI** | All API errors return `{ success: false, message, error: { code } }`; SPA disables `"Book"` when sold out or started and shows `"Cancel"` only on cancellable bookings. | FR-13, FR-18, NFR-REL-05, NFR-USB-02, Decision #10 |

---

## Open Questions and Requirement Ambiguities (All Resolved)

All 12 ambiguities identified during Stage 1 discovery have been resolved through the 12 finalized decisions and the 6 accepted Stage 1 engineering recommendations:

### 1. Public vs. Protected Access for `GET /api/events` and `GET /api/events/search` — **RESOLVED (Aligned with Assessment)**
- **Resolution**: Both endpoints require JWT authentication (`401` if unauthenticated), strictly matching `Events (Protected)` on `Assessment, p. 1`. Standard Users and Admins can access them.

### 2. Admin Account Provisioning & Dual-Role Capabilities — **RESOLVED (Decisions #2, #3)**
- **Resolution**: Initial Admin is created via an idempotent database seed script using environment-provided credentials; public registration cannot assign Admin (`Decision #2`). Admins can also book and cancel tickets like Standard Users (`Decision #3`).

### 3. Registration & Login Request/Response Contracts — **RESOLVED (Accepted Recommendation #1)**
- **Resolution**: `POST /api/auth/register` uses `name`, `email`, `password` (min 8 chars); `POST /api/auth/login` uses `email` and `password`. Both return JWT + user summary (`id`, `name`, `email`, `role`).

### 4. Event Field Constraints, Categories, and Seat Capacity Model — **RESOLVED (Accepted Recommendation #2)**
- **Resolution**: `category` uses enum `['concert', 'conference', 'sports', 'theatre', 'other']`; `ticketPrice >= 0` (free events allowed); `seatsAvailable >= 1` on creation; event creation requires a future `dateTime` in IST.

### 5. Event Deletion (`DELETE /api/events/:id`) Behaviour When Bookings Exist — **RESOLVED (Decision #4)**
- **Resolution**: Soft deletion. Deleted events disappear from listings and search, cannot receive new bookings, and retain existing booking history.

### 6. Event Update (`PUT /api/events/:id`) Semantics — **RESOLVED (Decision #5 + Accepted Recommendation #3)**
- **Resolution**: `PUT /api/events/:id` performs partial updates (only supplied fields modified; omitted fields unchanged; resulting event validated before saving). `seatsAvailable` is excluded from `PUT`; inventory changes must use `POST /api/events/:id/add-seats`.

### 7. Search & Filtering Semantics (`GET /api/events/search`) — **RESOLVED (Decisions #4, #6 + Accepted Recommendation #4)**
- **Resolution**: Searches active (non-soft-deleted) events by `name`, `venue`, and `category` with optional `date range` and `price range` filters (`startDate`, `endDate`, `minPrice`, `maxPrice`), applying `AND` logic across supplied filters and case-insensitive partial matching on `name` and `venue`.

### 8. Exact Time Boundary & Timezone Handling for Event Start — **RESOLVED (Decision #7 + Accepted Recommendation #5)**
- **Resolution**: IST (`Asia/Kolkata`) is used consistently; `now >= event.dateTime` means the event has started.

### 9. `add-seats` Validation & Edge Cases (`POST /api/events/:id/add-seats`) — **RESOLVED (Decision #8)**
- **Resolution**: Accept only positive whole numbers (`>= 1`); reject additions to soft-deleted or already-started events (`now >= event.dateTime` in `Asia/Kolkata`).

### 10. Backend & Database Technology Stack Selection — **RESOLVED (MERN Stack + Vitest/Supertest/MongoMemoryReplSet)**
- **Resolution**: MongoDB, Express.js, React, Node.js (JavaScript), and Tailwind CSS in a modular monolithic architecture; backend testing uses Vitest, Supertest, and `mongodb-memory-server` with `MongoMemoryReplSet`.

### 11. Concurrency Strategy for Simultaneous Ticket Bookings — **RESOLVED (Decision #9)**
- **Resolution**: Use MongoDB multi-document transactions and atomic conditional seat updates (`$inc` with `seatsAvailable >= tickets`) to prevent overselling and partial updates.

### 12. API Error Format, HTTP Status Codes & Booking History Sort/Scope — **RESOLVED (Decisions #10, #11, #12)**
- **Resolution**: Standardized error response containing `success`, `message`, and `error.code` (`api-contracts.md` error catalog); `"My Bookings"` ordered newest-first (`Decision #11`); cancelled booking records preserved (`Decision #12`).

---

## Summary of Counts & Assessment Compliance / Implementation Risks

### Requirement Summary Counts
- **Explicit Functional Requirements:** 18 (`FR-01` through `FR-18`) + 3 explicit technology stack/database constraints
- **Business Rules:** 13 total — 11 **EXPLICIT** (`BR-01`–`BR-11`) + 2 **USER-APPROVED DECISIONS** (`BR-12`, `BR-13`)
- **Non-Functional Expectations:** 18 explicit expectations across Reliability, Security, Maintainability, Performance (context), Usability, Testing, and Code Quality; 10 engineering recommendations (including adopted Decisions #9 and #10); 1 optional enhancement (`NFR-QLT-04`)
- **Architecture & Product Decisions Recorded:** 12 finalized decisions + 6 accepted Stage 1 engineering recommendations
- **Explicit API Endpoints:** 11 endpoints (2 Auth, 5 Events, 4 Bookings) — all `Events` and `Bookings` endpoints protected by JWT
- **Explicit User Roles:** 2 authenticated roles (`Standard User`, `Admin User`) + pre-auth visitor state
- **Mandatory Deliverables:** 10 mandatory deliverable items (plus 2 optional: Live Deployment & CI/CD)
- **Ambiguity Resolution Status:** All 12 ambiguities **resolved** (0 unresolved)

### Assessment Compliance & Potential Implementation Risks
1. **Race Conditions / Overselling Tickets**: Concurrent `POST /api/events/:id/book` calls must be protected by MongoDB replica-set transactions and atomic conditional updates (Decision #9) so `seatsAvailable` never drops below zero.
2. **TDD Process Compliance Risk**: Implementing features before tests—or squashing commits—breaks the explicit `"Red-Green-Refactor"` commit history expectation (`Assessment, p. 2`).
3. **AI Provenance & Rejection Risks**: Missing `Co-authored-by` trailers (with two leading empty lines), missing `"My AI Usage"` in `README.md`, or editing/summarizing chat logs in `prompts/` can lead to immediate rejection (`Assessment, p. 3–4`).
4. **IST (`Asia/Kolkata`) Timezone Consistency**: Both backend validation and frontend `"Book"` / `"Cancel"` button states must consistently evaluate `now >= event.dateTime` in IST (`Asia/Kolkata`, Decision #7) regardless of server or browser system timezone.
5. **Soft-Delete Filtering Consistency**: Every active/booking query (`GET /api/events`, `GET /api/events/search`, `POST /api/events/:id/book`, `POST /api/events/:id/add-seats`) must filter out soft-deleted events, while `GET /api/bookings/me` must continue to join/display soft-deleted event details for historical bookings.
6. **Repository Freshness Risk**: Reusing or initializing from an older repo/commit history before assessment receipt violates the `"Fresh submission"` rule (`Assessment, p. 4`).
