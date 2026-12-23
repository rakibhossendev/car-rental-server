import { sendAPIResponse } from "../utils/api-response.js";

export function errorHandler(error, _request, response, _next) {
    if (error?.code === 11000) {
        const duplicateField = Object.keys(error.keyPattern || {})[0] || "field";
        return sendAPIResponse(
            response,
            null,
            false,
            409,
            `Duplicate value for ${duplicateField}`
        );
    }

    const statusCode = typeof error?.statusCode === "number" ? error.statusCode : 500;
    const isServerError = statusCode >= 500;

    if (isServerError) {
        console.error("Application error:", error);
    }

    const message = isServerError
        ? "Internal Server Error"
        : error?.message || "Bad Request";

    return sendAPIResponse(response, null, false, statusCode, message);
}
