# Test Report — Event Ticket Booking System

## Summary

- **Test Runner:** Vitest v3.2.7 (`@vitest/coverage-v8`)
- **Test Files:** 7 passed (7 total)
- **Test Cases:** 30 passed (30 total)
- **Coverage Runtime:** Node.js v26.13.0 (V8 coverage counters can vary by Node.js version)
- **TypeScript Backend Build (`tsc`):** Passed (0 errors)
- **Frontend Build (`tsc -b && vite build`):** Passed (0 errors, 1600 modules transformed)
- **Live End-to-End Browser Verification:** The original browser-verification session reported the six grouped scenarios listed below; this audit did not independently rerun browser verification.

---

## Backend Test Suite Results (`vitest run --coverage`)

| Suite | Type | Tests Passed |
| --- | --- | --- |
| `tests/unit/auth.service.test.ts` | Unit | 5 / 5 |
| `tests/unit/event.service.test.ts` | Unit | 8 / 8 |
| `tests/unit/booking.service.test.ts` | Unit | 8 / 8 |
| `tests/unit/seed.test.ts` | Unit | 1 / 1 |
| `tests/integration/auth.api.test.ts` | Integration | 3 / 3 |
| `tests/integration/events.api.test.ts` | Integration | 3 / 3 |
| `tests/integration/bookings.api.test.ts` | Integration | 2 / 2 |
| **Total** | **Unit + Integration** | **30 / 30** |

### V8 Coverage Summary

| Module | % Stmts | % Branch | % Funcs | % Lines |
| --- | --- | --- | --- | --- |
| **All files** | **90.15%** | **75.39%** | **96.42%** | **90.15%** |
| `src/app.ts` | 95.23% | 50.00% | 100.00% | 95.23% |
| `src/controllers/*` | 82.27% | 44.64% | 100.00% | 82.27% |
| `src/db/connection.ts` | 88.88% | 66.66% | 100.00% | 88.88% |
| `src/db/seed.ts` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/domain/errors.ts` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/middleware/*` | 69.49% | 68.75% | 100.00% | 69.49% |
| `src/repositories/*` | 94.78% | 91.80% | 92.00% | 94.78% |
| `src/routes/*` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/services/auth.service.ts` | 97.46% | 73.91% | 100.00% | 97.46% |
| `src/services/booking.service.ts` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/services/event.service.ts` | 84.56% | 81.53% | 100.00% | 84.56% |

---

## Business Rules Verified

- **Unique Event Code:** Duplicate `eventCode` on create or update (across different events) rejected with `409 Conflict`.
- **Ticket Validation:** Non-integer, `<= 0`, or `> seatsAvailable` ticket requests rejected with `400 Bad Request` without modifying seat counts.
- **No Past Event Bookings:** Events whose `dateTime` has already passed cannot be booked (`400 Bad Request`).
- **Booking Price Snapshot:** `totalPrice` is calculated from `ticketPrice` at the time of booking and remains immutable even if event pricing changes later.
- **Cancellation Rules:** Only the booking owner can cancel (`403 Forbidden` for other users), only before the event starts (`400 Bad Request` once started), double cancellation is rejected (`400 Bad Request`), and cancelled seats are atomically returned to `seatsAvailable`.
- **RBAC Security:** All `/api/events` and `/api/bookings` routes require a valid JWT (`401` otherwise); admin-only event mutations (`POST`, `PUT`, `DELETE`, `add-seats`) return `403 Forbidden` for standard users.

---

## Live End-to-End Browser Verification

Verified against running backend (`http://localhost:4000`) and Vite frontend (`http://localhost:5173`):
1. Login & registration view loads with demo shortcuts.
2. Demo User (`alex@eventbook.com`) sees all upcoming events, with Sold Out events having a disabled `Book` button.
3. Multi-criteria search & category filter (`concert`) and reset work cleanly.
4. Booking 2 tickets updates inventory (`140 -> 138`) and persists to SQLite.
5. `My Bookings` displays the confirmed booking (`$130.00`) and cancelling restores seats (`138 -> 140`) and updates status to `Cancelled`.
6. Demo Admin (`admin@eventbook.com`) accesses `Admin Studio` with `Create Event`, `Add Seats`, `Edit`, and `Delete` controls rendered cleanly with zero horizontal overflow.
