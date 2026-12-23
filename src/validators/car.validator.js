import {
    ALL_CAR_STATUSES,
    CAR_CATEGORIES,
    CAR_CONDITIONS,
    FUEL_TYPES,
    RENTAL_TYPES,
    TRANSMISSION_TYPES,
} from "../constants/car-status.js";

const CURRENT_MAX_YEAR = new Date().getFullYear() + 1;

export function validateCreateCar(request) {
    const data = request.body || {};
    const requiredFields = [
        "name",
        "brand",
        "model",
        "year",
        "category",
        "registrationNumber",
        "transmission",
        "fuelType",
        "seats",
        "location",
        "rentalPrice",
        "rentalType",
    ];

    for (const field of requiredFields) {
        if (data[field] === undefined || data[field] === null || String(data[field]).trim() === "") {
            return { error: `${field} is required` };
        }
    }

    if (!CAR_CATEGORIES.includes(String(data.category).trim())) {
        return { error: `Invalid category. Supported: ${CAR_CATEGORIES.join(", ")}` };
    }

    if (!TRANSMISSION_TYPES.includes(String(data.transmission).trim())) {
        return { error: `Invalid transmission. Supported: ${TRANSMISSION_TYPES.join(", ")}` };
    }

    if (!FUEL_TYPES.includes(String(data.fuelType).trim())) {
        return { error: `Invalid fuelType. Supported: ${FUEL_TYPES.join(", ")}` };
    }

    if (!RENTAL_TYPES.includes(String(data.rentalType).trim())) {
        return { error: `Invalid rentalType. Supported: ${RENTAL_TYPES.join(", ")}` };
    }

    const year = Number(data.year);
    if (!Number.isInteger(year) || year < 1980 || year > CURRENT_MAX_YEAR) {
        return { error: `Year must be an integer between 1980 and ${CURRENT_MAX_YEAR}` };
    }

    const seats = Number(data.seats);
    if (!Number.isInteger(seats) || seats < 1 || seats > 60) {
        return { error: "Seats must be an integer between 1 and 60" };
    }

    const doors = data.doors !== undefined && data.doors !== "" ? Number(data.doors) : 4;
    if (!Number.isInteger(doors) || doors < 1 || doors > 8) {
        return { error: "Doors must be an integer between 1 and 8" };
    }

    const mileage = data.mileage !== undefined && data.mileage !== "" ? Number(data.mileage) : 0;
    if (!Number.isFinite(mileage) || mileage < 0) {
        return { error: "Mileage must be a non-negative number" };
    }

    const rentalPrice = Number(data.rentalPrice);
    if (!Number.isFinite(rentalPrice) || rentalPrice <= 0) {
        return { error: "Rental price must be a positive number" };
    }

    const condition = data.condition ? String(data.condition).trim() : "Good";
    if (!CAR_CONDITIONS.includes(condition)) {
        return { error: `Invalid condition. Supported: ${CAR_CONDITIONS.join(", ")}` };
    }

    const gallery = Array.isArray(data.gallery)
        ? data.gallery.filter((url) => typeof url === "string" && url.trim()).map((url) => url.trim())
        : [];

    const carImage = typeof data.carImage === "string" ? data.carImage.trim() : "";

    return {
        data: {
            name: String(data.name).trim(),
            brand: String(data.brand).trim(),
            model: String(data.model).trim(),
            year,
            category: String(data.category).trim(),
            registrationNumber: String(data.registrationNumber).trim().toUpperCase(),
            transmission: String(data.transmission).trim(),
            fuelType: String(data.fuelType).trim(),
            seats,
            doors,
            mileage,
            color: data.color ? String(data.color).trim() : "",
            condition,
            description: data.description ? String(data.description).trim() : "",
            location: String(data.location).trim(),
            rentalPrice,
            rentalType: String(data.rentalType).trim(),
            carImage,
            gallery,
            rentalTermsAndConditions: data.rentalTermsAndConditions
                ? String(data.rentalTermsAndConditions).trim()
                : "",
            ownerInformation: {
                name: data.ownerInformation?.name ? String(data.ownerInformation.name).trim() : "",
                phone: data.ownerInformation?.phone ? String(data.ownerInformation.phone).trim() : "",
                address: data.ownerInformation?.address ? String(data.ownerInformation.address).trim() : "",
            },
        },
    };
}

