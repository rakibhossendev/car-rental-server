import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";

// Must be set before the app (and its config modules) are imported.
// dotenv never overrides pre-set process.env values.
process.env.NODE_ENV = "test";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_secret_123";
process.env.MONGODB_DATABASE_URL =
    process.env.MONGODB_DATABASE_URL || "mongodb://127.0.0.1:27017/car-rental-test";

const { default: app } = await import("../src/app.js");
const { stripe } = await import("../src/config/stripe.js");

const TEST_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

function signedRequest(payload) {
    const body = JSON.stringify(payload);
    return {
        method: "POST",
        headers: {
            "content-type": "application/json",
            "stripe-signature": stripe.webhooks.generateTestHeaderString({
                payload: body,
                secret: TEST_SECRET,
            }),
        },
        body,
    };
}

describe("Stripe webhook endpoint registration & signature verification", () => {
    let server;
    let baseUrl;

    before(async () => {
        server = app.listen(0);
        await once(server, "listening");
        baseUrl = `http://127.0.0.1:${server.address().port}`;
    });

    after(() => new Promise((resolve) => {
        server.closeAllConnections();
        server.close(resolve);
    }));

    it("POST /api/webhooks/stripe is registered (returns 400 for an invalid signature, not 404)", async () => {
        const response = await fetch(`${baseUrl}/api/webhooks/stripe`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ id: "evt_test", type: "checkout.session.completed" }),
        });

        assert.equal(response.status, 400);
        const body = await response.json();
        assert.equal(body.success, false);
        assert.match(body.message, /^Invalid webhook signature/);
    });

    it("POST /api/payments/webhook (legacy path) is still registered", async () => {
        const response = await fetch(`${baseUrl}/api/payments/webhook`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ id: "evt_test", type: "checkout.session.completed" }),
        });

        assert.equal(response.status, 400);
        const body = await response.json();
        assert.match(body.message, /^Invalid webhook signature/);
    });

    it("verifies the signature over the exact raw body (unpaid checkout session acknowledged)", async () => {
        const request = signedRequest({
            id: "evt_test_unpaid",
            type: "checkout.session.completed",
            data: {
                object: {
                    id: "cs_test_unpaid",
                    payment_status: "unpaid",
                    metadata: {},
                },
            },
        });

        const response = await fetch(`${baseUrl}/api/webhooks/stripe`, request);
        assert.equal(response.status, 200);
        const body = await response.json();
        assert.equal(body.received, true);
        assert.equal(body.message, "Payment is not completed");
    });

    it("keeps strict bookingId validation for paid checkout sessions", async () => {
        const request = signedRequest({
            id: "evt_test_paid_noid",
            type: "checkout.session.completed",
            data: {
                object: {
                    id: "cs_test_paid",
                    payment_status: "paid",
                    metadata: {},
                },
            },
        });

        const response = await fetch(`${baseUrl}/api/webhooks/stripe`, request);
        assert.equal(response.status, 400);
        const body = await response.json();
        assert.equal(body.message, "Invalid booking ID in webhook metadata");
    });

    it("handles payment_intent.succeeded without booking metadata (no side effects)", async () => {
        const request = signedRequest({
            id: "evt_test_pi_ok",
            type: "payment_intent.succeeded",
            data: { object: { id: "pi_test_ok", metadata: {} } },
        });

        const response = await fetch(`${baseUrl}/api/webhooks/stripe`, request);
        assert.equal(response.status, 200);
        const body = await response.json();
        assert.equal(body.received, true);
        assert.equal(body.message, "Payment intent is not linked to a booking");
    });

    it("rejects payment_intent.succeeded with a malformed bookingId", async () => {
        const request = signedRequest({
            id: "evt_test_pi_badid",
            type: "payment_intent.succeeded",
            data: { object: { id: "pi_test_bad", metadata: { bookingId: "not-an-objectid" } } },
        });

        const response = await fetch(`${baseUrl}/api/webhooks/stripe`, request);
        assert.equal(response.status, 400);
        const body = await response.json();
        assert.equal(body.message, "Invalid booking ID in webhook metadata");
    });

    it("handles payment_intent.payment_failed without booking metadata (no side effects)", async () => {
        const request = signedRequest({
            id: "evt_test_pi_fail",
            type: "payment_intent.payment_failed",
            data: { object: { id: "pi_test_fail", metadata: {} } },
        });

        const response = await fetch(`${baseUrl}/api/webhooks/stripe`, request);
        assert.equal(response.status, 200);
        const body = await response.json();
        assert.equal(body.received, true);
        assert.equal(body.message, "Payment intent is not linked to a booking");
    });

    it("acknowledges unhandled event types without side effects", async () => {
        const request = signedRequest({
            id: "evt_test_other",
            type: "customer.created",
            data: { object: { id: "cus_test" } },
        });

        const response = await fetch(`${baseUrl}/api/webhooks/stripe`, request);
        assert.equal(response.status, 200);
        const body = await response.json();
        assert.equal(body.received, true);
    });

    it("still returns 404 for unknown routes", async () => {
        const response = await fetch(`${baseUrl}/api/definitely-not-a-route`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: "{}",
        });

        assert.equal(response.status, 404);
        const body = await response.json();
        assert.equal(body.success, false);
    });
});
