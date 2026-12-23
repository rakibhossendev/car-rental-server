import { carService } from "../services/car.service.js";
import { ownerService } from "../services/owner.service.js";
import { adminService } from "../services/admin.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendAPIResponse } from "../utils/api-response.js";

export const carController = {
    createCar: asyncHandler(async (request, response) => {
        const result = await carService.createCar(request.validated, request.user);
        return sendAPIResponse(
            response,
            { insertedId: result.insertedId, status: result.status },
            true,
            201,
            "Car listed successfully"
        );
    }),

    getPublicCars: asyncHandler(async (request, response) => {
        const { cars, meta } = await carService.getPublicCars(request.query);
        return sendAPIResponse(response, cars, true, 200, "Cars retrieved successfully", meta);
    }),

    getCarDetails: asyncHandler(async (request, response) => {
        const car = await carService.getCarDetails(request.params.carId, request.user);
        return sendAPIResponse(response, car, true, 200, "Car details fetched successfully");
    }),

    checkAvailability: asyncHandler(async (request, response) => {
        const { pickupDate, returnDate } = request.query;
        const availability = await carService.checkCarAvailability(
            request.params.carId,
            pickupDate,
            returnDate
        );
        return sendAPIResponse(response, availability, true, 200, "Car availability checked successfully");
    }),

    getMyCars: asyncHandler(async (request, response) => {
        const { cars, meta } = await ownerService.getOwnerCars(request.user.email, request.query);
        return sendAPIResponse(response, cars, true, 200, "Owner cars fetched successfully", meta);
    }),

    updateCarStatus: asyncHandler(async (request, response) => {
        const { status } = request.validated;
        const data = await adminService.updateCarStatus(request.params.carId, status);
        return sendAPIResponse(response, data, true, 200, "Car status updated successfully");
    }),
};
