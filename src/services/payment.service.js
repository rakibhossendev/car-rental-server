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

        switch (event.type) {
            case "checkout.session.completed":
                return paymentService.handleCheckoutSessionCompleted(event.data.object);
            case "payment_intent.succeeded":
                return paymentService.handlePaymentIntentSucceeded(event.data.object);
            case "payment_intent.payment_failed":
                return paymentService.handlePaymentIntentFailed(event.data.object);
            default:
                return { received: true };
        }
    },

    async handleCheckoutSessionCompleted(session) {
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

    async handlePaymentIntentSucceeded(paymentIntent) {
        const bookingId = paymentIntent.metadata?.bookingId;
        if (!bookingId) {
            // Not created by our checkout flow — acknowledge without side effects
            return { received: true, message: "Payment intent is not linked to a booking" };
        }
        if (!ObjectId.isValid(bookingId)) {
            throw new AppError(400, "Invalid booking ID in webhook metadata");
        }

        const dbSession = client.startSession();
        try {
            await dbSession.withTransaction(async () => {
                const booking = await bookingRepository.findBookingById(bookingId, dbSession);
                if (!booking) {
                    throw new AppError(404, "Booking not found");
                }

                // Idempotency: skip if already paid (duplicate event, or
                // checkout.session.completed already confirmed this booking)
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

                // The checkout session id is stored on the booking at session
                // creation and is the unique key of the payments collection.
                if (booking.stripeSessionId) {
                    await paymentRepository.upsertPaymentBySessionId(
                        booking.stripeSessionId,
                        {
                            bookingId: booking._id,
                            carId: booking.carId,
                            userEmail: booking.userEmail,
                            stripeSessionId: booking.stripeSessionId,
                            transactionId: paymentIntent.id,
                            amount: paymentIntent.amount / 100,
                            currency: paymentIntent.currency,
                            paymentStatus: PAYMENT_STATUS.PAID,
                            createdAt: new Date(),
                        },
                        dbSession
                    );
                }
            });

            return { received: true, message: "Payment processed successfully" };
        } finally {
            await dbSession.endSession();
        }
    },

    async handlePaymentIntentFailed(paymentIntent) {
        const bookingId = paymentIntent.metadata?.bookingId;
        if (!bookingId) {
            // Not created by our checkout flow — acknowledge without side effects
            return { received: true, message: "Payment intent is not linked to a booking" };
        }
        if (!ObjectId.isValid(bookingId)) {
            throw new AppError(400, "Invalid booking ID in webhook metadata");
        }

        const dbSession = client.startSession();
        try {
            await dbSession.withTransaction(async () => {
                const booking = await bookingRepository.findBookingById(bookingId, dbSession);
                if (!booking) {
                    throw new AppError(404, "Booking not found");
                }

                // Never regress a paid booking (Stripe can emit a failure for an
                // earlier payment attempt of the same checkout session)
                if (booking.paymentStatus === PAYMENT_STATUS.PAID) {
                    return;
                }

                // Marks paymentStatus "Failed" only while not Paid; a later
                // successful attempt can still upgrade the booking. No payments
                // record is written here: the payments collection is keyed by
                // stripeSessionId (setOnInsert), so a Failed record would make
                // the eventual Paid upsert a silent no-op.
                await bookingRepository.markBookingPaymentFailed(booking._id, dbSession);
            });

            return { received: true, message: "Payment failure recorded" };
        } finally {
            await dbSession.endSession();
        }
    },
};
