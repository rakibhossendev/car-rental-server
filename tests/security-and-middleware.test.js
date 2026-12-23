import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { authorize } from "../src/middleware/authorize.js";
import { authenticate } from "../src/middleware/authenticate.js";
import { AppError } from "../src/utils/app-error.js";
import { sendAPIResponse } from "../src/utils/api-response.js";
import { parsePaginationParams, escapeRegex } from "../src/utils/pagination.js";
import {
    validateProfileUpdate,
    validateChangePassword,
    validateRoleUpdate,
} from "../src/validators/user.validator.js";
import { ROLES, ALL_ROLES } from "../src/constants/roles.js";

function createMockRes() {
    return {
        statusCode: null,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(payload) {
            this.body = payload;
            return this;
        },
    };
}

describe("Security, RBAC, Pagination & User Validation Tests", () => {
    it("should reject missing Authorization header in authenticate middleware", async () => {
        const req = { headers: {} };
        const res = createMockRes();
        let forwardedError = null;
        await authenticate(req, res, (err) => {
            forwardedError = err;
        });
        assert.ok(forwardedError instanceof AppError);
        assert.equal(forwardedError.statusCode, 401);
    });

    it("should enforce role permissions in authorize middleware", async () => {
        let called = false;
        const mw = authorize(ROLES.OWNER, ROLES.ADMIN);

        await mw({ user: { role: ROLES.OWNER } }, createMockRes(), () => {
            called = true;
        });
        assert.equal(called, true);

        const resForbidden = createMockRes();
        await mw({ user: { role: ROLES.CUSTOMER } }, resForbidden, () => {});
        assert.equal(resForbidden.statusCode, 403);
        assert.equal(resForbidden.body.success, false);
    });

    it("should normalize AppError argument orders and sendAPIResponse envelopes", () => {
        const err1 = new AppError(404, "Car not found");
        assert.equal(err1.statusCode, 404);
        assert.equal(err1.message, "Car not found");

        const err2 = new AppError("Conflict", 409);
        assert.equal(err2.statusCode, 409);
        assert.equal(err2.message, "Conflict");

        const res = createMockRes();
        sendAPIResponse(res, [{ id: 1 }], true, 200, "Cars retrieved", { page: 1, total: 1 });
        assert.equal(res.statusCode, 200);
        assert.equal(res.body.success, true);
        assert.deepEqual(res.body.meta, { page: 1, total: 1 });
    });

    it("should validate user profile updates, password rules, and role updates", () => {
        assert.deepEqual(ALL_ROLES, ["admin", "owner", "customer"]);

        const profile = validateProfileUpdate({
            body: { name: "  Alice  ", role: "admin" },
        });
        assert.equal(profile.data.name, "Alice");
        assert.equal(profile.data.role, undefined);

        assert.match(
            validateChangePassword({
                body: { currentPassword: "Old123", newPassword: "weak" },
            }).error,
            /at least 6 characters/i
        );
        assert.equal(
            validateChangePassword({
                body: {
                    currentPassword: "OldPass1",
                    newPassword: "NewPass2",
                    confirmPassword: "NewPass2",
                },
            }).error,
            undefined
        );

        assert.equal(validateRoleUpdate({ body: { role: "owner" } }).error, undefined);
        assert.match(
            validateRoleUpdate({ body: { role: "superadmin" } }).error,
            /Invalid user role/i
        );
    });

    it("should parse pagination params safely and escape regex metacharacters", () => {
        const { page, limit, skip, getMeta } = parsePaginationParams({
            page: "-3",
            limit: "999",
        });
        assert.equal(page, 1);
        assert.equal(limit, 100);
        assert.equal(skip, 0);
        assert.equal(getMeta(250).totalPages, 3);

        assert.equal(escapeRegex("Toyota (2024) + $"), "Toyota \\(2024\\) \\+ \\$");
    });
});
