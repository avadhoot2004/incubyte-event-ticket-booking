# System Architecture — Incubyte Event Ticket Booking System

**Architecture Style:** Modular Monolith (MERN Stack: MongoDB, Express.js, React, Node.js, JavaScript, Tailwind CSS)  
**Timezone Standard:** `Asia/Kolkata` (IST) (`Decision #7`)

---

## 1. High-Level System Architecture

The system is structured as a **modular monolith** with a React + Tailwind CSS Single-Page Application (SPA) communicating over REST/JSON with an Express.js backend, backed by a MongoDB replica set for ACID booking transactions.

```mermaid
flowchart LR
  User["User / Admin Browser"] --> SPA["React + Tailwind SPA"]
  SPA -->|"REST / JSON + Bearer JWT"| API["Express.js Modular Monolith"]
  API --> Auth["Auth & RBAC Middleware"]
  API --> Modules["Domain Modules (Auth, Events, Bookings)"]
  Modules --> ODM["Mongoose ODM + Transactions"]
  ODM --> DB["MongoDB Replica Set (users, events, bookings)"]
```

---

## 2. Backend Architecture (Express.js / Node.js)

The backend follows a clean layered architecture organized by domain module (`auth`, `events`, `bookings`) to enforce SOLID principles (`Assessment, p. 2`) without microservice overhead.

### Layer Responsibilities

| Layer | Responsibility |
| :--- | :--- |
| **Routes** | Maps HTTP methods/paths (`/api/auth/*`, `/api/events/*`, `/api/bookings/*`), attaches auth/role middleware and validation middleware, and delegates to Controllers. |
| **Middleware** | `authenticate` (verifies JWT and attaches `req.user`), `requireRole('admin')` (enforces Admin-only access), `validateRequest` (validates body/params/query), and `errorHandler` (maps domain/DB errors to `{ success: false, message, error: { code } }`). |
| **Validation** | Declarative request schema validation (e.g., Zod or Joi) executed before controllers; rejects malformed inputs with `400 VALIDATION_ERROR`. |
| **Controllers** | Thin HTTP adapters: extracts validated inputs + `req.user`, calls Service methods, and formats standardized `2xx` JSON responses (`{ success: true, message, data }`). |
| **Services** | Encapsulates all business rules (`BR-01`–`BR-13`), IST (`Asia/Kolkata`) time comparisons, MongoDB transaction orchestration, and ownership checks. Zero Express `req`/`res` coupling so business logic is pure and unit-testable. |
| **Models (Database Access)** | Mongoose schemas, indexes, unique constraints (`eventCode`, `email`), and transaction session helpers. |
| **Error Handling** | Custom `AppError` hierarchy (`ValidationError`, `AuthError`, `ForbiddenError`, `NotFoundError`, `ConflictError`) caught by centralized Express error middleware. |

### Backend Request Lifecycle

```mermaid
flowchart LR
  Req["HTTP Request"] --> Cors["CORS & JSON Parser"]
  Cors --> Route["Express Router"]
  Route --> AuthMW["JWT Auth & Role Middleware (if protected)"]
  AuthMW --> ValMW["Request Schema Validation"]
  ValMW --> Ctrl["Controller"]
  Ctrl --> Svc["Service Layer (Business Rules & IST Checks)"]
  Svc --> DB["Mongoose / MongoDB Transaction"]
  DB --> Res["Standardized JSON Response"]
  Svc -.->|"Throws AppError"| ErrMW["Centralized Error Handler"]
  ValMW -.->|"Validation Error"| ErrMW
  AuthMW -.->|"401 / 403"| ErrMW
  ErrMW --> Res
```

---

## 3. Database Relationships

```mermaid
erDiagram
  USERS {
    ObjectId _id PK
    string name
    string email UK
    string passwordHash
    string role
  }
  EVENTS {
    ObjectId _id PK
    string eventCode UK
    string name
    string venue
    string category
    date dateTime
    number ticketPrice
    number seatsAvailable
    boolean isDeleted
  }
  BOOKINGS {
    ObjectId _id PK
    ObjectId userId FK
    ObjectId eventId FK
    number tickets
    number unitPriceAtBooking
    number totalPrice
    date bookedAt
    string status
    date cancelledAt
  }
  USERS ||--o{ BOOKINGS : "places"
  EVENTS ||--o{ BOOKINGS : "has"
```

