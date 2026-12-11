# API Contracts — RESTful API Specification

**Base Path:** `/api`  
**Auth Mechanism:** Bearer JWT (`Authorization: Bearer <token>`)  
**Timezone Standard:** `Asia/Kolkata` (IST) (`Decision #7`; `now >= event.dateTime` means the event has started)  
**Source Authority:** All 11 endpoint paths, HTTP methods, and protection scopes (`Events (Protected)`, `Bookings (Protected)`) follow `Event Ticket Booking System Incubyte Assessment.pdf` (`p. 1–2`) together with the user-approved Stage 1 decisions.

---

## 1. Standardized Response & Error Envelope (`Decision #10`)

### Success Envelope
```json
{
  "success": true,
  "message": "Human-readable summary",
  "data": {}
}
```

### Error Envelope (Mandatory Format per `Decision #10`)
```json
{
  "success": false,
  "message": "Clear, human-readable error description",
  "error": {
    "code": "MACHINE_READABLE_ERROR_CODE",
    "details": []
  }
}
```

### Error Code Catalog

| HTTP Status | `error.code` | Trigger Condition |
| :--- | :--- | :--- |
| `400` | `VALIDATION_ERROR` | Missing/invalid fields, fractional/zero tickets or seats, invalid query params |
| `400` | `PAST_EVENT_ERROR` | Booking or adding seats on an event that has already started (`Asia/Kolkata`) |
| `400` | `CANCELLATION_WINDOW_CLOSED` | Attempting to cancel a booking after event start time (`Asia/Kolkata`) |
| `401` | `UNAUTHORIZED` | Missing, malformed, or expired JWT token; invalid login credentials |
| `403` | `FORBIDDEN` | Non-admin accessing Admin-only endpoint, or user cancelling another user's booking |
| `404` | `NOT_FOUND` | User, event (or soft-deleted event on booking/add-seats), or booking not found |
| `409` | `DUPLICATE_EVENT_CODE` | `eventCode` already exists on create or update (`BR-02`) |
| `409` | `EMAIL_ALREADY_EXISTS` | Email already registered |
| `409` | `INSUFFICIENT_SEATS` | Requested tickets exceed `seatsAvailable` (`BR-03`) |
| `409` | `ALREADY_CANCELLED` | Booking was already cancelled (`BR-10`) |
| `500` | `INTERNAL_SERVER_ERROR` | Unexpected server or database failure |

---

## 2. Authentication Endpoints

### 2.1 `POST /api/auth/register`
- **Purpose:** Register a new Standard User account. Public registration always assigns `role: "user"` (`Decision #2`).
- **Authentication:** None (Public)
- **Authorization:** None
- **Request Body:**
  ```json
  {
    "name": "Aarav Sharma",
    "email": "aarav@example.com",
    "password": "StrongPassword123!"
  }
  ```
- **Validation Rules:** `name` required (2–100 chars); `email` required, valid email; `password` required (min 8 chars). Any supplied `role` field is ignored/rejected so Admin cannot be self-assigned (`Decision #2`).
- **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "User registered successfully",
    "data": {
      "token": "<jwt>",
      "user": { "id": "...", "name": "Aarav Sharma", "email": "aarav@example.com", "role": "user" }
    }
  }
  ```
- **Error Responses:** `400 VALIDATION_ERROR`, `409 EMAIL_ALREADY_EXISTS`.

### 2.2 `POST /api/auth/login`
- **Purpose:** Authenticate an existing user (Standard or Admin) and issue a JWT.
- **Authentication:** None (Public)
- **Authorization:** None
- **Request Body:**
  ```json
  {
    "email": "aarav@example.com",
    "password": "StrongPassword123!"
  }
  ```
- **Validation Rules:** `email` and `password` required, non-empty.
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Login successful",
    "data": {
      "token": "<jwt>",
      "user": { "id": "...", "name": "Aarav Sharma", "email": "aarav@example.com", "role": "user" }
    }
  }
  ```
