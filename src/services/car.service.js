import { ObjectId } from "mongodb";
import { carRepository } from "../repositories/car.repository.js";
import { bookingRepository } from "../repositories/booking.repository.js";
import { CAR_STATUS } from "../constants/car-status.js";
import { ROLES } from "../constants/roles.js";
import { AppError } from "../utils/app-error.js";
import { escapeRegex, parsePaginationParams } from "../utils/pagination.js";
import { calculateRentalDuration } from "../utils/date.utils.js";
import { env } from "../config/environment.js";

export const carService = {
    async createCar(payload, authenticatedUser) {
        const ownerEmail = authenticatedUser?.email;
        const ownerId = authenticatedUser?.sub || authenticatedUser?.id || "";

        if (!ownerEmail) {
            throw new AppError(401, "Unauthorized user");
        }

        const existingReg = await carRepository.findCarByRegistrationNumber(payload.registrationNumber);
        if (existingReg) {
            throw new AppError(409, "A vehicle with this registration number is already listed");
        }

        const newCar = {
            ownerId,
            ownerEmail,
            ...payload,
            ownerInformation: {
                name: payload.ownerInformation?.name || authenticatedUser?.name || "",
                email: ownerEmail,
                phone: payload.ownerInformation?.phone || "",
                address: payload.ownerInformation?.address || "",
            },
            status: CAR_STATUS.PENDING,
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        const created = await carRepository.createCar(newCar);
        return { insertedId: created._id, status: created.status, car: created };
    },

    async getPublicCars(queryParams) {
        const query = { status: CAR_STATUS.APPROVED };
        const { search, category, transmission, fuelType, seats, rentalType, minPrice, maxPrice, sort } = queryParams;

        if (typeof search === "string" && search.trim()) {
            const sanitized = escapeRegex(search.trim());
            query.$or = [
                { name: { $regex: sanitized, $options: "i" } },
                { brand: { $regex: sanitized, $options: "i" } },
                { model: { $regex: sanitized, $options: "i" } },
                { location: { $regex: sanitized, $options: "i" } },
            ];
        }

        if (typeof category === "string" && category.trim()) {
            query.category = category.trim();
        }
        if (typeof transmission === "string" && transmission.trim()) {
            query.transmission = transmission.trim();
        }
        if (typeof fuelType === "string" && fuelType.trim()) {
            query.fuelType = fuelType.trim();
        }
        if (typeof rentalType === "string" && rentalType.trim()) {
            query.rentalType = rentalType.trim();
        }
        if (seats !== undefined && !isNaN(Number(seats)) && Number(seats) > 0) {
            query.seats = { $gte: Number(seats) };
        }

        if (minPrice !== undefined || maxPrice !== undefined) {
            query.rentalPrice = {};
            if (minPrice !== undefined && !isNaN(Number(minPrice))) {
                query.rentalPrice.$gte = Number(minPrice);
            }
            if (maxPrice !== undefined && !isNaN(Number(maxPrice))) {
                query.rentalPrice.$lte = Number(maxPrice);
            }
            if (Object.keys(query.rentalPrice).length === 0) {
                delete query.rentalPrice;
            }
        }

        let sortQuery = { createdAt: -1, _id: -1 };
        if (sort === "price-asc") {
            sortQuery = { rentalPrice: 1, _id: -1 };
        } else if (sort === "price-desc") {
            sortQuery = { rentalPrice: -1, _id: -1 };
        } else if (sort === "recent" || sort === "newest") {
            sortQuery = { createdAt: -1, _id: -1 };
        }

        const { skip, limit, getMeta } = parsePaginationParams(queryParams, {
            defaultLimit: 12,
            maxLimit: 100,
        });

        const { total, items } = await carRepository.findCarsPaginated(query, sortQuery, skip, limit);
        return { cars: items, meta: getMeta(total) };
    },

    async getCarDetails(carId, authenticatedUser) {
        if (!ObjectId.isValid(carId)) {
            throw new AppError(400, "Invalid car ID");
        }

        const filterExtras = authenticatedUser?.role === ROLES.ADMIN ? {} : { status: CAR_STATUS.APPROVED };
        const car = await carRepository.findCarById(carId, filterExtras);

        if (!car) {
            throw new AppError(404, "Car not found");
        }

        return car;
    },

    async checkCarAvailability(carId, pickupDate, returnDate) {
        if (!ObjectId.isValid(carId)) {
            throw new AppError(400, "Invalid car ID");
        }

        const car = await carRepository.findCarById(carId, { status: CAR_STATUS.APPROVED });
        if (!car) {
            throw new AppError(404, "Approved car not found");
        }

        const durationResult = calculateRentalDuration(pickupDate, returnDate, car.rentalType);
        if (durationResult.error) {
            throw new AppError(400, durationResult.error);
        }

        const pendingCutoffDate = new Date(Date.now() - env.BOOKING_PENDING_HOLD_MINUTES * 60 * 1000);
        const overlapping = await bookingRepository.findOverlappingBookings(
            car._id,
            pickupDate,
            returnDate,
            { pendingCutoffDate }
        );

        const isAvailable = overlapping.length === 0;
        const estimatedTotal = car.rentalPrice * durationResult.duration;

        return {
            carId: car._id,
            available: isAvailable,
            days: durationResult.days,
            rentalDuration: durationResult.duration,
            rentalType: car.rentalType,
            estimatedTotal,
        };
    },
};
