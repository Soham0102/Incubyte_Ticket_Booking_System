# AI Session — Kiro (Claude-based, Kiro IDE)

**Tool:** Kiro IDE (Kiro AI assistant, Claude-based)  
**Session ID:** sess_46216feb-1516-43cf-95bd-05dcce685221  
**Assessment:** Incubyte TDD Kata — Event Ticket Booking System

---

## Session Transcript

### Prompt 1 (User)

TDD Kata: Event Ticket Booking System

[Full assessment brief pasted — see assessment PDF / description]

Objective: design, build, and test a full-stack Event Ticket Booking System.

Core Requirements:
- Backend API (RESTful) with Node.js/TypeScript, PostgreSQL, JWT auth
- All specified endpoints (auth, events, bookings)
- Business rules: unique event codes, ticket count validation, no past events, 
  booking records, cancellation logic
- Frontend SPA with React + TypeScript + Tailwind CSS
- TDD: write tests before implementation, Red → Green → Refactor commit history
- Clean coding practices, SOLID principles
- AI usage transparency (co-authorship, README section, prompts folder)

---

### Response 1 (Kiro)

Planned the architecture:
- Backend: Node.js + TypeScript + Express 5
- Database: PostgreSQL via Prisma ORM
- Auth: JWT + bcryptjs
- Testing: Jest 29 + ts-jest + Supertest
- Frontend: React 19 + TypeScript + Vite + Tailwind CSS 4

Scaffolded:
- Git repository initialisation
- Backend package.json, tsconfig.json, jest.config.js
- Prisma schema with User, Event, Booking models and enums (Role, Category, BookingStatus)
- Directory structure: src/services, src/routes, src/middleware, src/utils, src/types

---

### Prompt 2 (User — implicit, continuation)

Write the tests first (RED phase) for the auth, event, and booking services.

---

### Response 2 (Kiro)

Generated test files BEFORE implementations:

**src/__tests__/auth.service.test.ts** — 8 tests covering:
- register: success, duplicate email (409), missing name (400), invalid email (400), short password (400)
- login: success, wrong password (401), user not found (401)

**src/__tests__/event.service.test.ts** — 20 tests covering:
- createEvent: success, duplicate code (409), negative seats (400), negative price (400), invalid category (400)
- updateEvent: success, not found (404), code conflict (409)
- deleteEvent: success, not found (404)
- listEvents: returns upcoming events
- searchEvents: by name, category, price range, date range
- addSeats: success, non-positive integer (400), not found (404)

**src/__tests__/booking.service.test.ts** — 13 tests covering:
- bookTickets: success, not found (404), 0 tickets (400), negative (400), fractional (400), 
  exceeds seats (400), sold out (400), past event (400), correct totalPrice calculation
- getUserBookings: returns user's bookings
- cancelBooking: success, not found (404), wrong user (403), already cancelled (400), 
  past event (400)

Ran tests → confirmed RED (services don't exist yet):
```
Test Suites: 3 failed, 3 total
Tests:       0 total
```

---

### Prompt 3 (User — implicit)

Implement the services to make the tests GREEN.

---

### Response 3 (Kiro)

Implemented:

**src/services/auth.service.ts**
- Input validation (name, email format, password length)
- Duplicate email check via Prisma
- bcrypt hashing (cost factor 12)
- JWT signing on register and login
- Password stripped from returned user object

**src/services/event.service.ts**
- Category enum validation
- Price and seats non-negative validation
- Unique code enforcement
- Full CRUD + listEvents (future only) + searchEvents (dynamic where clause)
- addSeats with positive integer validation

**src/services/booking.service.ts**
- Ticket count: whole number ≥ 1
- Event existence and past-event checks
- Seat availability check
- Atomic transaction: decrement seats + create booking
- Cancel: owner check, double-cancel guard, post-event guard
- Atomic transaction: mark CANCELLED + return seats via increment

Also implemented supporting files:
- src/utils/errors.ts — AppError hierarchy
- src/utils/jwt.ts — signToken / verifyToken
- src/middleware/auth.ts — authenticate + requireAdmin
- src/middleware/errorHandler.ts — centralised Express error handler
- src/types/index.ts — AuthPayload, AuthRequest, input interfaces
- src/prisma.ts — PrismaClient singleton

Ran tests → confirmed GREEN:
```
Test Suites: 3 passed, 3 total
Tests:       41 passed, 41 total
```

---

### Prompt 4 (User — implicit)

Add HTTP route integration tests (RED), then implement the routes (GREEN).

---

### Response 4 (Kiro)

**Route tests (RED phase):**

Generated auth.routes.test.ts, event.routes.test.ts, booking.routes.test.ts using Supertest.
Confirmed they failed initially due to missing route files.

**Route implementations:**
- src/routes/auth.routes.ts — POST /register, POST /login
- src/routes/event.routes.ts — full CRUD + /book + /add-seats
- src/routes/booking.routes.ts — GET /me, POST /:id/cancel
- src/app.ts — Express app composition (helmet, cors, body-parser, routes, 404, errorHandler)
- src/server.ts — entry point with Prisma connect + listen

Fixed issues encountered:
- Express 5 `req.params.id` typed as `string | string[]` — cast with `as string`
- Prisma 7 schema change: removed `url` from datasource block (moved to prisma7.config.ts)
- Jest mock hoisting: moved `jest.mock()` calls before imports in route tests
- ts-jest incompatibility with TypeScript 7 — downgraded to TypeScript 5

Final test run:
```
Test Suites: 6 passed, 6 total
Tests:       60 passed, 60 total
Coverage: 89.51% statements, 100% on service files
```

---

### Prompt 5 (User — implicit)

Build the React frontend.

---

### Response 5 (Kiro)

Scaffolded frontend manually (Vite create timed out):

**Configuration:**
- vite.config.ts — @vitejs/plugin-react + @tailwindcss/vite plugin, /api proxy to :3001
- tsconfig.json — strict mode, bundler moduleResolution
- index.html

**API layer (src/api/):**
- client.ts — Axios instance with JWT interceptor and 401 → redirect handler
- auth.ts — register, login
- events.ts — getEvents, searchEvents, createEvent, updateEvent, deleteEvent, bookTickets, addSeats
- bookings.ts — getMyBookings, cancelBooking

**State management:**
- src/context/AuthContext.tsx — React Context with localStorage persistence

**Components:**
- Navbar.tsx — logo, nav links, user badge, logout
- EventCard.tsx — event details, inline booking widget (qty picker, confirm, cancel)
- EventModal.tsx — create/edit form for admin
- ProtectedRoute.tsx — redirects unauthenticated or non-admin users

**Pages:**
- LoginPage.tsx — email/password form
- RegisterPage.tsx — name/email/password form  
- EventsPage.tsx — search bar, filter panel (venue, category, price range), event grid
- BookingsPage.tsx — booking history with cancel button
- AdminPage.tsx — events table with stats cards, inline add-seats, edit/delete, create modal

TypeScript check: 0 errors
Vite build: success (373 KB JS bundle, 25 KB CSS)

---

### Notes

- All tool calls, file writes, and terminal commands were executed directly by Kiro in the Kiro IDE workspace.
- Local file paths have been redacted per assessment instructions.
- No credentials appear in any generated file; secrets go in .env which is gitignored.
