import { describe, it, expect, vi, beforeEach } from "vitest";
import Fastify from "fastify";
import { hashApiKey } from "../src/utils/crypto.js";

const mockPrisma = {
  apiKey: {
    findUnique: vi.fn(),
    update: vi.fn(() => Promise.resolve({})),
  },
  event: {
    findUnique: vi.fn(),
    create: vi.fn(),
  },
  endpoint: {
    findMany: vi.fn(),
  },
  delivery: {
    createMany: vi.fn(),
  },
  $transaction: vi.fn(),
};

vi.mock("@relaydock/db", () => ({
  prisma: mockPrisma,
  Prisma: {
    PrismaClientKnownRequestError: class extends Error {
      code: string;
      constructor(message: string, { code }: { code: string }) {
        super(message);
        this.code = code;
      }
    },
  },
}));

const { eventRoutes } = await import("../src/routes/event.js");

function createTestApp() {
  const app = Fastify();
  app.register(eventRoutes);
  return app;
}

describe("POST /v1/events route integration", () => {
  const rawApiKey = "rd_live_testkey1234567890abcdef1234567890abcdef1234";
  const fakeProject = { id: "proj_123", name: "Test Project", userId: "user_1" };

  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.apiKey.update.mockResolvedValue({});
  });

  it("returns 401 when Authorization header is missing", async () => {
    const app = createTestApp();

    const res = await app.inject({
      method: "POST",
      url: "/v1/events",
      payload: { eventType: "payment.succeeded", payload: { amount: 500 } },
    });

    expect(res.statusCode).toBe(401);
    expect(res.json().error).toBe("Unauthorized");
  });

  it("returns 401 when API key is not found in database", async () => {
    mockPrisma.apiKey.findUnique.mockResolvedValue(null);
    const app = createTestApp();

    const res = await app.inject({
      method: "POST",
      url: "/v1/events",
      headers: { authorization: `Bearer ${rawApiKey}` },
      payload: { eventType: "payment.succeeded", payload: { amount: 500 } },
    });

    expect(res.statusCode).toBe(401);
    expect(mockPrisma.apiKey.findUnique).toHaveBeenCalledWith({
      where: { keyHash: hashApiKey(rawApiKey) },
      include: { project: true },
    });
  });

  it("accepts a valid event (202) and creates deliveries only for matching active endpoints", async () => {
    mockPrisma.apiKey.findUnique.mockResolvedValue({
      id: "key_1",
      keyHash: hashApiKey(rawApiKey),
      project: fakeProject,
    });
    mockPrisma.event.findUnique.mockResolvedValue(null);
    mockPrisma.endpoint.findMany.mockResolvedValue([
      { id: "ep_match", url: "https://example.com/a", eventsFilter: ["payment.*"], isDisabled: false },
      { id: "ep_skip", url: "https://example.com/b", eventsFilter: ["user.created"], isDisabled: false },
    ]);

    const createdEvent = {
      id: "evt_999",
      eventType: "payment.succeeded",
      createdAt: new Date("2026-11-20T00:00:00.000Z"),
    };

    mockPrisma.$transaction.mockImplementation(async (callback) => {
      const tx = {
        event: { create: vi.fn().mockResolvedValue(createdEvent) },
        delivery: { createMany: vi.fn().mockResolvedValue({ count: 1 }) },
      };
      return callback(tx);
    });

    const app = createTestApp();
    const res = await app.inject({
      method: "POST",
      url: "/v1/events",
      headers: {
        authorization: `Bearer ${rawApiKey}`,
        "idempotency-key": "idem_order_101",
      },
      payload: {
        eventType: "payment.succeeded",
        payload: { orderId: 101, amount: 2500 },
      },
    });

    expect(res.statusCode).toBe(202);
    const body = res.json();
    expect(body.success).toBe(true);
    expect(body.idempotentReplay).toBe(false);
    expect(body.data.eventId).toBe("evt_999");
    expect(body.data.matchedEndpointsCount).toBe(1);
  });

  it("returns 200 idempotentReplay when Idempotency-Key was already processed", async () => {
    mockPrisma.apiKey.findUnique.mockResolvedValue({
      id: "key_1",
      keyHash: hashApiKey(rawApiKey),
      project: fakeProject,
    });
    mockPrisma.event.findUnique.mockResolvedValue({
      id: "evt_existing",
      eventType: "payment.succeeded",
      createdAt: new Date("2026-11-20T00:00:00.000Z"),
      _count: { deliveries: 2 },
    });

    const app = createTestApp();
    const res = await app.inject({
      method: "POST",
      url: "/v1/events",
      headers: {
        authorization: `Bearer ${rawApiKey}`,
        "idempotency-key": "idem_order_101",
      },
      payload: {
        eventType: "payment.succeeded",
        payload: { orderId: 101, amount: 2500 },
      },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.idempotentReplay).toBe(true);
    expect(body.data.eventId).toBe("evt_existing");
    expect(body.data.matchedEndpointsCount).toBe(2);
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });
});