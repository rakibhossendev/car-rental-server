import { analyticsService } from "../services/analytics.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendAPIResponse } from "../utils/api-response.js";

export const analyticsController = {
    getDashboardStats: asyncHandler(async (request, response) => {
        const stats = await analyticsService.getDashboardStats(request.user);
        return sendAPIResponse(
            response,
            stats,
            true,
            200,
            "Dashboard analytics fetched successfully"
        );
    }),
};
