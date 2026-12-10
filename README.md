# TicketHub — Event Ticket Booking System

A full-stack event ticket booking platform built with Node.js/TypeScript, PostgreSQL, and React. Built using Test-Driven Development (TDD), with a clear Red → Green → Refactor commit history.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Getting Started](#getting-started)
- [API Reference](#api-reference)
- [Test Report](#test-report)
- [My AI Usage](#my-ai-usage)
- [Screenshots](#screenshots)

---

## Features

**Auth**
- User registration and login with JWT
- Role-based access control (User / Admin)

**Events**
- Browse all upcoming events
- Search and filter by name, venue, category, date range, and price range
- Admin: create, update, delete events, and add seats

**Bookings**
- Book tickets (quantity-aware, sold-out and past-event guards)
- View your personal booking history
- Cancel bookings before the event starts (seats returned atomically)

**Business rules enforced**
- Unique event codes — rejected with 409 on conflict
- Ticket count must be a whole number ≥ 1 and ≤ seats available
- Past events cannot be booked
- Cancelled bookings cannot be cancelled twice
- Cancellations after event start are rejected
- Total price stored at time of booking (ticketPrice × tickets)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend runtime | Node.js 24 + TypeScript 5 |
| HTTP framework | Express 5 |
| ORM / Database | Prisma 7 + PostgreSQL |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Testing | Jest 29 + ts-jest + Supertest |
| Frontend | React 19 + TypeScript + Vite 6 |
| Styling | Tailwind CSS 4 |
| HTTP client | Axios |
| Notifications | react-hot-toast |
| Icons | lucide-react |

---

## Architecture

```
Incubyte/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma        # Database schema (User, Event, Booking)
│   └── src/
│       ├── __tests__/           # All test files (written BEFORE implementations)
│       │   ├── auth.service.test.ts
│       │   ├── event.service.test.ts
│       │   ├── booking.service.test.ts
│       │   ├── auth.routes.test.ts
│       │   ├── event.routes.test.ts
│       │   └── booking.routes.test.ts
│       ├── middleware/
│       │   ├── auth.ts          # JWT authentication + admin guard
│       │   └── errorHandler.ts  # Centralised error handling
│       ├── routes/              # Express routers
│       ├── services/            # Business logic (pure functions, no HTTP)
│       ├── types/               # Shared TypeScript interfaces
│       ├── utils/               # JWT helpers, custom error classes
│       ├── app.ts               # Express app (no listen call — testable)
│       ├── server.ts            # Entry point (listen + DB connect)
│       └── prisma.ts            # Prisma client singleton
├── frontend/
│   └── src/
│       ├── api/                 # Axios wrappers per domain
│       ├── components/          # Reusable UI components
│       ├── context/             # AuthContext (React Context API)
│       ├── pages/               # Route-level page components
│       └── types/               # Shared TypeScript interfaces
└── prompts/                     # AI conversation exports
```

---

## Getting Started

### Prerequisites

- Node.js ≥ 18
- PostgreSQL (local or Docker)
- npm ≥ 9

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd Incubyte
```

### 2. Backend setup

```bash
cd backend
cp .env.example .env
# Edit .env — set DATABASE_URL and JWT_SECRET
npm install
npx prisma migrate dev --name init
npm run dev
```

The API will be available at `http://localhost:3001`.

#### Seed an admin user (optional)

Connect to your PostgreSQL instance and run:

```sql
-- After registering via the API, promote the user to ADMIN:
UPDATE users SET role = 'ADMIN' WHERE email = 'your@email.com';
```

### 3. Frontend setup

```bash
cd frontend
npm install
npm run dev
```

The UI will be available at `http://localhost:5173`. It proxies `/api` calls to the backend.

### 4. Run tests

```bash
cd backend
npm test               # Run all tests
npm run test:coverage  # Run with coverage report
```

---

## API Reference

### Auth

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | — | Register a new user |
| POST | `/api/auth/login` | — | Login and receive a JWT |

### Events

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/events` | — | List all upcoming events |
| GET | `/api/events/search` | — | Search events (name, venue, category, dateFrom, dateTo, priceMin, priceMax) |
| POST | `/api/events` | Admin | Create an event |
| PUT | `/api/events/:id` | Admin | Update an event |
| DELETE | `/api/events/:id` | Admin | Delete an event |
| POST | `/api/events/:id/book` | User | Book tickets `{ tickets: 2 }` |
| POST | `/api/events/:id/add-seats` | Admin | Add seats `{ seats: 50 }` |

### Bookings

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/bookings/me` | User | View my bookings |
| POST | `/api/bookings/:id/cancel` | User (owner) | Cancel a booking |

All protected endpoints require `Authorization: Bearer <token>`.

---

## Test Report

```
Test Suites: 6 passed, 6 total
Tests:       60 passed, 60 total
Snapshots:   0 total
Time:        ~21s

Coverage:
File                 | % Stmts | % Branch | % Funcs | % Lines
---------------------|---------|----------|---------|--------
All files            |   89.51 |    75.91 |   92.30 |   89.51
auth.service.ts      |  100.00 |   100.00 |  100.00 |  100.00
booking.service.ts   |  100.00 |   100.00 |  100.00 |  100.00
event.service.ts     |   85.96 |    72.97 |   85.71 |   85.96
jwt.ts               |  100.00 |   100.00 |  100.00 |  100.00
```

The service layer (the core business logic) has 100% statement and branch coverage. The uncovered lines in routes are only the `catch (err) { next(err) }` error paths delegated to the central error handler.

### TDD Commit Trail

The commit history shows the Red → Green → Refactor cycle:

1. `test: add RED tests for auth service` — tests fail, service doesn't exist
2. `feat: implement auth service (GREEN)` — all auth tests pass
3. `test: add RED tests for event service` — tests fail
4. `feat: implement event service (GREEN)` — all event tests pass
5. `test: add RED tests for booking service` — tests fail
6. `feat: implement booking service (GREEN)` — all booking tests pass
7. `test: add RED route integration tests` — tests fail
8. `feat: implement routes, app (GREEN)` — all 60 tests pass

---

## My AI Usage

### Tools Used

- **Kiro (Claude-based, Kiro IDE)** — the primary AI assistant used throughout this assessment.

### How I Used It

**Architecture and planning**
I described the full project requirements to Kiro and asked it to propose a tech stack and directory structure. It suggested Express + Prisma + Jest, which matched my instincts, and helped me think through the service/route separation before writing a single line.

**TDD scaffolding**
Kiro generated the initial skeletons for the three service test files. I then reviewed each test, pruned duplicates, added the edge cases I cared about most (e.g. fractional ticket counts, double-cancellation, booking a past event), and confirmed the tests were meaningfully Red before asking Kiro to write the implementations.

**TypeScript type resolution**
When Prisma 7 and 8 had conflicting APIs and ts-jest broke on TypeScript 7, Kiro diagnosed the peer dependency conflict and proposed the downgrade to TypeScript 5. It also resolved the Express 5 `req.params` typing issue (`string | string[]`) without me having to dig through changelogs.

**Component boilerplate**
Kiro generated the React component shells (Navbar, EventCard, EventModal, pages). I specified the design system (dark Tailwind theme, indigo/emerald palette) and the exact interaction model (inline booking widget, inline add-seats row in the admin table) and Kiro implemented them. I adjusted the layout and copy after reviewing the output.

**Error handling and security patterns**
I asked Kiro to suggest a centralised error handler pattern and a custom error class hierarchy. It proposed the `AppError` → `NotFoundError` / `UnauthorizedError` / etc. hierarchy, which I adopted unchanged.

### Reflection

Having an AI partner for boilerplate generation and dependency debugging cut setup time significantly, freeing me to focus on the business logic and test quality. The TDD constraint was a useful check: Kiro would generate an implementation that passed the tests, but the tests themselves reflected *my* understanding of the domain rules. That separation — AI writes the mechanical code, human owns the specification — felt like the right balance.

The main risk I noticed: AI tends to generate slightly more code than needed. In a few places I had to push back and ask for simpler solutions (e.g. the error handler initially had extra logging layers I didn't need). The Red → Green discipline helped here too — if the tests pass with less code, the extra code was unnecessary.

---

## Screenshots

*(Add screenshots of the running application here)*

---

## License

MIT
