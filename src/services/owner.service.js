import { ObjectId } from "mongodb";
import { carRepository } from "../repositories/car.repository.js";
import { CAR_STATUS } from "../constants/car-status.js";
import { AppError } from "../utils/app-error.js";
import { escapeRegex, parsePaginationParams } from "../utils/pagination.js";

export const ownerService = {
    async getOwnerCars(ownerEmail, queryParams) {
        const query = { ownerEmail };
        const { search, status } = queryParams;

        if (typeof search === "string" && search.trim()) {
            const sanitized = escapeRegex(search.trim());
            query.$or = [
                { name: { $regex: sanitized, $options: "i" } },
                { category: { $regex: sanitized, $options: "i" } },
                { brand: { $regex: sanitized, $options: "i" } },
                { model: { $regex: sanitized, $options: "i" } },
                { registrationNumber: { $regex: sanitized, $options: "i" } },
            ];
        }

        if (typeof status === "string" && status.trim()) {
            query.status = status.trim();
        }

        const { skip, limit, getMeta } = parsePaginationParams(queryParams, {
            defaultLimit: 10,
            maxLimit: 100,
        });

        const { total, items } = await carRepository.findCarsPaginated(
            query,
            { createdAt: -1, _id: -1 },
            skip,
            limit
        );

        return { cars: items, meta: getMeta(total) };
    },

    async getOwnerCarDetails(carId, ownerEmail) {
        if (!ObjectId.isValid(carId)) {
            throw new AppError(400, "Invalid car ID");
        }

        const car = await carRepository.findCarByIdAndOwner(carId, ownerEmail);
        if (!car) {
            throw new AppError(404, "Car not found or you are not authorized to access it");
        }

        return car;
    },

    async updateOwnerCar(carId, ownerEmail, updateData) {
        if (!ObjectId.isValid(carId)) {
            throw new AppError(400, "Invalid car ID");
        }

        const existingCar = await carRepository.findCarByIdAndOwner(carId, ownerEmail);
        if (!existingCar) {
            throw new AppError(404, "Car not found or unauthorized");
        }

        if (updateData.registrationNumber) {
            const duplicate = await carRepository.findCarByRegistrationNumber(
                updateData.registrationNumber,
                carId
            );
            if (duplicate) {
                throw new AppError(409, "A vehicle with this registration number is already listed");
            }
        }

        // Approved cars must be re-reviewed by an admin after editing
        if (existingCar.status === CAR_STATUS.APPROVED) {
            updateData.status = CAR_STATUS.PENDING;
        }

        const updatedCar = await carRepository.updateCarByIdAndOwner(carId, ownerEmail, updateData);
        const message =
            existingCar.status === CAR_STATUS.APPROVED
                ? "Car updated successfully. It is now pending admin approval."
                : "Car updated successfully";

        return { car: updatedCar, message };
    },

    async deleteOwnerCar(carId, ownerEmail) {
        if (!ObjectId.isValid(carId)) {
            throw new AppError(400, "Invalid car ID");
        }

        const existingCar = await carRepository.findCarByIdAndOwner(carId, ownerEmail);
        if (!existingCar) {
            throw new AppError(404, "Car not found or unauthorized");
        }

        const result = await carRepository.deleteCarByIdAndOwner(carId, ownerEmail);
        if (result.deletedCount === 0) {
            throw new AppError(400, "Failed to delete car");
        }

        return { deletedId: carId };
    },
};
