import { userService } from "../services/user.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendAPIResponse } from "../utils/api-response.js";

export const userController = {
    listUsers: asyncHandler(async (request, response) => {
        const { users, meta } = await userService.listUsers(request.query);
        return sendAPIResponse(response, users, true, 200, "Users fetched successfully", meta);
    }),

    getProfile: asyncHandler(async (request, response) => {
        const userId = request.user?.sub || request.user?.id;
        const profile = await userService.getProfile(userId);
        return sendAPIResponse(response, profile, true, 200, "Profile fetched successfully");
    }),

    updateProfile: asyncHandler(async (request, response) => {
        const userId = request.user?.sub || request.user?.id;
        const updatedProfile = await userService.updateProfile(userId, request.validated);
        return sendAPIResponse(response, updatedProfile, true, 200, "Profile updated successfully");
    }),

    changePassword: asyncHandler(async (request, response) => {
        const userId = request.user?.sub || request.user?.id;
        const result = await userService.changePassword(userId, request.validated);
        return sendAPIResponse(response, result, true, 200, "Password changed successfully");
    }),

    updateUserRole: asyncHandler(async (request, response) => {
        const { userId } = request.params;
        const { role } = request.validated;
        const callerId = request.user?.sub || request.user?.id;
        await userService.updateUserRole(userId, role, callerId);
        return sendAPIResponse(response, null, true, 200, "User role updated successfully");
    }),
};
