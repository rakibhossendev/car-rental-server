import { homeService } from "../services/home.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendAPIResponse } from "../utils/api-response.js";

export const homeController = {
    healthCheck: (_request, response) => {
        return response.status(200).send("<h1>Car Rental Platform API Server is running</h1>");
    },

    getHomeData: asyncHandler(async (_request, response) => {
        const data = await homeService.getHomeData();
        return sendAPIResponse(response, data, true, 200, "Homepage data fetched successfully");
    }),
};
