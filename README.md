# EventBook — Full-Stack Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **Test-Driven Development (TDD)** following **SOLID** architecture principles, backed by a RESTful Node.js / TypeScript / Express / SQLite API and a responsive React + Tailwind CSS single-page application.

---

## Key Features

### Backend RESTful API (`backend/`)
- **Persistent SQLite Storage (`node:sqlite`):** Relational tables (`users`, `events`, `bookings`) with foreign keys, WAL mode, and atomic `BEGIN IMMEDIATE` transactions to prevent overselling or seat drift.
- **JWT Authentication & Role-Based Access Control (RBAC):** Secure password hashing with `bcryptjs`, Bearer JWT tokens, and role guards (`user` vs `admin`).
- **Business Rules Enforced:**
  - **Unique Event Code:** Adding or updating an event with an existing `eventCode` is rejected (`409 Conflict`).
  - **Whole-Number Ticket Validation:** Bookings require an integer `>= 1` and `<= seatsAvailable` (`400 Bad Request` otherwise, leaving seats untouched).
  - **Upcoming Events Only for Booking:** Past/started events cannot be booked (`400 Bad Request`).
  - **Immutable Booking Snapshot:** Each booking records `userId`, `eventId`, `tickets`, `totalPrice` (price at booking time * tickets), `bookedAt`, and `status` (`confirmed` / `cancelled`).
  - **Strict Cancellation Rules:** Only the booking owner can cancel, only before the event starts, and only once; cancelling atomically restores seats to the event.

### Frontend SPA (`frontend/`)
- **Authentication:** Sign In & Create Account forms with quick Demo User and Demo Admin login shortcuts.
- **Upcoming Events Dashboard:** Displays all upcoming events with category badges, event codes, venue, date/time, seat availability, and a **Book** button (automatically disabled when sold out or already started).
- **Search & Filter:** Filter upcoming events by name, venue, category, date range, and price range.
- **My Bookings:** View personal booking history with ticket counts, total paid, booking timestamps, status badges, and a **Cancel** action on eligible bookings.
- **Admin Studio:** Protected admin UI to create events, edit event details, add seats (`+50`, etc.), and delete events.

---

## Tech Stack

- **Backend:** Node.js (v22.5+), TypeScript, Express, SQLite (`node:sqlite`), `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv`
- **Testing:** Vitest, Supertest, `@vitest/coverage-v8`
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS v4, `lucide-react`

---

## Project Structure

```text
├── backend/
│   ├── src/
│   │   ├── config/          # Environment loader
│   │   ├── controllers/     # HTTP request/response handlers
│   │   ├── db/              # Persistent SQLite schema & idempotent seeder
│   │   ├── domain/          # Types, repository interfaces, domain error classes
│   │   ├── middleware/      # JWT auth, role guard, global error handler
│   │   ├── repositories/    # SQLite repositories & atomic transactions
│   │   ├── routes/          # Express routers
│   │   ├── services/        # Business logic & validation
│   │   ├── app.ts           # Express app composition root
│   │   └── server.ts        # Server bootstrap
│   └── tests/
│       ├── unit/            # Service & seeder unit tests
│       └── integration/     # Supertest API integration tests
├── frontend/
│   └── src/
│       ├── api/             # Typed fetch client
│       ├── components/      # Navbar, EventCard, SearchFilterBar, Modals
│       ├── context/         # AuthContext (JWT session persistence)
│       └── pages/           # AuthPage, EventsDashboardPage, MyBookingsPage, AdminPanelPage
├── docs/
│   ├── screenshots/         # UI screenshots
│   └── TEST_REPORT.md       # Detailed test & coverage report
└── prompts/                 # Unedited AI session transcript(s)
```

---

## Local Setup & Running the Application

### Prerequisites
- **Node.js v22.5+ or v24+** (includes built-in `node:sqlite`)
- **npm**