const CAR_UPDATE_STRING_FIELDS = [
    "name",
    "brand",
    "model",
    "category",
    "registrationNumber",
    "transmission",
    "fuelType",
    "color",
    "condition",
    "description",
    "location",
    "rentalType",
    "carImage",
    "rentalTermsAndConditions",
];

const CAR_UPDATE_NUMBER_FIELDS = ["year", "seats", "doors", "mileage", "rentalPrice"];

export function validateUpdateCar(request, { allowOwnerInfo = true } = {}) {
    const body = request.body || {};
    const updateData = {};

    for (const field of CAR_UPDATE_STRING_FIELDS) {
        if (body[field] !== undefined) {
            if (typeof body[field] !== "string") {
                return { error: `Invalid value for ${field}` };
            }
            updateData[field] =
                field === "registrationNumber"
                    ? body[field].trim().toUpperCase()
                    : body[field].trim();
        }
    }

    for (const field of CAR_UPDATE_NUMBER_FIELDS) {
        if (body[field] !== undefined) {
            const num = Number(body[field]);
            if (!Number.isFinite(num)) {
                return { error: `Invalid value for ${field}` };
            }
            updateData[field] = num;
        }
    }

    if (body.gallery !== undefined) {
        if (!Array.isArray(body.gallery) || body.gallery.some((g) => typeof g !== "string")) {
            return { error: "Gallery must be an array of image URLs" };
        }
        updateData.gallery = body.gallery.map((g) => g.trim()).filter(Boolean);
    }

    if (updateData.category !== undefined && !CAR_CATEGORIES.includes(updateData.category)) {
        return { error: "Invalid car category" };
    }
    if (updateData.transmission !== undefined && !TRANSMISSION_TYPES.includes(updateData.transmission)) {
        return { error: "Invalid transmission type" };
    }
    if (updateData.fuelType !== undefined && !FUEL_TYPES.includes(updateData.fuelType)) {
        return { error: "Invalid fuel type" };
    }
    if (updateData.rentalType !== undefined && !RENTAL_TYPES.includes(updateData.rentalType)) {
        return { error: "Invalid rental type" };
    }
    if (
        updateData.year !== undefined &&
        (!Number.isInteger(updateData.year) || updateData.year < 1980 || updateData.year > CURRENT_MAX_YEAR)
    ) {
        return { error: "Invalid model year" };
    }
    if (
        updateData.seats !== undefined &&
        (!Number.isInteger(updateData.seats) || updateData.seats < 1 || updateData.seats > 60)
    ) {
        return { error: "Invalid seats count" };
    }
    if (
        updateData.doors !== undefined &&
        (!Number.isInteger(updateData.doors) || updateData.doors < 1 || updateData.doors > 8)
    ) {
        return { error: "Invalid doors count" };
    }
    if (updateData.mileage !== undefined && updateData.mileage < 0) {
        return { error: "Invalid mileage" };
    }
    if (updateData.rentalPrice !== undefined && updateData.rentalPrice <= 0) {
        return { error: "Invalid rental price" };
    }

    if (allowOwnerInfo && body.ownerInformation !== undefined) {
        if (typeof body.ownerInformation !== "object" || Array.isArray(body.ownerInformation)) {
            return { error: "Invalid owner information" };
        }
        for (const field of ["name", "phone", "address"]) {
            if (body.ownerInformation[field] !== undefined) {
                if (typeof body.ownerInformation[field] !== "string") {
                    return { error: `Invalid value for ownerInformation.${field}` };
                }
                updateData[`ownerInformation.${field}`] = body.ownerInformation[field].trim();
            }
        }
    }

    if (Object.keys(updateData).length === 0) {
        return { error: "No valid fields provided for update" };
    }

    return { data: updateData };
}

export function validateCarStatusUpdate(request) {
    const { status } = request.body || {};
    if (!ALL_CAR_STATUSES.includes(status)) {
        return { error: `Invalid car status. Allowed: ${ALL_CAR_STATUSES.join(", ")}` };
    }
    return { data: { status } };
}
