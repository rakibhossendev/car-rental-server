import { ObjectId } from "mongodb";
import { client } from "../config/database.js";
import { env } from "../config/environment.js";
import { stripe } from "../config/stripe.js";
import { bookingRepository } from "../repositories/booking.repository.js";
import { paymentRepository } from "../repositories/payment.repository.js";
import { bookingService } from "./booking.service.js";
import { PAYMENT_STATUS } from "../constants/payment-status.js";
import { AppError } from "../utils/app-error.js";

export const paymentService = {
    async createStripeCheckoutSession(payload, authenticatedUser) {
        const userEmail = authenticatedUser?.email;
        const userId = authenticatedUser?.sub || authenticatedUser?.id;

        if (!userEmail) {
            throw new AppError(401, "Unauthorized user");
        }

        const { booking, car } = await bookingService.createPendingBooking(payload, userEmail, userId);

        const session = await stripe.checkout.sessions.create({
            line_items: [
                {
                    price_data: {
                        currency: "bdt",
                        product_data: {
                            name: `${car.name} (${car.brand} ${car.model})`,
                        },
                        unit_amount: Math.round(booking.totalPay * 100),
                    },
                    quantity: 1,
                },
            ],
            mode: "payment",
            success_url: `${env.CLIENT_SIDE_BASE_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${env.CLIENT_SIDE_BASE_URL}/cancel`,
            metadata: {
                bookingId: booking._id.toString(),
                carId: car._id.toString(),
                userEmail,
            },
            payment_intent_data: {
                metadata: {
                    bookingId: booking._id.toString(),
                },
            },
        });

        await bookingRepository.updateBookingStripeSession(booking._id.toString(), session.id);

        return {
            checkoutUrl: session.url,
            bookingId: booking._id,
        };
    },

    async handleStripeWebhook(rawBody, signature) {
        let event;
        try {
            event = stripe.webhooks.constructEvent(
                rawBody,
                signature,
                env.STRIPE_WEBHOOK_SECRET
            );
        } catch (error) {
            throw new AppError(400, `Invalid webhook signature: ${error.message}`);
        }

        if (event.type !== "checkout.session.completed") {
            return { received: true };
        }

        const session = event.data.object;

        if (session.payment_status !== "paid") {
            return { received: true, message: "Payment is not completed" };
        }

        const bookingId = session.metadata?.bookingId;
        if (!bookingId || !ObjectId.isValid(bookingId)) {
            throw new AppError(400, "Invalid booking ID in webhook metadata");
        }

        const dbSession = client.startSession();
        try {
            await dbSession.withTransaction(async () => {
                const booking = await bookingRepository.findBookingById(bookingId, dbSession);
                if (!booking) {
                    throw new AppError(404, "Booking not found");
                }

                // Idempotency: skip if already paid
                if (booking.paymentStatus === PAYMENT_STATUS.PAID) {
                    return;
                }

                // Re-verify no confirmed/active booking overlaps these dates before confirming
                const overlapping = await bookingRepository.findOverlappingBookings(
                    booking.carId,
                    booking.pickupDate,
                    booking.returnDate,
                    { excludeBookingId: booking._id.toString(), session: dbSession }
                );

                if (overlapping.length > 0) {
                    throw new AppError(409, "Car was booked for overlapping dates by another confirmed reservation");
                }

                await bookingRepository.markBookingPaidAndConfirmed(booking._id, dbSession);

                await paymentRepository.upsertPaymentBySessionId(
                    session.id,
                    {
                        bookingId: booking._id,
                        carId: booking.carId,
                        userEmail: booking.userEmail,
                        stripeSessionId: session.id,
                        transactionId: session.payment_intent,
                        amount: session.amount_total / 100,
                        currency: session.currency,
                        paymentStatus: PAYMENT_STATUS.PAID,
                        createdAt: new Date(),
                    },
                    dbSession
                );
            });

            return { received: true, message: "Payment processed successfully" };
        } finally {
            await dbSession.endSession();
        }
    },
};
