import { favoriteService } from "../services/favorite.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendAPIResponse } from "../utils/api-response.js";

export const favoriteController = {
    addFavorite: asyncHandler(async (request, response) => {
        const favorite = await favoriteService.addFavorite(request.body?.carId, request.user);
        return sendAPIResponse(response, favorite, true, 201, "Car added to favorites successfully");
    }),

    getFavorites: asyncHandler(async (request, response) => {
        const { favorites, meta } = await favoriteService.getCustomerFavorites(
            request.user,
            request.query
        );
        return sendAPIResponse(response, favorites, true, 200, "Favorites fetched successfully", meta);
    }),

    removeFavorite: asyncHandler(async (request, response) => {
        const result = await favoriteService.removeFavorite(request.params.id, request.user);
        return sendAPIResponse(response, result, true, 200, "Favorite removed successfully");
    }),
};
