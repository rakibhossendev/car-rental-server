import { ObjectId } from "mongodb";
import { bookingRepository } from "../repositories/booking.repository.js";
import { carRepository } from "../repositories/car.repository.js";
import { userRepository } from "../repositories/user.repository.js";
import { BOOKING_STATUS } from "../constants/booking-status.js";
import { CAR_STATUS } from "../constants/car-status.js";
import { PAYMENT_STATUS } from "../constants/payment-status.js";
import { ROLES } from "../constants/roles.js";
import { AppError } from "../utils/app-error.js";
import { calculateRentalDuration } from "../utils/date.utils.js";
import { escapeRegex, parsePaginationParams } from "../utils/pagination.js";
import { env } from "../config/environment.js";

export const bookingService = {
    async createPendingBooking(payload, userEmail, userId) {
        const { carId, pickupDate, returnDate, contactNumber, pickupLocation, notes } = payload;

        const car = await carRepository.findCarById(carId);
        if (!car) {
            throw new AppError(404, "Car not found");
        }

        if (car.status !== CAR_STATUS.APPROVED) {
            throw new AppError(400, "Car is not approved for rental");
        }

        if (car.ownerEmail && car.ownerEmail === userEmail) {
            throw new AppError(400, "You cannot book your own car");
        }

        const durationResult = calculateRentalDuration(pickupDate, returnDate, car.rentalType);
        if (durationResult.error) {
            throw new AppError(400, durationResult.error);
        }

        // Prevent double booking across Confirmed, Active, and non-expired Pending holds
        const pendingCutoffDate = new Date(Date.now() - env.BOOKING_PENDING_HOLD_MINUTES * 60 * 1000);
        const overlapping = await bookingRepository.findOverlappingBookings(
            car._id,
            pickupDate,
            returnDate,
            { pendingCutoffDate }
        );

        if (overlapping.length > 0) {
            throw new AppError(409, "Car is already booked for the selected dates");
        }

        const totalPay = car.rentalPrice * durationResult.duration;

        const booking = {
            carId: car._id,
            carName: car.name,
            brand: car.brand,
            model: car.model,
            registrationNumber: car.registrationNumber,
            ownerEmail: car.ownerEmail,
            userId: userId || "",
            userEmail,
            pickupDate,
            returnDate,
            rentalDays: durationResult.days,
            rentalDuration: durationResult.duration,
            rentalType: car.rentalType,
            totalPay,
            contactNumber,
            pickupLocation,
            notes,
            bookingStatus: BOOKING_STATUS.PENDING,
            paymentStatus: PAYMENT_STATUS.PENDING,
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        const createdBooking = await bookingRepository.createBooking(booking);
        return { booking: createdBooking, car };
    },

    async getCustomerBookings(userEmail, queryParams) {
        if (!userEmail) {
            throw new AppError(401, "Unauthorized access");
        }

        const query = { userEmail };
        const { search, bookingStatus, paymentStatus } = queryParams;

        if (typeof search === "string" && search.trim()) {
            const sanitized = escapeRegex(search.trim());
            query.$or = [
                { carName: { $regex: sanitized, $options: "i" } },
                { brand: { $regex: sanitized, $options: "i" } },
                { model: { $regex: sanitized, $options: "i" } },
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
        return { bookings: items, meta: getMeta(total) };
    },

    async getBookingById(bookingId, authenticatedUser) {
        if (!ObjectId.isValid(bookingId)) {
            throw new AppError(400, "Invalid booking ID");
        }

        const booking = await bookingRepository.findBookingById(bookingId);
        if (!booking) {
            throw new AppError(404, "Booking not found");
        }

        const role = authenticatedUser?.role;
        const email = authenticatedUser?.email;

        if (role === ROLES.CUSTOMER && booking.userEmail !== email) {
            throw new AppError(403, "Forbidden: You can only access your own bookings");
        }

        if (role === ROLES.OWNER) {
            const car = await carRepository.findCarById(booking.carId.toString());
            if (!car || car.ownerEmail !== email) {
                throw new AppError(403, "Forbidden: You can only access bookings for your own cars");
            }
        }

        return booking;
    },

    async getOwnerBookings(ownerEmail, queryParams) {
        const ownerCars = await carRepository.findOwnerCars(ownerEmail);

        const { skip, limit, getMeta } = parsePaginationParams(queryParams, {
            defaultLimit: 10,
            maxLimit: 100,
        });

        if (ownerCars.length === 0) {
            return { bookings: [], meta: getMeta(0) };
        }

        const carIds = ownerCars.map((c) => c._id);
        const query = { carId: { $in: carIds } };

        if (typeof queryParams.bookingStatus === "string" && queryParams.bookingStatus.trim()) {
            query.bookingStatus = queryParams.bookingStatus.trim();
        }

        const { total, items } = await bookingRepository.findBookingsPaginated(query, skip, limit);

        const rentalData = await Promise.all(
            items.map(async (booking) => {
                const customer = await userRepository.findUserByEmail(booking.userEmail, {
                    name: 1,
                    phone: 1,
                    phoneNumber: 1,
                });
                const carData = ownerCars.find(
                    (c) => c._id.toString() === booking.carId.toString()
                );

                return {
                    _id: booking._id,
                    customerInformation: {
                        name: customer?.name || "Unknown Customer",
                        email: booking.userEmail,
                        phone: customer?.phone || customer?.phoneNumber || booking.contactNumber || "N/A",
                    },
                    carInformation: {
                        carId: booking.carId,
                        name: carData?.name || booking.carName,
                        brand: carData?.brand || booking.brand || "",
                        model: carData?.model || booking.model || "",
                        registrationNumber: carData?.registrationNumber || booking.registrationNumber || "",
                        carImage: carData?.carImage || "",
                    },
                    rentalDuration: {
                        pickupDate: booking.pickupDate,
                        returnDate: booking.returnDate,
                        duration: booking.rentalDuration,
                        rentalType: booking.rentalType,
                    },
                    bookingAmount: booking.totalPay,
                    paymentStatus: booking.paymentStatus,
                    bookingStatus: booking.bookingStatus,
                    createdAt: booking.createdAt,
                };
            })
        );

        return { bookings: rentalData, meta: getMeta(total) };
    },

    async updateBookingStatus(bookingId, newStatus, authenticatedUser) {
        if (!ObjectId.isValid(bookingId)) {
            throw new AppError(400, "Invalid booking ID");
        }

        const booking = await bookingRepository.findBookingById(bookingId);
        if (!booking) {
            throw new AppError(404, "Booking not found");
        }

        const role = authenticatedUser?.role;
        const email = authenticatedUser?.email;

        if (role === ROLES.CUSTOMER) {
            if (booking.userEmail !== email) {
                throw new AppError(403, "Forbidden: You can only update your own booking");
            }
            if (newStatus !== BOOKING_STATUS.CANCELLED || booking.paymentStatus === PAYMENT_STATUS.PAID) {
                throw new AppError(403, "Customers can only cancel unpaid pending bookings");
            }
        } else if (role === ROLES.OWNER) {
            const car = await carRepository.findCarById(booking.carId.toString());
            if (!car || car.ownerEmail !== email) {
                throw new AppError(403, "Forbidden: You can only update bookings for your own cars");
            }
            if (![BOOKING_STATUS.ACTIVE, BOOKING_STATUS.COMPLETED, BOOKING_STATUS.CANCELLED].includes(newStatus)) {
                throw new AppError(400, "Owners can only mark bookings as Active, Completed, or Cancelled");
            }
        } else if (role !== ROLES.ADMIN) {
            throw new AppError(403, "Forbidden");
        }

        const updated = await bookingRepository.updateBookingStatus(bookingId, newStatus);
        return updated;
    },
};
