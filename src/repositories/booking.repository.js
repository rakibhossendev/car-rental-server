import { ObjectId } from "mongodb";
import { bookings } from "../config/database.js";
import { BOOKING_STATUS, RESERVING_BOOKING_STATUSES } from "../constants/booking-status.js";
import { PAYMENT_STATUS } from "../constants/payment-status.js";

export const bookingRepository = {
    async createBooking(bookingData, session = undefined) {
        const options = session ? { session } : {};
        const result = await bookings.insertOne(bookingData, options);
        return {
            _id: result.insertedId,
            ...bookingData,
        };
    },

    async findBookingById(bookingId, session = undefined) {
        if (!ObjectId.isValid(bookingId)) return null;
        const options = session ? { session } : {};
        return bookings.findOne({ _id: new ObjectId(bookingId) }, options);
    },

    /**
     * Finds bookings for the same car that overlap [pickupDate, returnDate]
     * and actively reserve the vehicle (Confirmed, Active, or non-expired Pending).
     */
    async findOverlappingBookings(carId, pickupDate, returnDate, options = {}) {
        const {
            excludeBookingId = null,
            pendingCutoffDate = null,
            session = undefined,
        } = options;

        const carObjectId = typeof carId === "string" ? new ObjectId(carId) : carId;

        const statusConditions = [
            { bookingStatus: { $in: RESERVING_BOOKING_STATUSES } },
        ];

        if (pendingCutoffDate) {
            statusConditions.push({
                bookingStatus: BOOKING_STATUS.PENDING,
                paymentStatus: PAYMENT_STATUS.PENDING,
                createdAt: { $gte: pendingCutoffDate },
            });
        }

        const query = {
            carId: carObjectId,
            pickupDate: { $lte: returnDate },
            returnDate: { $gte: pickupDate },
            $or: statusConditions,
        };

        if (excludeBookingId && ObjectId.isValid(excludeBookingId)) {
            query._id = { $ne: new ObjectId(excludeBookingId) };
        }

        const findOptions = session ? { session } : {};
        return bookings.find(query, findOptions).toArray();
    },

    async updateBookingStripeSession(bookingId, stripeSessionId) {
        if (!ObjectId.isValid(bookingId)) return null;
        return bookings.updateOne(
            { _id: new ObjectId(bookingId) },
            { $set: { stripeSessionId, updatedAt: new Date() } }
        );
    },

    async markBookingPaidAndConfirmed(bookingId, session = undefined) {
        const options = session ? { session } : {};
        return bookings.updateOne(
            {
                _id: typeof bookingId === "string" ? new ObjectId(bookingId) : bookingId,
                paymentStatus: { $ne: PAYMENT_STATUS.PAID },
            },
            {
                $set: {
                    paymentStatus: PAYMENT_STATUS.PAID,
                    bookingStatus: BOOKING_STATUS.CONFIRMED,
                    paidAt: new Date(),
                    updatedAt: new Date(),
                },
            },
            options
        );
    },

    async markBookingPaymentFailed(bookingId, session = undefined) {
        const options = session ? { session } : {};
        return bookings.updateOne(
            {
                _id: typeof bookingId === "string" ? new ObjectId(bookingId) : bookingId,
                paymentStatus: { $ne: PAYMENT_STATUS.PAID },
            },
            {
                $set: {
                    paymentStatus: PAYMENT_STATUS.FAILED,
                    updatedAt: new Date(),
                },
            },
            options
        );
    },

    async updateBookingStatus(bookingId, bookingStatus) {
        if (!ObjectId.isValid(bookingId)) return null;
        const result = await bookings.updateOne(
            { _id: new ObjectId(bookingId) },
            { $set: { bookingStatus, updatedAt: new Date() } }
        );
        if (!result.matchedCount) return null;
        return this.findBookingById(bookingId);
    },

    async findBookingsPaginated(query, skip, limit, projection = undefined) {
        const findOptions = projection ? { projection } : {};
        const [total, items] = await Promise.all([
            bookings.countDocuments(query),
            bookings
                .find(query, findOptions)
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit)
                .toArray(),
        ]);
        return { total, items };
    },

    async countCompletedPaidBookings() {
        return bookings.countDocuments({
            bookingStatus: BOOKING_STATUS.COMPLETED,
            paymentStatus: PAYMENT_STATUS.PAID,
        });
    },
};
