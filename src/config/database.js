import { MongoClient } from "mongodb";
import { env } from "./environment.js";

export const DB_NAME = env.DB_NAME;

export const client = new MongoClient(env.DATABASE_URL || "mongodb://localhost:27017");

let database = null;
let connectionPromise = null;
let indexesEnsured = false;

export function getDatabase() {
    if (!database) {
        database = client.db(DB_NAME);
    }
    return database;
}

export async function connectToDb() {
    try {
        if (!connectionPromise) {
            connectionPromise = client.connect().catch((error) => {
                connectionPromise = null;
                throw error;
            });
        }

        await connectionPromise;
        database = client.db(DB_NAME);

        if (!indexesEnsured) {
            indexesEnsured = true;
            await ensureIndexes(database);
        }

        return database;
    } catch (error) {
        console.error("Database connection error:", error);
        throw error;
    }
}

async function ensureIndexes(db) {
    try {
        const carsCol = db.collection(env.CARS_COLLECTION_NAME);
        await carsCol.createIndex(
            { registrationNumber: 1 },
            { unique: true, sparse: true, name: "unique_registration_number" }
        );
        await carsCol.createIndex({ status: 1, createdAt: -1 }, { name: "cars_status_createdAt" });
        await carsCol.createIndex({ ownerEmail: 1, createdAt: -1 }, { name: "cars_ownerEmail_createdAt" });

        const bookingsCol = db.collection("bookings");
        await bookingsCol.createIndex(
            { carId: 1, bookingStatus: 1, pickupDate: 1, returnDate: 1 },
            { name: "bookings_availability_lookup" }
        );
        await bookingsCol.createIndex({ userEmail: 1, createdAt: -1 }, { name: "bookings_userEmail_createdAt" });

        const paymentsCol = db.collection("payments");
        await paymentsCol.createIndex(
            { stripeSessionId: 1 },
            { unique: true, sparse: true, name: "unique_stripe_session" }
        );
    } catch (error) {
        // Non-fatal in case of limited index privileges on existing data
        console.warn("Index initialization warning:", error.message);
    }
}

// Proxied collections for resilience across serverless execution and hot reloads
export const cars = new Proxy({}, { get: (_t, prop) => getDatabase().collection(env.CARS_COLLECTION_NAME)[prop] });
export const user = new Proxy({}, { get: (_t, prop) => getDatabase().collection("user")[prop] });
export const bookings = new Proxy({}, { get: (_t, prop) => getDatabase().collection("bookings")[prop] });
export const payments = new Proxy({}, { get: (_t, prop) => getDatabase().collection("payments")[prop] });
export const favorites = new Proxy({}, { get: (_t, prop) => getDatabase().collection("favorites")[prop] });
export const account = new Proxy({}, { get: (_t, prop) => getDatabase().collection("account")[prop] });
