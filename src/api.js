import app from "./app.js";
import { connectToDb } from "./config/database.js";

export default async function handler(req, res) {
    try {
        await connectToDb();
        return app(req, res);
    } catch (error) {
        console.error("Server Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
}
