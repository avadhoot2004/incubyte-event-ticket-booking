# Database Design — MongoDB Data Model

**Architecture Style:** Modular Monolith (MERN Stack)  
**Database Engine:** MongoDB (Mongoose ODM)  
**Design Authority:** Derived from `Event Ticket Booking System Incubyte Assessment.pdf` (`EXPLICIT`), the 12 `USER-APPROVED DECISIONS`, and `RECOMMENDED` MongoDB engineering practices.  
*Note: This is a design specification only. No database models or schemas are created in Stage 1.*

---

## 1. Collections Overview

| Collection | Purpose | Primary Relationships |
| :--- | :--- | :--- |
| `users` | Stores registered customers and seeded Admin accounts with role-based permissions. | Referenced by `bookings.userId` (`1:N`) |
| `events` | Stores event details, pricing, seat availability, and soft-delete metadata. | Referenced by `bookings.eventId` (`1:N`) |
| `bookings` | Stores ticket bookings, price-at-booking snapshots, status (`confirmed`/`cancelled`), and audit timestamps. | References `users._id` and `events._id` (`N:1` each) |

---

## 2. Collection Schemas

### 2.1 `users` Collection

| Field | Data Type | Required | Default | Validation / Constraints | Classification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Yes (Auto) | MongoDB generated | Primary key | **EXPLICIT** |
| `name` | `String` | Yes | — | Trimmed, min length 2, max length 100 | **USER-APPROVED** |
| `email` | `String` | Yes | — | Trimmed, lowercase, valid email format, **unique** | **USER-APPROVED** |
| `passwordHash` | `String` | Yes | — | Bcrypt/Argon2 hash (from plaintext `password` min 8 chars); never returned in API responses (`select: false`) | **USER-APPROVED** + **RECOMMENDED** |
| `role` | `String` | Yes | `'user'` | Enum: `['user', 'admin']`. Public registration always forces `'user'`. | **EXPLICIT** (`role` concept) + **Decision #2** |
| `createdAt` | `Date` | Yes (Auto) | `Date.now` | Mongoose timestamps | **RECOMMENDED** |
| `updatedAt` | `Date` | Yes (Auto) | `Date.now` | Mongoose timestamps | **RECOMMENDED** |

**Indexes (`users`):**
- `{ email: 1 }` — `{ unique: true }` (prevents duplicate account registration).

---

### 2.2 `events` Collection

| Field | Data Type | Required | Default | Validation / Constraints | Classification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Yes (Auto) | MongoDB generated | Primary key (`unique ID`) | **EXPLICIT** |
| `eventCode` | `String` | Yes | — | Trimmed, uppercase-normalized, non-empty, **unique** (see unique index note below) | **EXPLICIT** (`BR-02`) |
| `name` | `String` | Yes | — | Trimmed, non-empty, max length 150 | **EXPLICIT** |
| `venue` | `String` | Yes | — | Trimmed, non-empty, max length 200 | **EXPLICIT** |
| `category` | `String` | Yes | — | Trimmed, lowercase-normalized; enum: `['concert', 'conference', 'sports', 'theatre', 'other']` | **EXPLICIT** (examples) + **USER-APPROVED** |
| `dateTime` | `Date` | Yes | — | Stored as UTC instant; validated and compared against `Asia/Kolkata` (`IST`); creation requires `dateTime > now` (`now >= dateTime` = started) | **EXPLICIT** + **USER-APPROVED** |
| `ticketPrice` | `Number` | Yes | — | Finite number `>= 0` (free events allowed) | **EXPLICIT** + **USER-APPROVED** |
| `seatsAvailable` | `Number` | Yes | — | Integer `>= 0` (`validate: Number.isInteger`); creation requires `>= 1`; excluded from `PUT /api/events/:id` | **EXPLICIT** (`BR-03`) + **USER-APPROVED** |
| `isDeleted` | `Boolean` | Yes | `false` | Soft-deletion flag (`Decision #4`) | **USER-APPROVED DECISION #4** |
| `deletedAt` | `Date` | No | `null` | Set to current timestamp when soft-deleted; `null` while active | **USER-APPROVED DECISION #4** |
| `createdAt` | `Date` | Yes (Auto) | `Date.now` | Mongoose timestamps | **RECOMMENDED** |
| `updatedAt` | `Date` | Yes (Auto) | `Date.now` | Mongoose timestamps | **RECOMMENDED** |

**Indexes (`events`):**
- `{ eventCode: 1 }` — `{ unique: true }` — Enforces **BR-02** globally across all events (including soft-deleted events so historical event codes are not ambiguously reused; alternatively a partial unique index `{ isDeleted: false }` can be used if code reuse after soft-delete is desired — *global uniqueness recommended for audit clarity*).
- `{ isDeleted: 1, dateTime: 1 }` — Compound index for fast upcoming active event listing (`GET /api/events`) and date-range filtering.
- `{ isDeleted: 1, category: 1, ticketPrice: 1 }` — Supports filtered queries (`GET /api/events/search`).
- `{ name: 'text', venue: 'text' }` or regex/collation index — Supports case-insensitive search on `name` and `venue`.

---

### 2.3 `bookings` Collection

