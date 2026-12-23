export const BOOKING_STATUS = Object.freeze({
    PENDING: "Pending",
    CONFIRMED: "Confirmed",
    ACTIVE: "Active",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
});

export const ALL_BOOKING_STATUSES = Object.freeze([
    BOOKING_STATUS.PENDING,
    BOOKING_STATUS.CONFIRMED,
    BOOKING_STATUS.ACTIVE,
    BOOKING_STATUS.COMPLETED,
    BOOKING_STATUS.CANCELLED,
]);

export const RESERVING_BOOKING_STATUSES = Object.freeze([
    BOOKING_STATUS.CONFIRMED,
    BOOKING_STATUS.ACTIVE,
]);