- **Error Responses:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED` (invalid email or password).

---

## 3. Event Endpoints

### 3.1 `POST /api/events`
- **Purpose:** Create a new event.
- **Authentication:** Required (JWT)
- **Authorization:** **Admin only** (`role === 'admin'`)
- **Request Body:**
  ```json
  {
    "eventCode": "CONF-2026-01",
    "name": "Tech Craft Summit",
    "venue": "Ahmedabad Convention Center",
    "category": "conference",
    "dateTime": "2026-12-25T18:00:00+05:30",
    "ticketPrice": 499,
    "seatsAvailable": 200
  }
  ```
- **Validation Rules:**
  - All 7 fields required (`id` auto-generated).
  - `eventCode` unique (`BR-02`), non-empty string.
  - `category`: enum `['concert', 'conference', 'sports', 'theatre', 'other']`.
  - `dateTime`: valid ISO 8601 date/time interpreted in `Asia/Kolkata`; **must be in the future** (`event.dateTime > now` in IST).
  - `ticketPrice`: number `>= 0` (free events allowed).
  - `seatsAvailable`: integer `>= 1` on creation.
- **Success Response (`201 Created`):** `{ success: true, message: "Event created", data: { event: { ... } } }`
- **Error Responses:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `409 DUPLICATE_EVENT_CODE`.

### 3.2 `GET /api/events`
- **Purpose:** View a list of all upcoming, non-soft-deleted events (`BR-11`, `Decision #4`).
- **Authentication:** **Required (JWT)** — aligned with `Events (Protected)` (`Assessment, p. 1`)
- **Authorization:** Any authenticated user (`user` or `admin`)
- **Request Parameters:** None
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Upcoming events fetched",
    "data": {
      "events": [ ... ]
    }
  }
  ```
  *Filter applied:* `isDeleted === false` AND `dateTime > now (IST)`, sorted ascending by `dateTime`.
- **Error Responses:** `401 UNAUTHORIZED`, `500 INTERNAL_SERVER_ERROR`.

### 3.3 `GET /api/events/search`
- **Purpose:** Search and filter active (non-soft-deleted) events by `name`, `venue`, and `category`, and optional `date range` / `price range` (`Decision #4`, `Decision #6`).
- **Authentication:** **Required (JWT)** — aligned with `Events (Protected)` (`Assessment, p. 1`)
- **Authorization:** Any authenticated user (`user` or `admin`)
- **Query Parameters:**
  - `name` (string, case-insensitive partial match)
  - `venue` (string, case-insensitive partial match)
  - `category` (string, enum match)
  - `startDate`, `endDate` (ISO 8601 date/time in IST)
  - `minPrice`, `maxPrice` (number `>= 0`)
- **Validation Rules:** If provided, `minPrice <= maxPrice`, `startDate <= endDate`, numeric prices `>= 0`. Multiple supplied filters combine with logical **`AND`**; `isDeleted: false` always enforced.
- **Success Response (`200 OK`):** `{ success: true, message: "Search results fetched", data: { events: [ ... ] } }`
- **Error Responses:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`.

### 3.4 `PUT /api/events/:id`
- **Purpose:** Partially update an existing active event (`Decision #5`).
- **Authentication:** Required (JWT)
- **Authorization:** **Admin only**
- **Path Parameters:** `:id` (valid MongoDB `ObjectId`)
- **Request Body:** Any subset of updatable fields (`eventCode`, `name`, `venue`, `category`, `dateTime`, `ticketPrice`). Omitted fields remain unchanged (`Decision #5`). **`seatsAvailable` is excluded from `PUT`**—inventory changes must use `POST /api/events/:id/add-seats`.
- **Validation Rules:** At least one valid field provided; merged resulting event validated before saving (`BR-02` unique `eventCode`, valid `ticketPrice`, valid `dateTime`); reject if event not found or soft-deleted.
- **Success Response (`200 OK`):** `{ success: true, message: "Event updated", data: { event: { ... } } }`
- **Error Responses:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 DUPLICATE_EVENT_CODE`.

### 3.5 `DELETE /api/events/:id`
- **Purpose:** Soft-delete an event (`Decision #4`). Event disappears from listings/search, cannot receive new bookings, and preserves existing booking history.
- **Authentication:** Required (JWT)
- **Authorization:** **Admin only**
- **Path Parameters:** `:id` (valid MongoDB `ObjectId`)
- **Success Response (`200 OK`):** `{ success: true, message: "Event deleted", data: { id: "..." } }`
- **Error Responses:** `400 VALIDATION_ERROR` (invalid ObjectId), `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND` (not found or already soft-deleted).

