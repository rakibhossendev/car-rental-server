import { sendAPIResponse } from "../utils/api-response.js";

export function notFound(request, response) {
    return sendAPIResponse(
        response,
        null,
        false,
        404,
        `Route not found: ${request.method} ${request.originalUrl}`
    );
}
