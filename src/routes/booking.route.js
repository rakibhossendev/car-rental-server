import { Router } from "express";
import { bookingController } from "../controllers/booking.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
    validateBookingStatusUpdate,
    validateCreateBooking,
} from "../validators/booking.validator.js";
import { ROLES } from "../constants/roles.js";

const bookingRouter = Router();

bookingRouter.post(
    "/",
    authenticate,
    authorize(ROLES.CUSTOMER),
    validate(validateCreateBooking),
    bookingController.createBooking
);
bookingRouter.get(
    "/my-bookings",
    authenticate,
    authorize(ROLES.CUSTOMER),
    bookingController.getMyBookings
);
bookingRouter.get(
    "/owner-bookings",
    authenticate,
    authorize(ROLES.OWNER),
    bookingController.getOwnerBookings
);
bookingRouter.get(
    "/:bookingId",
    authenticate,
    authorize(ROLES.CUSTOMER, ROLES.OWNER, ROLES.ADMIN),
    bookingController.getBookingById
);
bookingRouter.patch(
    "/:bookingId/status",
    authenticate,
    authorize(ROLES.CUSTOMER, ROLES.OWNER, ROLES.ADMIN),
    validate(validateBookingStatusUpdate),
    bookingController.updateBookingStatus
);

export default bookingRouter;
