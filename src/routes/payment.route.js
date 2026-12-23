import { Router } from "express";
import { paymentController } from "../controllers/payment.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import { validateCreateBooking } from "../validators/booking.validator.js";
import { ROLES } from "../constants/roles.js";

const paymentRouter = Router();

paymentRouter.post(
    "/stripe",
    authenticate,
    authorize(ROLES.CUSTOMER),
    validate(validateCreateBooking),
    paymentController.createStripeCheckout
);

export const webhookRouter = Router();
webhookRouter.post("/", paymentController.handleStripeWebhook);

export default paymentRouter;