| Field | Data Type | Required | Default | Validation / Constraints | Classification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Yes (Auto) | MongoDB generated | Primary key | **EXPLICIT** |
| `userId` | `ObjectId` (`ref: 'User'`) | Yes | — | References `users._id`; immutable after creation | **EXPLICIT** (`BR-06`) |
| `eventId` | `ObjectId` (`ref: 'Event'`) | Yes | — | References `events._id`; immutable after creation | **EXPLICIT** (`BR-06`) |
| `tickets` | `Number` | Yes | — | Integer `>= 1` (`validate: Number.isInteger`) | **EXPLICIT** (`BR-03`, `BR-06`) |
| `unitPriceAtBooking` | `Number` | Yes | — | Snapshot of `event.ticketPrice` at booking time (`>= 0`) | **RECOMMENDED** (supports `BR-06`) |
| `totalPrice` | `Number` | Yes | — | `unitPriceAtBooking * tickets` computed server-side at booking time | **EXPLICIT** (`BR-06`) |
| `bookedAt` | `Date` | Yes | `Date.now` | Date and time of booking (`BR-06`) | **EXPLICIT** (`BR-06`) |
| `status` | `String` | Yes | `'confirmed'` | Enum: `['confirmed', 'cancelled']` | **EXPLICIT** (`BR-06`, **Decision #12**) |
| `cancelledAt` | `Date` | No | `null` | Timestamp when cancelled; `null` while `confirmed` | **RECOMMENDED** (auditability, **Decision #12**) |
| `createdAt` | `Date` | Yes (Auto) | `Date.now` | Mongoose timestamps | **RECOMMENDED** |
| `updatedAt` | `Date` | Yes (Auto) | `Date.now` | Mongoose timestamps | **RECOMMENDED** |

**Indexes (`bookings`):**
- `{ userId: 1, bookedAt: -1 }` — Optimizes `GET /api/bookings/me` returning the user's bookings in **newest-first order** (**Decision #11**).
- `{ eventId: 1, status: 1 }` — Supports event-level booking lookups and audit checks.

---

## 3. Data Integrity & Rule Enforcement Mechanisms

| Risk / Rule | Database & Service Enforcement Strategy |
| :--- | :--- |
| **Duplicate Event Codes (`BR-02`)** | Enforced at two layers: (1) service pre-check on `POST /api/events` and `PUT /api/events/:id` (excluding the current event ID on update), and (2) MongoDB unique index `{ eventCode: 1 }` catching race conditions and returning `E11000` mapped to `409 Conflict`. |
| **Invalid Booking Quantities (`BR-03`)** | Request validation + Mongoose schema integer validator (`tickets >= 1` and `Number.isInteger(tickets)`). Invalid payloads are rejected before any DB write occurs. |
| **Overselling & Concurrent Bookings (`Decision #9`)** | Executed inside a **MongoDB multi-document transaction** (`session.withTransaction()`). Inside the transaction, `Event.findOneAndUpdate()` uses an **atomic conditional filter**: `{ _id: eventId, isDeleted: false, dateTime: { $gt: now }, seatsAvailable: { $gte: tickets } }` with `{ $inc: { seatsAvailable: -tickets } }` (so `now >= event.dateTime` is treated as started and rejected). If no document matches, the transaction aborts and no booking is created. |
| **Partial Updates on Failed Bookings (`Decision #9`)** | Both the atomic seat decrement on `events` and the `Booking.create([ ... ], { session })` share the same MongoDB `ClientSession` transaction. If either fails, MongoDB rolls back both operations automatically. |
| **Inconsistent Seat Counts on Cancellation (`BR-09`, `BR-10`, `Decision #12`)** | Executed inside a **MongoDB transaction**: `Booking.findOneAndUpdate()` atomically matches `{ _id: bookingId, userId, status: 'confirmed' }` and updates `{ $set: { status: 'cancelled', cancelledAt: now } }`, after verifying `event.dateTime > now` (IST). Only if the booking transitions from `confirmed` to `cancelled` does `Event.updateOne({ _id: eventId }, { $inc: { seatsAvailable: booking.tickets } }, { session })` execute. Double-cancellation is impossible even under concurrent requests. |
| **Booking Price Snapshots (`BR-06`)** | `totalPrice` is calculated server-side from `event.ticketPrice * tickets` inside the booking transaction and stored directly on the `bookings` document. Subsequent `PUT /api/events/:id` price updates never alter historical `bookings.totalPrice`. |
| **Soft Deletion & History Retention (`Decision #4`)** | `DELETE /api/events/:id` sets `{ isDeleted: true, deletedAt: new Date() }` rather than removing the `events` document. Public listing/search queries filter `{ isDeleted: false }`, booking/add-seats reject `isDeleted: true`, and `GET /api/bookings/me` populates `eventId` without filtering out soft-deleted events so historical bookings remain readable. |

---

## 4. MongoDB Transactions & Replica-Set Implications

MongoDB multi-document ACID transactions (`ClientSession.withTransaction()`) **require a MongoDB Replica Set** (or sharded cluster). A standalone `mongod` instance does **not** support multi-document transactions and will throw `Transaction numbers are only allowed on a replica set member or mongos`.

### Implications for Local Development, Testing & Deployment
1. **Local Development**:
   - Developers must run MongoDB as a single-node replica set (`mongod --replSet rs0` + `rs.initiate()`), use Docker Compose configured with `--replSet rs0`, or connect to a free **MongoDB Atlas M0** cluster (which is a 3-node replica set by default).
   - Document exact one-command setup in `README.md` (`Assessment, p. 3`).
2. **Automated Testing (TDD)**:
   - Integration and concurrency tests must run against `MongoMemoryReplSet` (from `mongodb-memory-server`) or a local replica-set test database so real MongoDB transactions and concurrent booking tests behave identically to production.
3. **Production Deployment**:
   - MongoDB Atlas (or any managed replica set) natively supports transactions with zero extra configuration.
