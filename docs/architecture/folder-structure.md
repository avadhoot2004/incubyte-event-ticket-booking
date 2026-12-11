# Complete Project Folder Structure

This structure is designed for a **practical, production-quality MERN modular monolith**—cleanly separated by responsibility without excessive abstraction or unnecessary boilerplate folders.  
*Note: No application folders or code are created in Stage 1.*

```text
incubytes-project/
├── Instruction docs/                 # Original Incubyte assessment PDFs (read-only)
├── docs/                             # Stage 1 requirements & architecture documentation
│   ├── requirements/
│   │   └── requirements-analysis.md
│   └── architecture/
│       ├── system-architecture.md
│       ├── database-design.md
│       ├── api-contracts.md
│       ├── folder-structure.md
│       ├── architecture-decisions.md
│       └── testing-strategy.md
├── prompts/                          # Mandatory raw, unedited AI chat logs (Assessment p. 3-4)
├── backend/                          # Express.js + Node.js + Mongoose modular monolith
│   ├── src/
│   │   ├── config/                   # Env loading, DB connection, IST timezone helpers
│   │   ├── middleware/               # auth, role guard, request validation, error handler
│   │   ├── modules/                  # Domain modules (clean separation per feature)
│   │   │   ├── auth/                 # register, login, JWT & password helpers
│   │   │   ├── events/               # event model, CRUD, search, soft-delete, add-seats
│   │   │   └── bookings/             # booking model, transactional book, my-bookings, cancel
│   │   ├── seeds/                    # Idempotent Admin seed script (env-configured)
│   │   ├── utils/                    # AppError classes, standardized response helpers
│   │   ├── app.js                    # Express app wiring (testable without listening on port)
│   │   └── server.js                 # HTTP server startup & DB bootstrap
│   ├── tests/                        # Backend TDD test suite (unit, integration, concurrency)
│   │   ├── unit/
│   │   └── integration/
│   ├── .env.example                  # Documented environment variable template
│   └── package.json
├── frontend/                         # React + Tailwind CSS SPA (Vite)
│   ├── src/
│   │   ├── api/                      # Axios/Fetch client & endpoint service modules
│   │   ├── components/               # Reusable UI components (cards, modals, route guards, states)
│   │   ├── context/                  # AuthContext (JWT + user session state)
│   │   ├── layouts/                  # MainLayout (navbar, container)
│   │   ├── pages/                    # HomePage, LoginPage, RegisterPage, MyBookingsPage, AdminDashboardPage
│   │   ├── utils/                    # IST date formatting/checks, error message extractors
│   │   ├── App.jsx                   # Route definitions
│   │   └── main.jsx                  # React entry point + Tailwind CSS import
│   ├── tests/                        # Frontend component & workflow tests
│   ├── .env.example
│   └── package.json
└── README.md                         # Project overview, setup, screenshots, "My AI Usage"
```

## Folder Responsibility Summary

| Folder | Responsibility |
| :--- | :--- |
| `backend/src/config/` | Centralizes environment variables, MongoDB connection setup, and `Asia/Kolkata` timezone utilities. |
| `backend/src/middleware/` | Cross-cutting HTTP concerns: JWT verification, Admin role enforcement, schema validation, and centralized error formatting (`success`, `message`, `error.code`). |
| `backend/src/modules/*/` | Co-locates each domain's `*.model.js`, `*.validation.js`, `*.service.js`, `*.controller.js`, and `*.routes.js` for high cohesion and SOLID boundaries. |
| `backend/src/seeds/` | Repeatable Admin seed script reading credentials from environment variables without creating duplicates (`Decision #2`). |
| `backend/tests/` | Houses unit tests (pure business rules) and integration/concurrency tests (Supertest + MongoDB replica-set transactions). |
| `frontend/src/api/` | Single API service layer handling JWT headers and standardized error parsing. |
| `frontend/src/context/` | Manages global authentication state and user role across routes. |
| `frontend/src/pages/` & `components/` | Separates route-level views from reusable, testable UI components and loading/error/empty states. |
| `prompts/` | Stores raw, unmodified AI session exports required by the assessment (`Assessment, p. 3–4`). |
