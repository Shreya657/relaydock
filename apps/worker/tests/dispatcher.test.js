import crypto from "crypto";
import { describe, it, expect, vi, afterEach } from "vitest";
import { buildSignatureHeader, dispatchWebhook } from "../src/http/dispatcher.js";
describe("dispatcher", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });
    describe("buildSignatureHeader", () => {
        it("signs payload with primary secret in t=<ts>,v1=<hex> format", () => {
            const ts = 1700000000;
            const body = JSON.stringify({ event: "order.created" });
            const secret = "whsec_primary_123";
            const expectedSig = crypto
                .createHmac("sha256", secret)
                .update(`${ts}.${body}`)
                .digest("hex");
            const header = buildSignatureHeader(ts, body, { secret });
            expect(header).toBe(`t=${ts},v1=${expectedSig}`);
        });
        it("includes both primary and previous signatures during active grace period", () => {
            const ts = 1700000000;
            const body = '{"ok":true}';
            const futureExpiry = new Date(Date.now() + 60_000);
            const header = buildSignatureHeader(ts, body, {
                secret: "whsec_new",
                previousSecret: "whsec_old",
                previousSecretExpiresAt: futureExpiry,
            });
            const parts = header.split(",");
            expect(parts).toHaveLength(3);
            expect(parts[0]).toBe(`t=${ts}`);
            expect(parts[1]?.startsWith("v1=")).toBe(true);
            expect(parts[2]?.startsWith("v1=")).toBe(true);
        });
        it("omits expired previousSecret", () => {
            const ts = 1700000000;
            const body = '{"ok":true}';
            const pastExpiry = new Date(Date.now() - 60_000);
            const header = buildSignatureHeader(ts, body, {
                secret: "whsec_new",
                previousSecret: "whsec_old",
                previousSecretExpiresAt: pastExpiry,
            });
            expect(header.split(",")).toHaveLength(2);
        });
    });
    describe("dispatchWebhook", () => {
        it("sends RelayDock headers and truncates response bodies above 2048 bytes", async () => {
            const hugeBody = "x".repeat(3000);
            vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(hugeBody, { status: 200 }));
            const result = await dispatchWebhook({
                url: "https://example.com/hook",
                payload: { hello: "world" },
                secret: "whsec_test",
                eventId: "evt_123",
                deliveryId: "del_456",
            });
            expect(result.statusCode).toBe(200);
            expect(result.error).toBeNull();
            expect(result.responseBody).toHaveLength(2048);
            expect(result.headers["X-RelayDock-Event-Id"]).toBe("evt_123");
            expect(result.headers["X-RelayDock-Delivery-Id"]).toBe("del_456");
            expect(result.headers["X-RelayDock-Signature"]).toMatch(/^t=\d+,v1=[a-f0-9]{64}$/);
        });
        it("handles HTTP 500 error responses cleanly", async () => {
            vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("Internal Server Error", { status: 500 }));
            const result = await dispatchWebhook({
                url: "https://example.com/hook",
                payload: { hello: "world" },
                secret: "whsec_test",
                eventId: "evt_123",
                deliveryId: "del_456",
            });
            expect(result.statusCode).toBe(500);
            expect(result.error).toBe("HTTP Error 500");
        });
    });
});
//# sourceMappingURL=dispatcher.test.js.map