### 1. Start the Backend API
```bash
cd backend
npm install
cp .env.example .env   # Optional; sensible defaults are built in
npm run dev            # Runs with hot reload on http://localhost:4000
```
Or build and run in production mode:
```bash
npm run build
npm start
```
On startup, the backend initializes `./data/event_booking.sqlite` and seeds sample upcoming events plus demo accounts:
- **Demo User:** `alex@eventbook.com` / `User@123`
- **Demo Admin:** `admin@eventbook.com` / `Admin@123`

### 2. Start the Frontend SPA
In a second terminal:
```bash
cd frontend
npm install
npm run dev            # Runs Vite dev server on http://localhost:5173
```
Open **http://localhost:5173** in your browser. Vite proxies `/api/*` requests to `http://localhost:4000`.

---

## Running Tests & Coverage

```bash
cd backend
npm test               # Run all unit and integration tests
npm run test:coverage  # Run tests with V8 coverage report
```

See the full test execution and coverage breakdown in [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

---

## API Endpoints Reference

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new user account and receive JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive JWT |
| `GET` | `/api/events` | Protected | List all upcoming events |
| `GET` | `/api/events/search` | Protected | Search by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `POST` | `/api/events` | Admin | Create a new event (enforces unique `eventCode`) |
| `PUT` | `/api/events/:id` | Admin | Update event details |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats to an event (`{ "seats": 50 }`) |
| `POST` | `/api/events/:id/book` | Protected | Book tickets (`{ "tickets": 2 }`) |
| `GET` | `/api/bookings/me` | Protected | View logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Protected | Cancel own booking before event starts |

---

## Application Screenshots

### 1. Sign In & Registration
![Login Screen](docs/screenshots/01-auth-login.png)

### 2. Upcoming Events Dashboard & Search Filters
![Events Dashboard](docs/screenshots/02-events-dashboard.png)

### 3. My Bookings & Cancellation
![My Bookings](docs/screenshots/03-my-bookings.png)

### 4. Admin Event Management Studio
![Admin Studio](docs/screenshots/04-admin-studio.png)

---

## My AI Usage

### AI Tools Used
- **Google Antigravity (Gemini):** Used as an interactive pair-programming assistant inside the IDE workspace throughout the entire development lifecycle.
- **GitHub Copilot:** Used in a post-development verification session to run the test suite and builds, reproduce coverage, and correct the reported coverage figure; it did not author application code.

### How AI Was Used
1. **Architecture & Planning:** Mapped out the SOLID layered architecture (`domain` interfaces & error classes, `repositories` with SQLite `BEGIN IMMEDIATE` transactions, `services`, `controllers`, and Express routes) and ensured every API endpoint and business rule from the specification was covered.
2. **TDD Red-Green-Refactor Workflow:** Generated failing unit and integration test suites (`vitest` + `supertest`) for each module first (Authentication, Events & RBAC, Bookings & Cancellation), verified failures, then implemented minimal passing code and refactored duplicated row-mapping logic into a shared mapper.
3. **Frontend Implementation:** Built the React + TypeScript + Tailwind CSS SPA (`AuthPage`, `EventsDashboardPage`, `MyBookingsPage`, `AdminPanelPage`, and modal flows) wired to the REST API.
4. **Automated Verification:** Used Antigravity's browser subagent to exercise the live full-stack application, catch a responsive table overflow issue in the Admin Studio at narrower viewports, fix it into a clean card-row layout, and capture final UI screenshots.

### Reflection on Workflow Impact
Using an AI coding agent significantly accelerated boilerplate setup, edge-case test generation (such as price snapshot immutability, double-cancellation guards, and RBAC matrix checks), and live UI verification. Following strict Red-Green-Refactor commits and reviewing generated TypeScript/SQL queries directly kept code quality high, eliminated native-addon build friction by leveraging Node's built-in `node:sqlite`, and ensured all business invariants were proven by tests rather than assumed.
