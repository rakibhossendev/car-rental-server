import { ownerService } from "../services/owner.service.js";
import { bookingService } from "../services/booking.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendAPIResponse } from "../utils/api-response.js";

export const ownerController = {
    getMyCars: asyncHandler(async (request, response) => {
        const { cars, meta } = await ownerService.getOwnerCars(request.user.email, request.query);
        return sendAPIResponse(response, cars, true, 200, "Owner cars fetched successfully", meta);
    }),

    getMyCarDetails: asyncHandler(async (request, response) => {
        const car = await ownerService.getOwnerCarDetails(request.params.carId, request.user.email);
        return sendAPIResponse(response, car, true, 200, "Car details fetched successfully");
    }),

    updateMyCar: asyncHandler(async (request, response) => {
        const { car, message } = await ownerService.updateOwnerCar(
            request.params.carId,
            request.user.email,
            request.validated
        );
        return sendAPIResponse(response, car, true, 200, message);
    }),

    deleteMyCar: asyncHandler(async (request, response) => {
        const result = await ownerService.deleteOwnerCar(request.params.carId, request.user.email);
        return sendAPIResponse(response, result, true, 200, "Car deleted successfully");
    }),

    getMyCarBookings: asyncHandler(async (request, response) => {
        const { bookings, meta } = await bookingService.getOwnerBookings(
            request.user.email,
            request.query
        );
        return sendAPIResponse(response, bookings, true, 200, "Owner car bookings fetched successfully", meta);
    }),
};
