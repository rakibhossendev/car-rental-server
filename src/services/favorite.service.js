import { ObjectId } from "mongodb";
import { carRepository } from "../repositories/car.repository.js";
import { favoriteRepository } from "../repositories/favorite.repository.js";
import { CAR_STATUS } from "../constants/car-status.js";
import { AppError } from "../utils/app-error.js";
import { escapeRegex, parsePaginationParams } from "../utils/pagination.js";

export const favoriteService = {
    async addFavorite(carId, authenticatedUser) {
        const userEmail = authenticatedUser?.email;
        const userId = authenticatedUser?.sub || authenticatedUser?.id;

        if (!userEmail || !userId) {
            throw new AppError(401, "Unauthorized access");
        }

        if (!carId || !ObjectId.isValid(carId)) {
            throw new AppError(400, "Invalid car ID");
        }

        const carData = await carRepository.findCarById(carId, { status: CAR_STATUS.APPROVED });
        if (!carData) {
            throw new AppError(404, "Approved car not found");
        }

        const existingFavorite = await favoriteRepository.findFavoriteByCarAndUser(carId, userId);
        if (existingFavorite) {
            throw new AppError(409, "Car already added to favorites");
        }

        const favoriteData = {
            carId: new ObjectId(carId),
            userId,
            userEmail,
            carName: carData.name,
            brand: carData.brand,
            model: carData.model,
            category: carData.category,
            carImage: carData.carImage,
            createdAt: new Date(),
        };

        return favoriteRepository.createFavorite(favoriteData);
    },

    async getCustomerFavorites(authenticatedUser, queryParams) {
        const userId = authenticatedUser?.sub || authenticatedUser?.id;
        if (!userId) {
            throw new AppError(401, "Unauthorized access");
        }

        const query = { userId };
        const { search } = queryParams;

        if (typeof search === "string" && search.trim()) {
            const sanitized = escapeRegex(search.trim());
            query.$or = [
                { carName: { $regex: sanitized, $options: "i" } },
                { brand: { $regex: sanitized, $options: "i" } },
                { category: { $regex: sanitized, $options: "i" } },
            ];
        }

        const { skip, limit, getMeta } = parsePaginationParams(queryParams, {
            defaultLimit: 10,
            maxLimit: 100,
        });

        const { total, items } = await favoriteRepository.findFavoritesPaginated(query, skip, limit);
        return { favorites: items, meta: getMeta(total) };
    },

    async removeFavorite(favoriteId, authenticatedUser) {
        const userId = authenticatedUser?.sub || authenticatedUser?.id;
        if (!userId) {
            throw new AppError(401, "Unauthorized access");
        }

        if (!ObjectId.isValid(favoriteId)) {
            throw new AppError(400, "Invalid favorite ID");
        }

        const result = await favoriteRepository.deleteFavoriteByIdAndUser(favoriteId, userId);
        if (result.deletedCount === 0) {
            throw new AppError(404, "Favorite not found");
        }

        return { deletedId: favoriteId };
    },
};
