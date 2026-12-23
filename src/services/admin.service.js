import { ObjectId } from "mongodb";
import { carRepository } from "../repositories/car.repository.js";
import { bookingRepository } from "../repositories/booking.repository.js";
import { paymentRepository } from "../repositories/payment.repository.js";
import { userRepository } from "../repositories/user.repository.js";
import { AppError } from "../utils/app-error.js";
import { escapeRegex, parsePaginationParams } from "../utils/pagination.js";

export const adminService = {
    async getAllCars(queryParams) {
        const query = {};
        const { search, status } = queryParams;

        if (typeof search === "string" && search.trim()) {
            const sanitized = escapeRegex(search.trim());
            query.$or = [
                { name: { $regex: sanitized, $options: "i" } },
                { brand: { $regex: sanitized, $options: "i" } },
                { model: { $regex: sanitized, $options: "i" } },
                { registrationNumber: { $regex: sanitized, $options: "i" } },
                { category: { $regex: sanitized, $options: "i" } },
                { location: { $regex: sanitized, $options: "i" } },
                { ownerEmail: { $regex: sanitized, $options: "i" } },
                { "ownerInformation.name": { $regex: sanitized, $options: "i" } },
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

    async updateCarStatus(carId, status) {
        if (!ObjectId.isValid(carId)) {
            throw new AppError(400, "Invalid car ID");
        }

        const result = await carRepository.updateCarStatusById(carId, status);
        if (!result.matchedCount) {
            throw new AppError(404, "Car not found");
        }

        return { carId, status };
    },

    async updateCar(carId, updateData) {
        if (!ObjectId.isValid(carId)) {
            throw new AppError(400, "Invalid car ID");
        }

        const existingCar = await carRepository.findCarById(carId);
        if (!existingCar) {
            throw new AppError(404, "Car not found");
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

        return carRepository.updateCarById(carId, updateData);
    },

    async deleteCar(carId) {
        if (!ObjectId.isValid(carId)) {
            throw new AppError(400, "Invalid car ID");
        }

        const existingCar = await carRepository.findCarById(carId);
        if (!existingCar) {
            throw new AppError(404, "Car not found");
        }

        const result = await carRepository.deleteCarById(carId);
        if (result.deletedCount === 0) {
            throw new AppError(400, "Failed to delete car");
        }

        return { deletedId: carId };
    },

    async getAllBookings(queryParams) {
        const query = {};
        const { search, bookingStatus, paymentStatus } = queryParams;

        if (typeof search === "string" && search.trim()) {
            const sanitized = escapeRegex(search.trim());
            query.$or = [
                { carName: { $regex: sanitized, $options: "i" } },
                { userEmail: { $regex: sanitized, $options: "i" } },
                { registrationNumber: { $regex: sanitized, $options: "i" } },
            ];
        }

        if (typeof bookingStatus === "string" && bookingStatus.trim()) {
            query.bookingStatus = bookingStatus.trim();
        }
        if (typeof paymentStatus === "string" && paymentStatus.trim()) {
            query.paymentStatus = paymentStatus.trim();
        }

        const { skip, limit, getMeta } = parsePaginationParams(queryParams, {
            defaultLimit: 10,
            maxLimit: 100,
        });

        const { total, items } = await bookingRepository.findBookingsPaginated(query, skip, limit);

        const bookings = await Promise.all(
            items.map(async (booking) => {
                const carData = await carRepository.findCarById(booking.carId.toString());
                const customerData = await userRepository.findUserByEmail(booking.userEmail, {
                    name: 1,
                    phone: 1,
                    phoneNumber: 1,
                });
                const ownerData = await userRepository.findUserByEmail(carData?.ownerEmail, {
                    name: 1,
                    email: 1,
                    phone: 1,
                    phoneNumber: 1,
                });

                return {
                    ...booking,
                    customerInformation: {
                        name: customerData?.name || "Unknown",
                        email: booking.userEmail,
                        phone: customerData?.phone || customerData?.phoneNumber || booking.contactNumber || "N/A",
                    },
                    ownerInformation: {
                        name: ownerData?.name || carData?.ownerInformation?.name || "Unknown",
                        email: ownerData?.email || carData?.ownerEmail || "N/A",
                        phone: ownerData?.phone || ownerData?.phoneNumber || carData?.ownerInformation?.phone || "N/A",
                    },
                };
            })
        );

        return { bookings, meta: getMeta(total) };
    },

    async getAllPayments(queryParams) {
        const query = {};
        const { search, paymentStatus } = queryParams;

        if (typeof search === "string" && search.trim()) {
            const sanitized = escapeRegex(search.trim());
            query.$or = [
                { userEmail: { $regex: sanitized, $options: "i" } },
                { transactionId: { $regex: sanitized, $options: "i" } },
                { stripeSessionId: { $regex: sanitized, $options: "i" } },
            ];
        }

        if (typeof paymentStatus === "string" && paymentStatus.trim()) {
            query.paymentStatus = paymentStatus.trim();
        }

        const { skip, limit, getMeta } = parsePaginationParams(queryParams, {
            defaultLimit: 10,
            maxLimit: 100,
        });

        const { total, items } = await paymentRepository.findPaymentsPaginated(query, skip, limit);
        return { payments: items, meta: getMeta(total) };
    },
};
