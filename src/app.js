import express from "express";
import helmet from "helmet";
import morgan from "morgan";

import { corsMiddleware } from "./config/cors.js";
import { errorHandler } from "./middleware/error-handler.js";
import { notFound } from "./middleware/not-found.js";

import homeRouter from "./routes/home.route.js";
import userRouter from "./routes/user.route.js";
import carRouter from "./routes/car.route.js";
import bookingRouter from "./routes/booking.route.js";
import paymentRouter, { webhookRouter } from "./routes/payment.route.js";
import favoriteRouter from "./routes/favorite.route.js";
import adminRouter from "./routes/admin.route.js";
import ownerRouter from "./routes/owner.route.js";
import analyticsRouter from "./routes/analytics.route.js";

const app = express();

app.use(helmet());
app.use(corsMiddleware);
app.use(morgan("dev"));

// Stripe Webhook requires the raw request body for signature verification;
// must be mounted before express.json().
// Both paths serve the same webhook handler: the legacy path and the
// Stripe Dashboard endpoint (POST /api/webhooks/stripe).
app.use("/api/payments/webhook", express.raw({ type: "application/json" }), webhookRouter);
app.use("/api/webhooks/stripe", express.raw({ type: "application/json" }), webhookRouter);

app.use(express.json());

app.use("/", homeRouter);
app.use("/api/users", userRouter);
app.use("/api/cars", carRouter);
app.use("/api/bookings", bookingRouter);
app.use("/api/payments", paymentRouter);
app.use("/api/favorites", favoriteRouter);
app.use("/api/admin", adminRouter);
app.use("/api/owner", ownerRouter);
app.use("/api/analytics", analyticsRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
