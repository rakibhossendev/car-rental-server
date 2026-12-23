import { asyncHandler } from "../utils/async-handler.js";
import { sendAPIResponse } from "../utils/api-response.js";

export const authController = {
    getCurrentAuthUser: asyncHandler(async (request, response) => {
        return sendAPIResponse(
            response,
            {
                id: request.user?.sub || request.user?.id || null,
                email: request.user?.email || null,
                name: request.user?.name || null,
                role: request.user?.role || null,
            },
            true,
            200,
            "Authenticated user verified"
        );
    }),
};
