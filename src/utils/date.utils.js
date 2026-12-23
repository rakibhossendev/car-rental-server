const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates strict YYYY-MM-DD format and parses as UTC midnight.
 * Returns null if invalid.
 */
export function parseUTCDate(dateStr) {
    if (typeof dateStr !== "string" || !DATE_PATTERN.test(dateStr.trim())) {
        return null;
    }
    const trimmed = dateStr.trim();
    const parsed = new Date(`${trimmed}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime())) {
        return null;
    }
    // Verify calendar rollover didn't happen (e.g. 2026-02-31)
    if (parsed.toISOString().slice(0, 10) !== trimmed) {
        return null;
    }
    return parsed;
}

/**
 * Returns today's date in UTC as a Date at 00:00:00Z.
 */
export function getTodayUTC() {
    const todayStr = new Date().toISOString().slice(0, 10);
    return new Date(`${todayStr}T00:00:00Z`);
}

/**
 * Validates pickup and return dates and computes rental days and billing duration.
 * Throws descriptive message or returns { days, duration } or { error }.
 */
export function calculateRentalDuration(pickupDateStr, returnDateStr, rentalType = "Daily") {
    const pickup = parseUTCDate(pickupDateStr);
    const dropoff = parseUTCDate(returnDateStr);

    if (!pickup || !dropoff) {
        return { error: "Invalid rental dates. Expected YYYY-MM-DD format." };
    }

    const today = getTodayUTC();
    if (pickup < today) {
        return { error: "Pickup date cannot be in the past." };
    }

    if (dropoff < pickup) {
        return { error: "Return date cannot precede pickup date." };
    }

    const days = Math.floor((dropoff.getTime() - pickup.getTime()) / 86400000) + 1;

    let duration = 0;
    if (rentalType === "Daily") {
        duration = days;
    } else if (rentalType === "Weekly") {
        duration = Math.ceil(days / 7);
    } else if (rentalType === "Monthly") {
        duration = Math.ceil(days / 30);
    } else {
        return { error: "Invalid rental type" };
    }

    return { days, duration };
}

/**
 * Checks if two inclusive YYYY-MM-DD date ranges overlap:
 * existingPickupDate <= requestedReturnDate && existingReturnDate >= requestedPickupDate
 */
export function datesOverlap(existingPickupDate, existingReturnDate, requestedPickupDate, requestedReturnDate) {
    return (
        String(existingPickupDate) <= String(requestedReturnDate) &&
        String(existingReturnDate) >= String(requestedPickupDate)
    );
}