---

## 4. Booking & Seat Management Endpoints

### 4.1 `POST /api/events/:id/book`
- **Purpose:** Book tickets for an active upcoming event and atomically decrement `seatsAvailable` inside a MongoDB transaction (`BR-03`–`BR-06`, `Decision #9`).
- **Authentication:** Required (JWT)
- **Authorization:** Authenticated User (both `user` and `admin` roles permitted per `Decision #3`)
- **Path Parameters:** `:id` (valid MongoDB `ObjectId`)
- **Request Body:**
  ```json
  { "tickets": 2 }
  ```
- **Validation Rules:**
  - `tickets` must be a whole integer `>= 1` (`BR-03`).
  - Event must exist and have `isDeleted === false` (`Decision #4`).
  - Event `dateTime` must be strictly in the future in IST (`Asia/Kolkata`); `now >= event.dateTime` means the event has started (`BR-05`, `Decision #7`).
  - `seatsAvailable >= tickets` enforced atomically inside DB transaction (`BR-03`, `Decision #9`).
- **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Booking confirmed",
    "data": {
      "booking": {
        "id": "...",
        "eventId": "...",
        "userId": "...",
        "tickets": 2,
        "unitPriceAtBooking": 499,
        "totalPrice": 998,
        "bookedAt": "2026-12-11T10:30:00+05:30",
        "status": "confirmed"
      }
    }
  }
  ```
- **Error Responses:** `400 VALIDATION_ERROR`, `400 PAST_EVENT_ERROR`, `401 UNAUTHORIZED`, `404 NOT_FOUND`, `409 INSUFFICIENT_SEATS`.

### 4.2 `POST /api/events/:id/add-seats`
- **Purpose:** Add seats to an active, non-started event (`FR-15`, `Decision #8`).
- **Authentication:** Required (JWT)
- **Authorization:** **Admin only**
- **Path Parameters:** `:id` (valid MongoDB `ObjectId`)
- **Request Body:**
  ```json
  { "seats": 50 }
  ```
- **Validation Rules (`Decision #8`):**
  - `seats` must be a positive whole integer `>= 1`.
  - Event must exist, not be soft-deleted (`isDeleted === false`), and not have already started in IST (`Asia/Kolkata`).
- **Success Response (`200 OK`):** `{ success: true, message: "Seats added", data: { event: { ... } } }`
- **Error Responses:** `400 VALIDATION_ERROR`, `400 PAST_EVENT_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`.

### 4.3 `GET /api/bookings/me`
- **Purpose:** Retrieve the logged-in user's booking history in **newest-first** order (`FR-17`, `Decision #11`), including `confirmed` and `cancelled` bookings and populated event details (even if the event was later soft-deleted, `Decision #4`).
- **Authentication:** Required (JWT)
- **Authorization:** Authenticated User (own bookings only, `FR-05`)
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Bookings fetched",
    "data": {
      "bookings": [ ... ]
    }
  }
  ```
- **Error Responses:** `401 UNAUTHORIZED`.

### 4.4 `POST /api/bookings/:id/cancel`
- **Purpose:** Cancel a booking, preserving the record (`status: "cancelled"`), restoring seats atomically, and rejecting repeated cancellation attempts (`FR-16`, `BR-07`–`BR-10`, `Decision #12`).
- **Authentication:** Required (JWT)
- **Authorization:** Authenticated User — **booking owner only** (`booking.userId === req.user.id`, `BR-07`)
- **Path Parameters:** `:id` (valid MongoDB `ObjectId`)
- **Validation Rules:**
  - Booking must exist (`404`).
  - `booking.userId === req.user.id` (`403 FORBIDDEN` if another user).
  - `booking.status === 'confirmed'` (`409 ALREADY_CANCELLED` if already cancelled).
  - Event `dateTime` must be in the future in IST (`Asia/Kolkata`) (`400 CANCELLATION_WINDOW_CLOSED`).
- **Success Response (`200 OK`):** `{ success: true, message: "Booking cancelled", data: { booking: { ... } } }`
- **Error Responses:** `400 VALIDATION_ERROR`, `400 CANCELLATION_WINDOW_CLOSED`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 ALREADY_CANCELLED`.
