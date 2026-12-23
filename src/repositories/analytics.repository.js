import { bookings, cars, payments, user } from "../config/database.js";
import { PAYMENT_STATUS } from "../constants/payment-status.js";

export const analyticsRepository = {
    async getAdminCounts() {
        const [totalUsers, totalCars, totalBookings, pendingApprovals, completedRentals] =
            await Promise.all([
                user.countDocuments(),
                cars.countDocuments(),
                bookings.countDocuments(),
                cars.countDocuments({ status: { $regex: /^pending$/i } }),
                bookings.countDocuments({
                    $or: [
                        { bookingStatus: "Completed" },
                        { paymentStatus: PAYMENT_STATUS.PAID, bookingStatus: "Confirmed" },
                        { paymentStatus: PAYMENT_STATUS.PAID, bookingStatus: "Active" },
                    ],
                }),
            ]);

        return { totalUsers, totalCars, totalBookings, pendingApprovals, completedRentals };
    },

    async getTotalPaidRevenue() {
        const revenueAgg = await payments
            .aggregate([
                { $match: { paymentStatus: PAYMENT_STATUS.PAID } },
                { $group: { _id: null, total: { $sum: "$amount" } } },
            ])
            .toArray();

        let totalRevenue = revenueAgg[0]?.total || 0;

        if (totalRevenue === 0) {
            const bookingRevenueAgg = await bookings
                .aggregate([
                    { $match: { paymentStatus: PAYMENT_STATUS.PAID } },
                    { $group: { _id: null, total: { $sum: "$totalPay" } } },
                ])
                .toArray();
            totalRevenue = bookingRevenueAgg[0]?.total || 0;
        }

        return totalRevenue;
    },

    async getAllPaidBookings() {
        return bookings.find({ paymentStatus: PAYMENT_STATUS.PAID }).toArray();
    },

    async getAllBookings() {
        return bookings.find().toArray();
    },

    async getCarCategoryDistribution() {
        const agg = await cars
            .aggregate([
                { $group: { _id: "$category", count: { $sum: 1 } } },
                { $sort: { count: -1 } },
            ])
            .toArray();
        return agg.map((item) => ({
            category: item._id || "Other",
            count: item.count,
        }));
    },

    async getCarStatusCounts() {
        const [approved, pending, rejected] = await Promise.all([
            cars.countDocuments({ status: { $regex: /^approved$/i } }),
            cars.countDocuments({ status: { $regex: /^pending$/i } }),
            cars.countDocuments({ status: { $regex: /^rejected$/i } }),
        ]);
        return { approved, pending, rejected };
    },

    async getOwnerCars(ownerEmail) {
        return cars.find({ ownerEmail }).toArray();
    },

    async getBookingsByCarIds(carIds) {
        if (!carIds || carIds.length === 0) return [];
        return bookings.find({ carId: { $in: carIds } }).toArray();
    },

    async getCustomerBookings(userEmail) {
        return bookings.find({ userEmail }).toArray();
    },
};
