import { ObjectId } from "mongodb";
import { favorites } from "../config/database.js";

export const favoriteRepository = {
    async findFavoriteByCarAndUser(carId, userId) {
        if (!ObjectId.isValid(carId)) return null;
        return favorites.findOne({
            carId: new ObjectId(carId),
            userId,
        });
    },

    async createFavorite(favoriteData) {
        const result = await favorites.insertOne(favoriteData);
        return {
            _id: result.insertedId,
            ...favoriteData,
        };
    },

    async findFavoritesPaginated(query, skip, limit) {
        const [total, items] = await Promise.all([
            favorites.countDocuments(query),
            favorites
                .find(query)
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit)
                .toArray(),
        ]);
        return { total, items };
    },

    async deleteFavoriteByIdAndUser(favoriteId, userId) {
        if (!ObjectId.isValid(favoriteId)) return { deletedCount: 0 };
        return favorites.deleteOne({
            _id: new ObjectId(favoriteId),
            userId,
        });
    },
};
