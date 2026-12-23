import { bookingService } from "../services/booking.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendAPIResponse } from "../utils/api-response.js";

export const bookingController = {
    createBooking: asyncHandler(async (request, response) => {
        const userEmail = request.user?.email;
        const userId = request.user?.sub || request.user?.id;
        const { booking } = await bookingService.createPendingBooking(
            request.validated,
            userEmail,
            userId
        );
        return sendAPIResponse(response, booking, true, 201, "Booking created successfully");
    }),

    getMyBookings: asyncHandler(async (request, response) => {
        const { bookings, meta } = await bookingService.getCustomerBookings(
            request.user?.email,
            request.query
        );
        return sendAPIResponse(response, bookings, true, 200, "My bookings fetched successfully", meta);
    }),

    getOwnerBookings: asyncHandler(async (request, response) => {
        const { bookings, meta } = await bookingService.getOwnerBookings(
            request.user?.email,
            request.query
        );
        return sendAPIResponse(response, bookings, true, 200, "Owner bookings fetched successfully", meta);
    }),

    getBookingById: asyncHandler(async (request, response) => {
        const booking = await bookingService.getBookingById(request.params.bookingId, request.user);
        return sendAPIResponse(response, booking, true, 200, "Booking fetched successfully");
    }),

    updateBookingStatus: asyncHandler(async (request, response) => {
        const { bookingStatus } = request.validated;
        const updated = await bookingService.updateBookingStatus(
            request.params.bookingId,
            bookingStatus,
            request.user
        );
        return sendAPIResponse(response, updated, true, 200, "Booking status updated successfully");
    }),
};
