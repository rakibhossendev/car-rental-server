import { ObjectId } from "mongodb";
import { ALL_BOOKING_STATUSES } from "../constants/booking-status.js";
import { parseUTCDate } from "../utils/date.utils.js";

export function validateCreateBooking(request) {
    const { carId, pickupDate, returnDate, contactNumber, pickupLocation, notes } = request.body || {};

    if (!carId || !ObjectId.isValid(carId)) {
        return { error: "Invalid car ID" };
    }

    if (!pickupDate || !returnDate || !parseUTCDate(pickupDate) || !parseUTCDate(returnDate)) {
        return { error: "Valid pickupDate and returnDate (YYYY-MM-DD) are required" };
    }

    if (typeof contactNumber !== "string" || !contactNumber.trim()) {
        return { error: "Contact number is required" };
    }

    if (typeof pickupLocation !== "string" || !pickupLocation.trim()) {
        return { error: "Pickup or delivery location is required" };
    }

    return {
        data: {
            carId,
            pickupDate: String(pickupDate).trim(),
            returnDate: String(returnDate).trim(),
            contactNumber: contactNumber.trim().slice(0, 30),
            pickupLocation: pickupLocation.trim().slice(0, 300),
            notes: typeof notes === "string" ? notes.trim().slice(0, 500) : "",
        },
    };
}

export function validateBookingStatusUpdate(request) {
    const { bookingStatus } = request.body || {};
    if (!ALL_BOOKING_STATUSES.includes(bookingStatus)) {
        return { error: `Invalid booking status. Allowed: ${ALL_BOOKING_STATUSES.join(", ")}` };
    }
    return { data: { bookingStatus } };
}
