# AGENTS.md

Express 5 (ESM) + MongoDB backend for the equipment rental platform. This repo is an npm-workspaces monorepo; this server lives in `apps/server/` and its client app is the sibling workspace `apps/web/` (serves `http://localhost:3000`); this server is its API. Run commands from the repo root with `npm run <script> --workspace apps/server`, or from inside this directory.

## Commands

- `npm start` — run (`node src/server.js`).
- `npm run dev` — nodemon (a devDependency of this workspace; hoisted to the monorepo root `node_modules`).
- `npm test` — runs the backend test suite via Node's native test runner (`node --test test/**/*.test.js`), covering pagination, security, email verification, change password, and integration tests (58 tests across 20 suites). `GET /` returns plain HTML "Express server is running..".
- Config comes from environment variables or a gitignored `.env` file, loaded in `src/config/env.js`. Required: `MONGODB_DATABASE_URL`, `CLIENT_SIDE_BASE_URL`, `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`; optional `PORT` (default 5000), `MONGODB_DB_NAME` (default: `equipment-rental-platform-db`). In non-test mode, missing `MONGODB_DATABASE_URL` will fail fast with an error.

## Layout & request flow

- Entry: `src/server.js` (connects Mongo, then listens) → `src/app.js` (middleware + route mounts). Serverless entry: `src/api.js`. New routes must be registered manually in `src/app.js`; mount paths are flat and don't mirror filenames: `/users`, `/equipments`, `/add-equipment`, `/update-user-role`, `/update-equipment-status`, `/my-equipments`, `/payments`.
- All responses go through `sendAPIResponse(response, data, success, statusCode, message)` (`src/utils/apiResponse.js`) → JSON `{ success, message, data }`. Handler convention: try/catch with an explicit numeric status, e.g. `sendAPIResponse(response, null, false, 400, "...")`.
- Mongo: DB name is configured via `MONGODB_DB_NAME` or `MONGODB_DATABASE_NAME` (fallback `equipment-rental-platform-db`) in `src/config/db.js`; collections are `equipments`, `user` (singular!), `bookings`, `payments`, `favorites`, `account`. Import collection handles from that file.

## Auth — owned by the client app

- Tokens are issued by the client; this server only verifies them via remote JWKS at `${CLIENT_SIDE_BASE_URL}/api/auth/jwks` (`src/middleware/auth.js`). Don't add login/token issuance here.
- `request.user` is the JWT payload: `sub` = the user's Mongo `_id` string, plus `email` and `role`. Roles: `admin`, `owner`, `customer`. `verifyRole("admin")` dynamically re-verifies the administrative role against the MongoDB `user` collection when `sub` is present, preventing demoted administrators from acting with stale JWT claims.
- Guard routes with `checkAuthenticateUser` first, then `verifyRole(...)`.

## Payments

- `POST /payments/stripe` inserts a **Pending** booking *before* creating the Stripe Checkout session (currency `bdt`, amounts ×100), passing `metadata.bookingId`.
- `/payments/webhook` is mounted with `express.raw` **before** `express.json()` in `src/app.js` — keep that order or Stripe signature verification breaks (raw body required).
- The webhook runs a MongoDB transaction (`client.startSession().withTransaction`), so it needs a replica set/Atlas — a standalone local mongod will fail. Idempotency comes from the `paymentStatus === "Paid"` guard + `payments` upsert on `stripeSessionId`.
- Local end-to-end test: `stripe listen --forward-to localhost:5000/payments/webhook`.

## Gotchas

- **`ApiError` is normalized:** The constructor accepts both `(errorMessage, statusCode)` and `(statusCode, errorMessage)`. It automatically resolves string vs numeric arguments and sets `error.statusCode` and `error.message` correctly, preventing Express 5 non-integer status errors. Centralized error handling is active in `src/app.js`.
- Public equipment queries (`GET /equipments`) only return `status: "Approved"`; the allowed statuses are `Pending | Approved | Rejected`, flipped by admin via `PATCH /update-equipment-status/:id`.
- ESM: keep `.js` extensions on relative imports. Both `import { Router } from "express"` and `import Router from "express"` appear; the latter is the app factory being used as a router — don't be confused by it.
- `.env*` and `.vercel/` are gitignored; never commit them.
