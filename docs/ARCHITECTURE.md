# Backend Architecture — Car Rental Platform

## Layered Design

The backend is organized into four distinct layers with strict separation of concerns:

1. **Routes (`src/routes/`)**
   - Define Express HTTP endpoints and parameter paths.
   - Attach `authenticate`, `authorize(...roles)`, and `validate(validatorFn)` middleware.
   - Delegate directly to controllers. Zero database queries or business logic.

2. **Controllers (`src/controllers/`)**
   - Wrapped with `asyncHandler` so rejected promises flow to `errorHandler`.
   - Extract `request.params`, `request.query`, `request.validated`, and `request.user`.
   - Invoke services and return standardized JSON via `sendAPIResponse(res, data, success, statusCode, message, meta)`.

3. **Services (`src/services/`)**
   - Encapsulate all domain rules: car creation & registration uniqueness, date-range overlap detection, server-side pricing, Stripe checkout/webhook transaction coordination, ownership enforcement, admin demotion lockout protection, and analytics aggregation.
   - Throw operational `AppError(statusCode, message)` instances; never write HTTP responses directly.

4. **Repositories (`src/repositories/`)**
   - Wrap all MongoDB Native Driver collection calls (`cars`, `bookings`, `payments`, `favorites`, `user`, `account`).
   - Support optional MongoDB `ClientSession` parameters for ACID transactions.

## Middleware Pipeline (`src/app.js`)

1. `helmet()` — security headers.
2. `corsMiddleware` — strict origin allow-list (`CLIENT_SIDE_BASE_URL`, `localhost:3000`, `127.0.0.1:3000`).
3. `morgan("dev")` — HTTP request logging.
4. `POST /api/payments/webhook` — mounted with `express.raw({ type: "application/json" })` **before** `express.json()` so Stripe signature verification receives the exact raw payload.
5. `express.json()` — JSON body parsing for all other routes.
6. Domain routers (`/`, `/api/users`, `/api/cars`, `/api/bookings`, `/api/payments`, `/api/favorites`, `/api/admin`, `/api/owner`, `/api/analytics`).
7. `notFound` — 404 JSON response for unmatched routes.
8. `errorHandler` — centralized error normalizer (handles `AppError`, MongoDB duplicate key `11000`, and hides internal stack traces on 5xx errors).
