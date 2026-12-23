import { paymentService } from "../services/payment.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendAPIResponse } from "../utils/api-response.js";

export const paymentController = {
    createStripeCheckout: asyncHandler(async (request, response) => {
        const result = await paymentService.createStripeCheckoutSession(
            request.validated,
            request.user
        );
        return sendAPIResponse(
            response,
            result,
            true,
            200,
            "Stripe checkout session created successfully"
        );
    }),

    handleStripeWebhook: asyncHandler(async (request, response) => {
        const signature = request.headers["stripe-signature"];
        const result = await paymentService.handleStripeWebhook(request.body, signature);
        return response.status(200).json(result);
    }),
};
