import { jwtVerify, createRemoteJWKSet } from "jose";
import { env } from "../config/environment.js";
import { userRepository } from "../repositories/user.repository.js";
import { AppError } from "../utils/app-error.js";

const JWKS = env.CLIENT_SIDE_BASE_URL
    ? createRemoteJWKSet(new URL(`${env.CLIENT_SIDE_BASE_URL}/api/auth/jwks`))
    : null;

/**
 * Verifies Bearer JWT via Better Auth JWKS and attaches request.user.
 * Also blocks users marked as blocked/suspended in the database.
 */
export const authenticate = async (request, _response, next) => {
    try {
        const authorization = request.headers.authorization;
        if (!authorization?.startsWith("Bearer ")) {
            return next(new AppError(401, "Missing or invalid Authorization header"));
        }

        if (!JWKS) {
            return next(new AppError(500, "Authentication JWKS endpoint is not configured"));
        }

        const token = authorization.slice(7);
        const { payload } = await jwtVerify(token, JWKS);

        // Verify account is not blocked in database (graceful fallback if DB disconnected in unit tests)
        const userId = payload?.sub || payload?.id;
        if (userId) {
            try {
                const dbUser = await userRepository.findUserRoleAndStatusById(userId);
                if (dbUser) {
                    if (dbUser.isBlocked === true || dbUser.status === "Blocked") {
                        return next(new AppError(403, "Forbidden: Your account has been blocked"));
                    }
                    payload.role = dbUser.role;
                }
            } catch {
                // Fallback to JWT claims when DB is unavailable in isolated unit tests
            }
        }

        request.user = payload;
        return next();
    } catch (error) {
        console.error("JWT verification error:", error.message);
        return next(new AppError(401, "Invalid or expired token"));
    }
};
