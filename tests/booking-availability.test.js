import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
    parseUTCDate,
    calculateRentalDuration,
    datesOverlap,
} from "../src/utils/date.utils.js";
import {
    validateCreateBooking,
    validateBookingStatusUpdate,
} from "../src/validators/booking.validator.js";

function futureDateString(daysAhead) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + daysAhead);
    return d.toISOString().slice(0, 10);
}

describe("Car Rental Date & Booking Availability Tests", () => {
    it("should parse valid YYYY-MM-DD dates and reject calendar rollover", () => {
        assert.ok(parseUTCDate("2027-05-15") instanceof Date);
        assert.equal(parseUTCDate("2027-02-31"), null);
        assert.equal(parseUTCDate("15-05-2027"), null);
        assert.equal(parseUTCDate("not-a-date"), null);
    });

    it("should calculate inclusive daily, weekly, and monthly rental durations", () => {
        const start = futureDateString(2);
        const end3Days = futureDateString(4);
        const end10Days = futureDateString(11);

        const daily = calculateRentalDuration(start, end3Days, "Daily");
        assert.equal(daily.days, 3);
        assert.equal(daily.duration, 3);

        const weekly = calculateRentalDuration(start, end10Days, "Weekly");
        assert.equal(weekly.days, 10);
        assert.equal(weekly.duration, 2);

        const monthly = calculateRentalDuration(start, end10Days, "Monthly");
        assert.equal(monthly.duration, 1);
    });

    it("should reject past pickup dates and return dates preceding pickup", () => {
        const past = "2020-01-01";
        const future = futureDateString(5);
        assert.match(calculateRentalDuration(past, future, "Daily").error, /past/i);
        assert.match(
            calculateRentalDuration(futureDateString(6), future, "Daily").error,
            /precede/i
        );
    });

    it("should accurately detect overlapping booking date ranges", () => {
        // Existing: 2027-06-10 to 2027-06-15
        assert.equal(datesOverlap("2027-06-10", "2027-06-15", "2027-06-12", "2027-06-18"), true);
        assert.equal(datesOverlap("2027-06-10", "2027-06-15", "2027-06-05", "2027-06-10"), true);
        assert.equal(datesOverlap("2027-06-10", "2027-06-15", "2027-06-15", "2027-06-20"), true);
        // Non-overlapping
        assert.equal(datesOverlap("2027-06-10", "2027-06-15", "2027-06-16", "2027-06-20"), false);
        assert.equal(datesOverlap("2027-06-10", "2027-06-15", "2027-06-01", "2027-06-09"), false);
    });

    it("should validate booking payload and booking status transitions", () => {
        const validBooking = validateCreateBooking({
            body: {
                carId: "507f1f77bcf86cd799439011",
                pickupDate: futureDateString(2),
                returnDate: futureDateString(4),
                contactNumber: "+8801712345678",
                pickupLocation: "Gulshan 2, Dhaka",
                notes: "Airport pickup",
            },
        });
        assert.equal(validBooking.error, undefined);

        const invalidCarId = validateCreateBooking({
            body: {
                carId: "bad-id",
                pickupDate: futureDateString(2),
                returnDate: futureDateString(4),
                contactNumber: "01712345678",
                pickupLocation: "Dhaka",
            },
        });
        assert.match(invalidCarId.error, /Invalid car ID/i);

        assert.equal(
            validateBookingStatusUpdate({ body: { bookingStatus: "Active" } }).error,
            undefined
        );
        assert.match(
            validateBookingStatusUpdate({ body: { bookingStatus: "Shipped" } }).error,
            /Invalid booking status/i
        );
    });
});
