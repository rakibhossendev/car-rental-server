export const PAYMENT_STATUS = Object.freeze({
    PENDING: "Pending",
    PAID: "Paid",
    FAILED: "Failed",
});

export const ALL_PAYMENT_STATUSES = Object.freeze([
    PAYMENT_STATUS.PENDING,
    PAYMENT_STATUS.PAID,
    PAYMENT_STATUS.FAILED,
]);