---

## 4. Frontend Architecture (React + Tailwind CSS SPA)

### Core Building Blocks

| Layer | Responsibility |
| :--- | :--- |
| **Pages** | `HomePage` (protected upcoming event listing & search/filter for authenticated users), `LoginPage`, `RegisterPage`, `MyBookingsPage` (protected, newest-first), `AdminDashboardPage` (admin-only event CRUD + add-seats). |
| **Layouts** | `MainLayout` (responsive navbar with role-aware links, auth status, and main content container). |
| **Components** | Reusable UI units: `EventCard` (with `"Book"` button disabled when sold out or started in IST), `EventSearchBar`, `BookTicketModal`, `BookingCard` (with `"Cancel"` button only when `confirmed` and before event start), `EventFormModal`, `AddSeatsModal`, `ProtectedRoute`, `AdminRoute`, and shared `LoadingSpinner` / `ErrorAlert` / `EmptyState`. |
| **Routing** | React Router v6+ with public auth routes (`/login`, `/register`), authenticated routes (`/`, `/my-bookings`), and Admin-guarded routes (`/admin`). |
| **Authentication State** | `AuthContext` storing JWT + user summary (`id`, `name`, `email`, `role`) in memory/localStorage with `login`, `register`, `logout`, and automatic token restoration on reload. |
| **API Service Layer** | Centralized HTTP client (`apiClient`) attaching `Authorization: Bearer <token>`, parsing standardized `{ success, message, data, error }` responses, and handling `401` session expiry cleanly. |
| **UI States** | Every async view explicitly handles **Loading** (skeleton/spinner), **Error** (clear banner from `error.message`), and **Empty** (e.g., no matching events / no bookings yet) states. |

### Customer & Admin Workflows
- **Customer Workflow**: Register or Login -> Browse/search upcoming events on `HomePage` (`GET /api/events`, `GET /api/events/search`) -> Select ticket count via `"Book"` button -> Confirm booking -> View newest-first list on `"My Bookings"` -> Cancel eligible `confirmed` bookings before event start.
- **Admin Workflow**: Log in with seeded Admin account -> Access `AdminDashboardPage` -> Create event, partially update event, soft-delete event, or add positive whole-number seats to active future events -> Can also book/cancel tickets on `HomePage` / `"My Bookings"` (`Decision #3`).

---

## 5. Booking Workflow & Concurrency Protection

### Booking Workflow

```mermaid
sequenceDiagram
  actor U as Authenticated User
  participant UI as React SPA
  participant API as Express Controller & Service
  participant DB as MongoDB Replica Set

  U->>UI: Click "Book" and enter ticket count
  UI->>API: POST /api/events/:id/book { tickets }
  API->>API: Validate JWT & integer tickets >= 1
  API->>DB: Start ClientSession Transaction
  API->>DB: Atomic findOneAndUpdate (isDeleted:false, dateTime>now_IST, seatsAvailable>=tickets, $inc:-tickets)
  alt Event missing, deleted, started, or insufficient seats
    DB-->>API: null (no document matched)
    API->>DB: Abort Transaction
    API-->>UI: 400/404/409 Standardized Error
  else Seat decrement succeeded
    API->>DB: Insert Booking (totalPrice = ticketPrice * tickets, status: confirmed)
    API->>DB: Commit Transaction
    API-->>UI: 201 Created + Booking Data
  end
```

### Booking Concurrency Protection

```mermaid
flowchart TD
  T1["Request A: Book last 2 seats"] --> TX1["Transaction A: findOneAndUpdate(seatsAvailable >= 2)"]
  T2["Request B: Book last 2 seats"] --> TX2["Transaction B: findOneAndUpdate(seatsAvailable >= 2)"]
  TX1 -->|"Acquires write lock first, decrements to 0"| C1["Insert Booking A & Commit (201)"]
  TX2 -->|"Waits on document lock, sees seatsAvailable = 0"| C2["Matches 0 docs -> Abort Transaction (409 INSUFFICIENT_SEATS)"]
```
