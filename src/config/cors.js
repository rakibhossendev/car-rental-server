import cors from "cors";
import { env } from "./environment.js";

const normalizeOrigin = (value) =>
    typeof value === "string" ? value.trim().replace(/\/+$/, "") : undefined;

const allowedOrigins = [
    normalizeOrigin(env.CLIENT_SIDE_BASE_URL),
    "http://localhost:3000",
    "http://127.0.0.1:3000",
].filter(Boolean);

export const corsMiddleware = cors({
    origin: (origin, callback) => {
        // Allow server-to-server / curl / Stripe webhook requests without an Origin header
        if (!origin || allowedOrigins.includes(normalizeOrigin(origin))) {
            callback(null, true);
        } else {
            callback(null, false);
        }
    },
    allowedHeaders: ["Content-Type", "Authorization"],
    methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE", "OPTIONS"],
    optionsSuccessStatus: 204,
});
