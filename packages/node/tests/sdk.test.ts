import crypto from "node:crypto";
import { describe, it, expect, vi, afterEach } from "vitest";
import { RelayDock, WebhookVerificationError, verifySignature } from "../src/index.js";

function sign(payload: string, secret: string, timestamp: number) {
  const hmac = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${payload}`)
    .digest("hex");
  return `t=${timestamp},v1=${hmac}`;
}

describe("relaydock-node SDK", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("RelayDock client initialization", () => {
    it("throws when apiKey is missing", () => {
      expect(() => new RelayDock({ apiKey: "" })).toThrow("RelayDock SDK error: 'apiKey' is required");
    });
  });

  describe("webhook signature verification", () => {
    const secret = "whsec_sdk_secret_123";
    const rawBody = JSON.stringify({ event: "invoice.paid", amount: 4900 });

    it("verifies a valid signature and parses JSON payload", () => {
      const now = Math.floor(Date.now() / 1000);
      const header = sign(rawBody, secret, now);

      const parsed = RelayDock.webhooks.verify<{ event: string; amount: number }>(
        rawBody,
        header,
        secret
      );

      expect(parsed).toEqual({ event: "invoice.paid", amount: 4900 });
    });

    it("verifies dual-signature headers during secret rotation grace periods", () => {
      const now = Math.floor(Date.now() / 1000);
      const newHmac = crypto
        .createHmac("sha256", "whsec_new_secret")
        .update(`${now}.${rawBody}`)
        .digest("hex");
      const oldHmac = crypto
        .createHmac("sha256", secret)
        .update(`${now}.${rawBody}`)
        .digest("hex");

      const rotatedHeader = `t=${now},v1=${newHmac},v1=${oldHmac}`;

      expect(
        verifySignature({
          payload: Buffer.from(rawBody, "utf8"),
          signatureHeader: rotatedHeader,
          secret,
        })
      ).toBe(true);
    });

    it("rejects tampered payloads and expired timestamps", () => {
      const now = Math.floor(Date.now() / 1000);
      const validHeader = sign(rawBody, secret, now);

      expect(() =>
        RelayDock.webhooks.verify('{"event":"invoice.paid","amount":999999}', validHeader, secret)
      ).toThrow(WebhookVerificationError);

      const staleTimestamp = now - 600; // 10 minutes old (> 300s default tolerance)
      const expiredHeader = sign(rawBody, secret, staleTimestamp);

      expect(() =>
        RelayDock.webhooks.verify(rawBody, expiredHeader, secret)
      ).toThrow(WebhookVerificationError);
    });
  });

  describe("events.send", () => {
    it("posts event payload with Bearer token and X-Idempotency-Key header", async () => {
      const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response(
          JSON.stringify({
            success: true,
            data: { eventId: "evt_sdk_1", deliveriesCount: 2 },
          }),
          { status: 202 }
        )
      );

      const client = new RelayDock({
        apiKey: "rd_live_sdk_key",
        baseUrl: "https://api.relaydock.dev/",
      });

      const res = await client.events.send({
        eventType: "order.completed",
        payload: { orderId: "ord_77" },
        idempotencyKey: "idem_77",
      });

      expect(res).toEqual({
        success: true,
        eventId: "evt_sdk_1",
        deliveriesCount: 2,
      });

      const [url, init] = fetchMock.mock.calls[0]!;
      expect(url).toBe("https://api.relaydock.dev/v1/events");
      const headers = init?.headers as Record<string, string>;
      expect(headers["Authorization"]).toBe("Bearer rd_live_sdk_key");
      expect(headers["X-Idempotency-Key"]).toBe("idem_77");
    });

    it("throws a descriptive error when the API responds with non-2xx", async () => {
      vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response(JSON.stringify({ message: "Invalid API key" }), { status: 401 })
      );

      const client = new RelayDock({ apiKey: "rd_live_bad" });

      await expect(
        client.events.send({ eventType: "test.ping", payload: {} })
      ).rejects.toThrow("RelayDock API Error (401): Invalid API key");
    });
  });
});