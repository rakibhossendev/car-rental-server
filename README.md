# Car Rental Platform — Backend API

A production-ready Express.js + MongoDB backend powering the **Car Rental Platform**. It provides JWT-authenticated REST APIs (verified against Better Auth JWKS), role-based access control (`customer`, `owner`, `admin`), car fleet management, date-range conflict prevention, Stripe Checkout & webhook processing, favorites, and role-specific analytics.

## Technology Stack

- **Runtime:** Node.js `>=20.0.0` (ES Modules)
- **Framework:** Express `^5.3.0`
- **Database:** MongoDB Native Driver `^7.9.0` (no Mongoose)
- **Authentication:** Better Auth JWKS + `jose` (`^6.2.18`) Bearer JWT verification
- **Payments:** Stripe (`^23.2.0`) Checkout Sessions + Webhook signature verification + MongoDB Transactions
- **Security & Ops:** `helmet`, `cors` (strict origin allow-list), `morgan`, `dotenv`
- **Deployment:** Vercel Serverless (`src/api.js`, `vercel.json`) and Docker (`Dockerfile`)

## Architecture Overview

The backend follows a strict **4-layer architecture**:

```text
HTTP Request
   │
   ▼
Routes (src/routes/)               ── HTTP endpoints, authenticate, authorize, validate
   │
   ▼
Controllers (src/controllers/)     ── Parse req params/body/user, call services, sendAPIResponse
   │
   ▼
Services (src/services/)           ── Business rules, date-overlap checks, ownership, Stripe & analytics
   │
   ▼
Repositories (src/repositories/)   ── MongoDB Native Driver queries & aggregations
```

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for full details.

## Folder Structure

```text
src/
├── config/          # database.js, environment.js, cors.js, stripe.js
├── constants/       # roles.js, car-status.js, booking-status.js, payment-status.js
├── controllers/     # auth, user, car, booking, payment, favorite, admin, owner, analytics, home
├── middleware/      # authenticate.js, authorize.js, validate.js, error-handler.js, not-found.js
├── repositories/    # user, car, booking, payment, favorite, analytics
├── routes/          # user, car, booking, payment, favorite, admin, owner, analytics, home
├── services/        # user, car, booking, payment, favorite, admin, owner, analytics, home
├── utils/           # api-response.js, app-error.js, async-handler.js, date.utils.js, pagination.js
├── validators/      # car.validator.js, booking.validator.js, user.validator.js
├── app.js           # Express app configuration & route mounting
├── server.js        # Local/Docker HTTP server entry point
└── api.js           # Vercel serverless entry point
```

## Authentication & Authorization

1. **Frontend Better Auth:** The Next.js frontend hosts Better Auth (`/api/auth/*` and `/api/auth/jwks`) and issues signed JWTs.
2. **Backend JWT Verification:** `authenticate` middleware verifies `Authorization: Bearer <token>` against `${CLIENT_SIDE_BASE_URL}/api/auth/jwks` using `jose`.
3. **Blocked User Enforcement:** `authenticate` checks `isBlocked` / `status === "Blocked"` in MongoDB.
4. **Role-Based Access Control (RBAC):** `authorize(...roles)` enforces `customer`, `owner`, and `admin` permissions. Admin routes re-query MongoDB to prevent demoted admins from using stale JWT claims.
5. **Ownership Validation:** Owners can only view/update/delete their own cars; customers can only view their own bookings and favorites; owners cannot book their own cars.

## Car Management, Booking & Date Conflict Prevention

- **Car Model:** Supports `name`, `brand`, `model`, `year`, `category`, `registrationNumber` (unique), `transmission`, `fuelType`, `seats`, `doors`, `mileage`, `color`, `location`, `rentalPrice`, `rentalType`, `carImage`, `gallery`, and `status` (`Pending` | `Approved` | `Rejected`).
- **Date Conflict Detection:** Before creating a booking or confirming payment in a Stripe webhook transaction, the backend checks overlapping bookings using:
  `existingPickupDate <= requestedReturnDate && existingReturnDate >= requestedPickupDate`
  across `Confirmed`, `Active`, and non-expired `Pending` holds (`BOOKING_PENDING_HOLD_MINUTES`, default 30 min).
- **Booking Lifecycle:** `Pending` → `Confirmed` (via verified Stripe webhook) → `Active` → `Completed` / `Cancelled`.

## Stripe Payment Workflow

1. `POST /api/payments/stripe` validates dates/availability, calculates `totalPay` server-side from database pricing, inserts a `Pending` booking, and creates a Stripe Checkout Session.
2. `POST /api/payments/webhook` receives raw JSON body, verifies `stripe-signature` with `STRIPE_WEBHOOK_SECRET`, and executes an idempotent **MongoDB transaction** that re-verifies availability, marks the booking `Paid` + `Confirmed`, and upserts the `payments` record.

## Environment Variables

Copy `.env.example` to `.env` and configure:

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | Server port (default `5000`) |
| `MONGODB_DATABASE_URL` | Yes | MongoDB Atlas / local connection URI |
| `MONGODB_DB_NAME` | No | Target database name (default `car-rental-platform-db`) |
| `CARS_COLLECTION_NAME` | No | Vehicle collection name (default `cars`) |
| `BOOKING_PENDING_HOLD_MINUTES` | No | Hold duration for unpaid Pending bookings (default `30`) |
| `CLIENT_SIDE_BASE_URL` | Yes | Frontend origin for CORS, JWKS, and Stripe redirects |
| `STRIPE_SECRET_KEY` | Yes | Stripe server secret key |
| `STRIPE_PUBLISHABLE_KEY` | No | Stripe publishable key |
| `STRIPE_WEBHOOK_SECRET` | Yes | Stripe webhook signing secret |

## Local Installation & Commands

```bash
npm install
cp .env.example .env
npm run dev      # Start development server with nodemon
npm start        # Start production server
npm test         # Run Node.js test suite
```

## Documentation

- [Architecture Guide](./docs/ARCHITECTURE.md)
- [API Documentation](./docs/API_DOCUMENTATION.md)
- [Database Schema](./docs/DATABASE_SCHEMA.md)
- [Migration Guide & Frontend Sync](./docs/MIGRATION_GUIDE.md)

## Deployment

- **Vercel:** Configured via `vercel.json` routing all traffic to `src/api.js`. Set all required environment variables in Vercel Project Settings.
- **Docker:** Build and run with `docker build -t car-rental-backend . && docker run -p 5000:5000 --env-file .env car-rental-backend`.
