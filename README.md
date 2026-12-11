# Incubyte Event Ticket Booking System

A full-stack **Event Ticket Booking System** built for the Incubyte Software Craftsperson Apprentice TDD Kata, emphasizing clean modular architecture, Test-Driven Development (`Red -> Green -> Refactor`), SOLID principles, and transparent AI-assisted engineering.

> **Current Project Status:** Stage 1 (Discovery, Requirements & Architecture) Complete. Application implementation begins in Stage 2 following user approval.

---

## Project Overview

The system enables users to discover and search upcoming events, book tickets with concurrency-safe seat management, and manage their booking history, while allowing administrators to create, update, soft-delete, and add seats to events.

### Core Capabilities
- **Authentication & RBAC:** JWT-based authentication with `Standard User` and seeded `Admin User` roles.
- **Event Discovery & Search:** Protected (`JWT`) upcoming event listing and search/filtering (`AND` logic across filters; case-insensitive partial match on `name`/`venue`) by name, venue, category, date range, and price range (`Asia/Kolkata` / IST).
- **Concurrency-Safe Booking:** Transactional ticket booking with atomic seat decrements, price-at-booking snapshots, and overselling prevention.
- **Cancellation & History:** Owner-only booking cancellation before event start, restoring seats atomically while preserving `cancelled` records in newest-first `"My Bookings"` history.
- **Admin Management:** Create, partially update, soft-delete events, and add positive whole-number seats to active upcoming events.

---

## Selected Technology Stack

- **Database:** MongoDB (Mongoose ODM, replica-set transactions)
- **Backend:** Node.js + Express.js (JavaScript, Modular Monolith)
- **Frontend:** React + Tailwind CSS + HTML5 + CSS3 (SPA)
- **Testing (Planned):** Vitest, Supertest, `mongodb-memory-server` (`MongoMemoryReplSet`), React Testing Library, Playwright

---

## Architecture Summary

The application uses a **MERN Modular Monolith** architecture:
- **Backend (`backend/`)** separates HTTP routing, JWT/RBAC middleware, schema validation, pure domain services (`auth`, `events`, `bookings`), and Mongoose models, returning standardized `{ success, message, data / error: { code } }` responses.
- **Database (`MongoDB`)** models `users`, `events`, and `bookings` with unique indexes (`email`, `eventCode`), soft deletion (`isDeleted`), and multi-document ACID transactions (`ClientSession`) for booking and cancellation integrity.
- **Frontend (`frontend/`)** implements a React + Tailwind CSS SPA with `AuthContext`, a centralized API service layer, protected event discovery and customer booking views, and Admin management workflows.

### Stage 1 Documentation
- [Requirements Analysis](file:///d:/incubytes-project/docs/requirements/requirements-analysis.md)
- [System Architecture](file:///d:/incubytes-project/docs/architecture/system-architecture.md)
- [Database Design](file:///d:/incubytes-project/docs/architecture/database-design.md)
- [API Contracts](file:///d:/incubytes-project/docs/architecture/api-contracts.md)
- [Folder Structure](file:///d:/incubytes-project/docs/architecture/folder-structure.md)
- [Architecture Decisions (ADRs)](file:///d:/incubytes-project/docs/architecture/architecture-decisions.md)
- [Testing Strategy (TDD)](file:///d:/incubytes-project/docs/architecture/testing-strategy.md)

---

## Local Setup & Running Locally

> *Setup and run commands for `backend/` (including MongoDB replica-set configuration and Admin seeding) and `frontend/` will be populated during Stage 2–3 implementation.*

---

## Application Screenshots

> *Screenshots of the final running application will be added here upon Stage 4–5 completion (`Assessment, p. 3`).*

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini AI Assistant):** Used during Stage 1 for requirements discovery from the official assessment PDFs, ambiguity identification, MongoDB schema design, REST API contract specification, Mermaid architecture diagrams, ADR documentation, and TDD testing strategy planning.

### How AI Was Used
- Extracted and cross-checked explicit functional requirements, business rules, and deliverable checklists against the three PDFs in `Instruction docs/`.
- Documented all finalized Stage 1 product and architecture decisions, ensuring full alignment with the assessment's `Events (Protected)` scope (`GET /api/events` and `GET /api/events/search`).
- Drafted Stage 1 architecture, database, API, folder-structure, ADR, and TDD planning documents in `docs/`.

### Reflection on AI Impact
- Using AI during Stage 1 accelerated structured requirement traceability and helped surface edge cases early (such as MongoDB replica-set requirements for transactions, timezone consistency in `Asia/Kolkata`, and soft-delete impact on booking history) before writing any application code.

---

## Assessment Compliance Checklist (Process & Submission)
- [ ] Fresh Git repository initialized after assessment receipt (`Assessment, p. 4`).
- [ ] Visible TDD `Red -> Green -> Refactor` commit history (`Assessment, p. 2`).
- [ ] `Co-authored-by` trailer (preceded by two empty lines) on every AI-assisted commit (`Assessment, p. 3`).
- [ ] Complete, unedited raw AI chat exports stored in root `prompts/` folder (`Assessment, p. 3–4`).
- [ ] Test report generated and included (`Assessment, p. 3`).
- [ ] Final screenshots and local setup instructions added to `README.md` (`Assessment, p. 3`).
