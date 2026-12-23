import { carRepository } from "../repositories/car.repository.js";
import { userRepository } from "../repositories/user.repository.js";
import { bookingRepository } from "../repositories/booking.repository.js";
import { ROLES } from "../constants/roles.js";

export const homeService = {
    async getHomeData() {
        const [
            featuredCars,
            recentCars,
            categories,
            totalCars,
            totalOwners,
            totalCustomers,
            completedRentals,
        ] = await Promise.all([
            carRepository.findFeaturedApprovedCars(6),
            carRepository.findRecentApprovedCars(4),
            carRepository.findDistinctApprovedCategories(),
            carRepository.countApprovedCars(),
            userRepository.countUsersByRole(ROLES.OWNER),
            userRepository.countUsersByRole(ROLES.CUSTOMER),
            bookingRepository.countCompletedPaidBookings(),
        ]);

        return {
            featuredCars,
            recentCars,
            categories,
            stats: {
                totalCars,
                totalOwners,
                totalCustomers,
                completedRentals,
            },
        };
    },
};
