import { ObjectId } from "mongodb";
import { cars } from "../config/database.js";
import { CAR_STATUS } from "../constants/car-status.js";

export const carRepository = {
    async createCar(carData) {
        const result = await cars.insertOne(carData);
        return {
            _id: result.insertedId,
            ...carData,
        };
    },

    async findCarById(carId, filterExtras = {}) {
        if (!ObjectId.isValid(carId)) return null;
        return cars.findOne({ _id: new ObjectId(carId), ...filterExtras });
    },

    async findCarByIdAndOwner(carId, ownerEmail) {
        if (!ObjectId.isValid(carId)) return null;
        return cars.findOne({
            _id: new ObjectId(carId),
            ownerEmail,
        });
    },

    async findCarByRegistrationNumber(registrationNumber, excludeCarId = null) {
        if (!registrationNumber) return null;
        const query = { registrationNumber };
        if (excludeCarId && ObjectId.isValid(excludeCarId)) {
            query._id = { $ne: new ObjectId(excludeCarId) };
        }
        return cars.findOne(query, { projection: { _id: 1, registrationNumber: 1 } });
    },

    async findCarsPaginated(query, sortQuery, skip, limit) {
        const [total, items] = await Promise.all([
            cars.countDocuments(query),
            cars.find(query).sort(sortQuery).skip(skip).limit(limit).toArray(),
        ]);
        return { total, items };
    },

    async findOwnerCars(ownerEmail) {
        return cars.find({ ownerEmail }).toArray();
    },

    async findFeaturedApprovedCars(limit = 6) {
        return cars
            .find({ status: CAR_STATUS.APPROVED })
            .sort({ createdAt: -1, _id: -1 })
            .limit(limit)
            .toArray();
    },

    async findRecentApprovedCars(limit = 4) {
        return cars
            .find({ status: CAR_STATUS.APPROVED })
            .sort({ createdAt: -1, _id: -1 })
            .limit(limit)
            .toArray();
    },

    async findDistinctApprovedCategories() {
        return cars.distinct("category", { status: CAR_STATUS.APPROVED });
    },

    async countApprovedCars() {
        return cars.countDocuments({ status: CAR_STATUS.APPROVED });
    },

    async updateCarById(carId, updateData) {
        if (!ObjectId.isValid(carId)) return null;
        const result = await cars.updateOne(
            { _id: new ObjectId(carId) },
            { $set: { ...updateData, updatedAt: new Date() } }
        );
        if (!result.matchedCount) return null;
        return this.findCarById(carId);
    },

    async updateCarByIdAndOwner(carId, ownerEmail, updateData) {
        if (!ObjectId.isValid(carId)) return null;
        const result = await cars.updateOne(
            { _id: new ObjectId(carId), ownerEmail },
            { $set: { ...updateData, updatedAt: new Date() } }
        );
        if (!result.matchedCount) return null;
        return this.findCarById(carId);
    },

    async updateCarStatusById(carId, status) {
        if (!ObjectId.isValid(carId)) return { matchedCount: 0 };
        return cars.updateOne(
            { _id: new ObjectId(carId) },
            { $set: { status, updatedAt: new Date() } }
        );
    },

    async deleteCarById(carId) {
        if (!ObjectId.isValid(carId)) return { deletedCount: 0 };
        return cars.deleteOne({ _id: new ObjectId(carId) });
    },

    async deleteCarByIdAndOwner(carId, ownerEmail) {
        if (!ObjectId.isValid(carId)) return { deletedCount: 0 };
        return cars.deleteOne({ _id: new ObjectId(carId), ownerEmail });
    },
};
