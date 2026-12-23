import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
    validateCreateCar,
    validateUpdateCar,
    validateCarStatusUpdate,
} from "../src/validators/car.validator.js";
import { CAR_STATUS, ALL_CAR_STATUSES } from "../src/constants/car-status.js";

describe("Car Domain Validation Unit Tests", () => {
    const validCarBody = {
        name: "Toyota Corolla Altis",
        brand: "Toyota",
        model: "Corolla",
        year: 2023,
        category: "Sedan",
        registrationNumber: "dhaka-ga-123456",
        transmission: "Automatic",
        fuelType: "Petrol",
        seats: 5,
        doors: 4,
        mileage: 15000,
        color: "Pearl White",
        location: "Dhaka, Bangladesh",
        rentalPrice: 4500,
        rentalType: "Daily",
        carImage: "https://example.com/corolla.jpg",
    };

    it("should validate and normalize a complete car payload", () => {
        const result = validateCreateCar({ body: validCarBody });
        assert.equal(result.error, undefined);
        assert.equal(result.data.registrationNumber, "DHAKA-GA-123456");
        assert.equal(result.data.year, 2023);
        assert.equal(result.data.seats, 5);
    });

    it("should reject missing required car fields", () => {
        const { registrationNumber, ...incomplete } = validCarBody;
        const result = validateCreateCar({ body: incomplete });
        assert.match(result.error, /registrationNumber is required/i);
    });

    it("should reject unsupported category, transmission, or fuelType", () => {
        assert.match(
            validateCreateCar({ body: { ...validCarBody, category: "Excavator" } }).error,
            /Invalid category/i
        );
        assert.match(
            validateCreateCar({ body: { ...validCarBody, transmission: "CVT-Invalid" } }).error,
            /Invalid transmission/i
        );
        assert.match(
            validateCreateCar({ body: { ...validCarBody, fuelType: "Nuclear" } }).error,
            /Invalid fuelType/i
        );
    });

    it("should reject invalid year, seats, or negative rentalPrice", () => {
        assert.match(
            validateCreateCar({ body: { ...validCarBody, year: 1950 } }).error,
            /Year must be/i
        );
        assert.match(
            validateCreateCar({ body: { ...validCarBody, seats: 0 } }).error,
            /Seats must be/i
        );
        assert.match(
            validateCreateCar({ body: { ...validCarBody, rentalPrice: -100 } }).error,
            /Rental price must be/i
        );
    });

    it("should whitelist allowed fields on car update and strip non-whitelisted fields", () => {
        const result = validateUpdateCar({
            body: {
                rentalPrice: 5000,
                status: "Approved", // should be ignored
                ownerEmail: "hacker@evil.com", // should be ignored
            },
        });
        assert.equal(result.error, undefined);
        assert.equal(result.data.rentalPrice, 5000);
        assert.equal(result.data.status, undefined);
        assert.equal(result.data.ownerEmail, undefined);
    });

    it("should validate car moderation status values", () => {
        assert.deepEqual(ALL_CAR_STATUSES, [
            CAR_STATUS.PENDING,
            CAR_STATUS.APPROVED,
            CAR_STATUS.REJECTED,
        ]);
        assert.equal(validateCarStatusUpdate({ body: { status: "Approved" } }).error, undefined);
        assert.match(
            validateCarStatusUpdate({ body: { status: "Deleted" } }).error,
            /Invalid car status/i
        );
    });
});
