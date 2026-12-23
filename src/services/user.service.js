import { hashPassword, verifyPassword } from "better-auth/crypto";
import { ObjectId } from "mongodb";
import { userRepository } from "../repositories/user.repository.js";
import { ROLES } from "../constants/roles.js";
import { AppError } from "../utils/app-error.js";
import { escapeRegex, parsePaginationParams } from "../utils/pagination.js";

export async function assertAdminDemotionAllowed(targetUserId, newRole, requestingAdminId = null) {
    if (newRole === ROLES.ADMIN) {
        return { allowed: true };
    }

    if (!ObjectId.isValid(targetUserId)) {
        return { allowed: false, statusCode: 400, message: "Invalid user ID" };
    }

    const targetUser = await userRepository.findUserRoleAndStatusById(targetUserId);

    if (!targetUser) {
        return { allowed: false, statusCode: 404, message: "User not found" };
    }

    if (targetUser.role === ROLES.ADMIN) {
        const otherAdmins = await userRepository.countOtherAdmins(targetUserId);

        if (otherAdmins === 0) {
            return {
                allowed: false,
                statusCode: 400,
                message: "Cannot demote the last remaining admin",
            };
        }

        if (requestingAdminId && requestingAdminId === targetUserId && otherAdmins === 0) {
            return {
                allowed: false,
                statusCode: 400,
                message: "Cannot demote yourself when you are the sole administrator",
            };
        }
    }

    return { allowed: true };
}

export const userService = {
    async listUsers(queryParams) {
        const query = {};
        const { search, role } = queryParams;

        if (typeof search === "string" && search.trim()) {
            const sanitized = escapeRegex(search.trim());
            query.$or = [
                { name: { $regex: sanitized, $options: "i" } },
                { email: { $regex: sanitized, $options: "i" } },
            ];
        }

        if (typeof role === "string" && role.trim()) {
            query.role = role.trim();
        }

        const { skip, limit, getMeta } = parsePaginationParams(queryParams, {
            defaultLimit: 10,
            maxLimit: 100,
        });

        const { total, items } = await userRepository.findUsersPaginated(query, skip, limit);
        return { users: items, meta: getMeta(total) };
    },

    async getProfile(userId) {
        if (!userId || !ObjectId.isValid(userId)) {
            throw new AppError(400, "Invalid user ID");
        }

        const profile = await userRepository.findUserById(userId, {
            name: 1,
            email: 1,
            image: 1,
            phoneNumber: 1,
            address: 1,
            role: 1,
            createdAt: 1,
        });

        if (!profile) {
            throw new AppError(404, "Profile not found");
        }

        return profile;
    },

    async updateProfile(userId, updateFields) {
        if (!userId || !ObjectId.isValid(userId)) {
            throw new AppError(400, "Invalid user ID");
        }

        const updatedProfile = await userRepository.updateUserProfile(userId, updateFields);
        if (!updatedProfile) {
            throw new AppError(404, "User not found");
        }

        return updatedProfile;
    },

    async changePassword(userId, { currentPassword, newPassword }) {
        if (!userId) {
            throw new AppError(401, "Unauthorized access");
        }

        const credAccount = await userRepository.findCredentialAccountByUserId(userId);
        if (!credAccount || !credAccount.password) {
            throw new AppError(404, "Credential account not found or signed in via social login");
        }

        const isCurrentValid = await verifyPassword({
            hash: credAccount.password,
            password: currentPassword,
        });

        if (!isCurrentValid) {
            throw new AppError(400, "Incorrect current password");
        }

        const newPasswordHash = await hashPassword(newPassword);
        await userRepository.updateAccountPassword(credAccount._id, newPasswordHash);

        return { success: true };
    },

    async updateUserRole(targetUserId, newRole, callerId) {
        if (!ObjectId.isValid(targetUserId)) {
            throw new AppError(400, "Invalid user ID");
        }

        if (callerId && ObjectId.isValid(callerId)) {
            const caller = await userRepository.findUserRoleAndStatusById(callerId);
            if (!caller || caller.role !== ROLES.ADMIN) {
                throw new AppError(403, "Forbidden: Administrative privileges required");
            }
        }

        const check = await assertAdminDemotionAllowed(targetUserId, newRole, callerId);
        if (!check.allowed) {
            throw new AppError(check.statusCode || 400, check.message);
        }

        const result = await userRepository.updateUserRole(targetUserId, newRole);
        if (!result.matchedCount) {
            throw new AppError(404, "User not found");
        }

        return { userId: targetUserId, role: newRole };
    },
};
