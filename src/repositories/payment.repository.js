import { ObjectId } from "mongodb";
import { payments } from "../config/database.js";

export const paymentRepository = {
    async upsertPaymentBySessionId(stripeSessionId, paymentData, session = undefined) {
        const options = session ? { upsert: true, session } : { upsert: true };
        return payments.updateOne(
            { stripeSessionId },
            { $setOnInsert: paymentData },
            options
        );
    },

    async findPaymentByBookingId(bookingId) {
        if (!ObjectId.isValid(bookingId)) return null;
        return payments.findOne({ bookingId: new ObjectId(bookingId) });
    },

    async findPaymentsPaginated(query, skip, limit) {
        const [total, items] = await Promise.all([
            payments.countDocuments(query),
            payments
                .find(query)
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit)
                .toArray(),
        ]);
        return { total, items };
    },
};
