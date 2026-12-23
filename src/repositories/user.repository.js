import { ObjectId } from "mongodb";
import { user, account } from "../config/database.js";
import { ROLES } from "../constants/roles.js";

const SAFE_USER_PROJECTION = {
    name: 1,
    email: 1,
    emailVerified: 1,
    image: 1,
    role: 1,
    phoneNumber: 1,
    address: 1,
    isBlocked: 1,
    status: 1,
    createdAt: 1,
    updatedAt: 1,
};

export const userRepository = {
    async findUsersPaginated(query, skip, limit) {
        const [total, items] = await Promise.all([
            user.countDocuments(query),
            user
                .find(query, { projection: SAFE_USER_PROJECTION })
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit)
                .toArray(),
        ]);
        return { total, items };
    },

    async findUserById(userId, projection = SAFE_USER_PROJECTION) {
        if (!ObjectId.isValid(userId)) return null;
        return user.findOne({ _id: new ObjectId(userId) }, { projection });
    },

    async findUserByEmail(email, projection = SAFE_USER_PROJECTION) {
        if (!email) return null;
        return user.findOne({ email }, { projection });
    },

    async findUserRoleAndStatusById(userId) {
        if (!ObjectId.isValid(userId)) return null;
        return user.findOne(
            { _id: new ObjectId(userId) },
            { projection: { role: 1, isBlocked: 1, status: 1 } }
        );
    },

    async countOtherAdmins(excludeUserId) {
        return user.countDocuments({
            role: ROLES.ADMIN,
            _id: { $ne: new ObjectId(excludeUserId) },
        });
    },

    async updateUserProfile(userId, updateFields) {
        if (!ObjectId.isValid(userId)) return null;
        const result = await user.updateOne(
            { _id: new ObjectId(userId) },
            { $set: { ...updateFields, updatedAt: new Date() } }
        );
        if (!result.matchedCount) return null;
        return this.findUserById(userId, {
            name: 1,
            email: 1,
            image: 1,
            phoneNumber: 1,
            address: 1,
            role: 1,
            createdAt: 1,
        });
    },

    async updateUserRole(userId, role) {
        if (!ObjectId.isValid(userId)) return { matchedCount: 0 };
        return user.updateOne(
            { _id: new ObjectId(userId) },
            { $set: { role, updatedAt: new Date() } }
        );
    },

    async findCredentialAccountByUserId(userId) {
        return account.findOne({
            userId,
            providerId: "credential",
        });
    },

    async updateAccountPassword(accountId, passwordHash) {
        return account.updateOne(
            { _id: accountId },
            {
                $set: {
                    password: passwordHash,
                    updatedAt: new Date(),
                },
            }
        );
    },

    async countUsersByRole(role) {
        return user.countDocuments({ role });
    },
};
