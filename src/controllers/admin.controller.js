import { adminService } from "../services/admin.service.js";
import { userService } from "../services/user.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendAPIResponse } from "../utils/api-response.js";

export const adminController = {
    getAllUsers: asyncHandler(async (request, response) => {
        const { users, meta } = await userService.listUsers(request.query);
        return sendAPIResponse(response, users, true, 200, "Users fetched successfully", meta);
    }),

    getAllCars: asyncHandler(async (request, response) => {
        const { cars, meta } = await adminService.getAllCars(request.query);
        return sendAPIResponse(response, cars, true, 200, "All cars fetched successfully", meta);
    }),

    updateCarStatus: asyncHandler(async (request, response) => {
        const { status } = request.validated;
        const data = await adminService.updateCarStatus(request.params.carId, status);
        return sendAPIResponse(response, data, true, 200, "Car status updated successfully");
    }),

    updateCar: asyncHandler(async (request, response) => {
        const updatedCar = await adminService.updateCar(request.params.carId, request.validated);
        return sendAPIResponse(response, updatedCar, true, 200, "Car updated successfully");
    }),

    deleteCar: asyncHandler(async (request, response) => {
        const result = await adminService.deleteCar(request.params.carId);
        return sendAPIResponse(response, result, true, 200, "Car deleted successfully");
    }),

    getAllBookings: asyncHandler(async (request, response) => {
        const { bookings, meta } = await adminService.getAllBookings(request.query);
        return sendAPIResponse(response, bookings, true, 200, "All bookings fetched successfully", meta);
    }),

    getAllPayments: asyncHandler(async (request, response) => {
        const { payments, meta } = await adminService.getAllPayments(request.query);
        return sendAPIResponse(response, payments, true, 200, "All payments fetched successfully", meta);
    }),
};
