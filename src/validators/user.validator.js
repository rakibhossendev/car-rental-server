import { ALL_ROLES } from "../constants/roles.js";

export function validateProfileUpdate(request) {
    const { name, image, phoneNumber, address } = request.body || {};
    const updateFields = {};

    if (name !== undefined) {
        if (typeof name !== "string" || !name.trim()) {
            return { error: "Name is required" };
        }
        updateFields.name = name.trim();
    }

    if (image !== undefined) {
        if (typeof image !== "string") {
            return { error: "Invalid profile image" };
        }
        updateFields.image = image.trim();
    }

    if (phoneNumber !== undefined) {
        if (typeof phoneNumber !== "string") {
            return { error: "Invalid phone number" };
        }
        updateFields.phoneNumber = phoneNumber.trim();
    }

    if (address !== undefined) {
        if (typeof address !== "string") {
            return { error: "Invalid address" };
        }
        updateFields.address = address.trim();
    }

    if (Object.keys(updateFields).length === 0) {
        return { error: "No profile information provided" };
    }

    return { data: updateFields };
}

export function validateChangePassword(request) {
    const { currentPassword, newPassword, confirmPassword } = request.body || {};

    if (!currentPassword || typeof currentPassword !== "string") {
        return { error: "Current password is required" };
    }
    if (!newPassword || typeof newPassword !== "string") {
        return { error: "New password is required" };
    }
    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
        return { error: "Passwords do not match" };
    }
    if (currentPassword === newPassword) {
        return { error: "New password must be different from current password" };
    }
    if (newPassword.length < 6) {
        return { error: "Password must be at least 6 characters long" };
    }
    if (!/[A-Z]/.test(newPassword)) {
        return { error: "Password must contain at least one uppercase letter" };
    }
    if (!/[a-z]/.test(newPassword)) {
        return { error: "Password must contain at least one lowercase letter" };
    }

    return { data: { currentPassword, newPassword } };
}

export function validateRoleUpdate(request) {
    const { role } = request.body || {};
    if (!ALL_ROLES.includes(role)) {
        return { error: `Invalid user role. Allowed: ${ALL_ROLES.join(", ")}` };
    }
    return { data: { role } };
}
