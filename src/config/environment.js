import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from the backend root regardless of current working directory
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const DATABASE_URL = process.env.MONGODB_DATABASE_URL;
const DB_NAME =
    process.env.MONGODB_DB_NAME ||
    process.env.MONGODB_DATABASE_NAME ||
    "car-rental-platform-db";
const PORT = process.env.PORT || 5000;
const CLIENT_SIDE_BASE_URL = process.env.CLIENT_SIDE_BASE_URL;
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const STRIPE_PUBLISHABLE_KEY = process.env.STRIPE_PUBLISHABLE_KEY;
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;
const CARS_COLLECTION_NAME = process.env.CARS_COLLECTION_NAME || "cars";
const BOOKING_PENDING_HOLD_MINUTES = Number(process.env.BOOKING_PENDING_HOLD_MINUTES) || 30;

if (!DATABASE_URL && process.env.NODE_ENV !== "test") {
    console.error("FATAL ERROR: MONGODB_DATABASE_URL is not configured.");
}

export const env = {
    DATABASE_URL,
    DB_NAME,
    PORT,
    CLIENT_SIDE_BASE_URL,
    STRIPE_SECRET_KEY,
    STRIPE_PUBLISHABLE_KEY,
    STRIPE_WEBHOOK_SECRET,
    CARS_COLLECTION_NAME,
    BOOKING_PENDING_HOLD_MINUTES,
};
