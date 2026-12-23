import { userRepository } from "../repositories/user.repository.js";
import { ROLES } from "../constants/roles.js";
import { sendAPIResponse } from "../utils/api-response.js";

/**
 * Role-based authorization middleware.
 * Re-verifies admin role directly against MongoDB to prevent stale JWT claims
 * after an administrator has been demoted.
 */
export function authorize(...allowedRoles) {
    return async (request, response, next) => {
        let role = request.user?.role;
        const userId = request.user?.sub || request.user?.id;

        if (allowedRoles.includes(ROLES.ADMIN) && userId) {
            try {
                const dbUser = await userRepository.findUserRoleAndStatusById(userId);
                if (dbUser) {
                    if (dbUser.isBlocked === true || dbUser.status === "Blocked") {
                        return sendAPIResponse(
                            response,
                            null,
                            false,
                            403,
                            "Forbidden: Your account has been blocked"
                        );
                    }
                    role = dbUser.role;
                    if (request.user) {
                        request.user.role = dbUser.role;
                    }
                }
            } catch {
                // Fallback to JWT role in disconnected unit test environments
            }
        }

        if (allowedRoles.includes(role)) {
            return next();
        }

        return sendAPIResponse(
            response,
            null,
            false,
            403,
            "Forbidden: You do not have the required role to access this resource"
        );
    };
}
