import app from "./app.js";
import { connectToDb } from "./config/database.js";
import { env } from "./config/environment.js";

async function startServer() {
    try {
        await connectToDb();
        console.log("MongoDB connected successfully");

        app.listen(env.PORT, () => {
            console.log(`Car Rental Platform API server running on port ${env.PORT}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error);
        process.exit(1);
    }
}

startServer();
