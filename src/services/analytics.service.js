import { analyticsRepository } from "../repositories/analytics.repository.js";
import { BOOKING_STATUS } from "../constants/booking-status.js";
import { PAYMENT_STATUS } from "../constants/payment-status.js";
import { ROLES } from "../constants/roles.js";
import { AppError } from "../utils/app-error.js";

function getLast6Months() {
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const year = d.getFullYear();
        const monthNum = String(d.getMonth() + 1).padStart(2, "0");
        const key = `${year}-${monthNum}`;
        const label = d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
        months.push({ key, label });
    }
    return months;
}

function groupByMonth(items, key) {
    return items.filter((b) => {
        const d = b.createdAt ? new Date(b.createdAt) : null;
        if (!d || isNaN(d.getTime())) return false;
        const bKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        return bKey === key;
    });
}

export const analyticsService = {
    async getDashboardStats(authenticatedUser) {
        const role = authenticatedUser?.role;
        const userEmail = authenticatedUser?.email;

        if (!role || !userEmail) {
            throw new AppError(401, "Unauthorized user");
        }

        const months = getLast6Months();

        if (role === ROLES.ADMIN) {
            const [counts, totalRevenue, allPaidBookings, allBookingsList, categoryDistribution, statusCounts] =
                await Promise.all([
                    analyticsRepository.getAdminCounts(),
                    analyticsRepository.getTotalPaidRevenue(),
                    analyticsRepository.getAllPaidBookings(),
                    analyticsRepository.getAllBookings(),
                    analyticsRepository.getCarCategoryDistribution(),
                    analyticsRepository.getCarStatusCounts(),
                ]);

            const monthlyRevenue = months.map(({ key, label }) => ({
                month: label,
                revenue: groupByMonth(allPaidBookings, key).reduce(
                    (sum, b) => sum + (Number(b.totalPay) || 0),
                    0
                ),
            }));

            const monthlyBookings = months.map(({ key, label }) => ({
                month: label,
                bookings: groupByMonth(allBookingsList, key).length,
            }));

            const statusDistribution = [
                { status: "Approved", count: statusCounts.approved },
                { status: "Pending", count: statusCounts.pending },
                { status: "Rejected", count: statusCounts.rejected },
            ];

            return {
                role: ROLES.ADMIN,
                overview: {
                    ...counts,
                    totalRevenue,
                },
                charts: {
                    monthlyRevenue,
                    monthlyBookings,
                    categoryDistribution,
                    statusDistribution,
                },
            };
        }

        if (role === ROLES.OWNER) {
            const ownerCars = await analyticsRepository.getOwnerCars(userEmail);
            const ownerCarIds = ownerCars.map((c) => c._id);

            const totalCars = ownerCars.length;
            const approvedCars = ownerCars.filter((c) => c.status?.toLowerCase() === "approved").length;
            const rejectedCars = ownerCars.filter((c) => c.status?.toLowerCase() === "rejected").length;
            const pendingCars = totalCars - approvedCars - rejectedCars;

            const ownerBookings = await analyticsRepository.getBookingsByCarIds(ownerCarIds);

            const totalRentalsReceived = ownerBookings.length;
            const completedRentals = ownerBookings.filter(
                (b) =>
                    b.bookingStatus === BOOKING_STATUS.COMPLETED ||
                    (b.paymentStatus === PAYMENT_STATUS.PAID && b.bookingStatus === BOOKING_STATUS.CONFIRMED)
            ).length;
            const activeBookings = ownerBookings.filter(
                (b) =>
                    b.paymentStatus === PAYMENT_STATUS.PAID &&
                    (b.bookingStatus === BOOKING_STATUS.CONFIRMED || b.bookingStatus === BOOKING_STATUS.ACTIVE)
            ).length;
            const pendingBookings = ownerBookings.filter((b) => b.bookingStatus === BOOKING_STATUS.PENDING).length;

            const paidBookings = ownerBookings.filter((b) => b.paymentStatus === PAYMENT_STATUS.PAID);
            const totalEarnings = paidBookings.reduce((sum, b) => sum + (Number(b.totalPay) || 0), 0);

            const monthlyEarnings = months.map(({ key, label }) => ({
                month: label,
                earnings: groupByMonth(paidBookings, key).reduce(
                    (sum, b) => sum + (Number(b.totalPay) || 0),
                    0
                ),
            }));

            const monthlyRentals = months.map(({ key, label }) => ({
                month: label,
                bookings: groupByMonth(ownerBookings, key).length,
            }));

            const statusDistribution = [
                { status: "Approved", count: approvedCars },
                { status: "Pending", count: pendingCars },
                { status: "Rejected", count: rejectedCars },
            ];

            return {
                role: ROLES.OWNER,
                overview: {
                    totalCars,
                    approvedCars,
                    pendingCars,
                    totalRentalsReceived,
                    completedRentals,
                    activeBookings,
                    pendingBookings,
                    totalEarnings,
                },
                charts: {
                    monthlyEarnings,
                    monthlyRentals,
                    statusDistribution,
                },
            };
        }

        // Customer analytics
        const customerBookings = await analyticsRepository.getCustomerBookings(userEmail);

        const totalRentals = customerBookings.length;
        const activeBookings = customerBookings.filter(
            (b) =>
                b.paymentStatus === PAYMENT_STATUS.PAID &&
                (b.bookingStatus === BOOKING_STATUS.CONFIRMED || b.bookingStatus === BOOKING_STATUS.ACTIVE)
        ).length;
        const pendingBookings = customerBookings.filter((b) => b.bookingStatus === BOOKING_STATUS.PENDING).length;
        const completedRentals = customerBookings.filter((b) => b.bookingStatus === BOOKING_STATUS.COMPLETED).length;
        const totalPaid = customerBookings
            .filter((b) => b.paymentStatus === PAYMENT_STATUS.PAID)
            .reduce((sum, b) => sum + (Number(b.totalPay) || 0), 0);

        return {
            role: ROLES.CUSTOMER,
            overview: {
                totalRentals,
                activeBookings,
                pendingBookings,
                completedRentals,
                totalPaid,
            },
            charts: null,
        };
    },
};
