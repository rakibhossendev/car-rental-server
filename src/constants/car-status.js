export const CAR_STATUS = Object.freeze({
    PENDING: "Pending",
    APPROVED: "Approved",
    REJECTED: "Rejected",
});

export const ALL_CAR_STATUSES = Object.freeze([
    CAR_STATUS.PENDING,
    CAR_STATUS.APPROVED,
    CAR_STATUS.REJECTED,
]);

export const CAR_CATEGORIES = Object.freeze([
    "Sedan",
    "SUV",
    "Hatchback",
    "Coupe",
    "Luxury",
    "Convertible",
    "Van / MPV",
    "Pickup / Truck",
    "Electric / Hybrid",
]);

export const TRANSMISSION_TYPES = Object.freeze([
    "Automatic",
    "Manual",
]);

export const FUEL_TYPES = Object.freeze([
    "Petrol",
    "Diesel",
    "Hybrid",
    "Electric",
    "CNG",
]);

export const RENTAL_TYPES = Object.freeze([
    "Daily",
    "Weekly",
    "Monthly",
]);

export const CAR_CONDITIONS = Object.freeze([
    "New",
    "Like New",
    "Good",
    "Fair",
    "Used",
]);
