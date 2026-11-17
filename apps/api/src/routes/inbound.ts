import {type FastifyInstance } from "fastify";
import { z } from "zod";
import crypto from "node:crypto";
import { prisma } from "@relaydock/db";
import { inboundBus } from "../lib/inbound.js";
import { authenticate } from "../middleware/authenticate.js";


const createSourceSchema = z.object({
  name: z.string().min(1, "Source name is required").max(100),
  description: z.string().max(300).optional(),
});

const ackForwardSchema = z.object({
  statusCode: z.number().int().min(100).max(599),
});

// authenticate CLI via Bearer API key OR dashboard session
async function resolveUserId(request: any): Promise<string | null> {
  if (request.authSession?.user?.id) {
    return request.authSession.user.id;
  }

  const authHeader = request.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    const rawKey = authHeader.slice(7).trim();
    const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");

    const apiKey = await prisma.apiKey.findFirst({
      where: {
        OR: [{ keyHash }, { key: rawKey }], // supports hashed or plain depending on ApiKey schema
      },
      include: {
        project: { select: { userId: true } },
      },
    });

    if (apiKey?.project?.userId) {
      return apiKey.project.userId;
    }
  }

  return null;
}

export async function inboundRoutes(fastify: FastifyInstance) {
  
  await fastify.register(async function publicReceiver(scope) {
    scope.removeAllContentTypeParsers();
    scope.addContentTypeParser("*", { parseAs: "string" }, (_req, body, done) => {
      done(null, typeof body === "string" ? body : "");
    });

    scope.all("/in/:token", async (request, reply) => {
      const { token } = request.params as { token: string };

      const source = await prisma.inboundSource.findUnique({
        where: { token },
        select: { id: true, token: true },
      });

      if (!source) {
        return reply.status(404).send({
          error: "Not Found",
          message: "Invalid or unknown RelayDock inbound source token",
        });
      }

      const rawBody = typeof request.body === "string" ? request.body : "";
      const contentType =
        typeof request.headers["content-type"] === "string"
          ? request.headers["content-type"]
          : null;

      // Strip internal reverse-proxy headers that shouldn't be replayed to localhost
      const cleanHeaders: Record<string, string | string[] | undefined> = {
        ...request.headers,
      };
      delete cleanHeaders["host"];
      delete cleanHeaders["content-length"];
      delete cleanHeaders["connection"];

      const savedEvent = await prisma.inboundEvent.create({
        data: {
          sourceId: source.id,
          method: request.method,
          headers: cleanHeaders as any,
          query: (request.query as Record<string, any>) ?? {},
          rawBody,
          contentType,
          sourceIp: request.ip || null,
        },
      });

      // push to any connected CLI listeners
      inboundBus.publish(source.token, {
        id: savedEvent.id,
        sourceId: source.id,
        sourceToken: source.token,
        method: savedEvent.method,
        headers: cleanHeaders,
        query: (savedEvent.query as Record<string, unknown>) ?? null,
        rawBody: savedEvent.rawBody,
        contentType: savedEvent.contentType,
        createdAt: savedEvent.createdAt.toISOString(),
        isReplay: false,
      });

      return reply.status(200).send({
        received: true,
        eventId: savedEvent.id,
      });
    });
  });

  //  REAL-TIME SSE TUNNEL STREAM FOR CLI: GET 
  fastify.get("/v1/inbound/listen/:token", async (request, reply) => {
    const { token } = request.params as { token: string };
    const userId = await resolveUserId(request);

    if (!userId) {
      return reply.status(401).send({ error: "Unauthorized: Invalid API key" });
    }

    const source = await prisma.inboundSource.findFirst({
      where: {
        token,
        project: { userId },
      },
      select: { id: true, name: true, token: true },
    });

    if (!source) {
      return reply.status(404).send({
        error: "Inbound source not found or does not belong to your account",
      });
    }

    // Configure HTTP headers for Server-Sent Events (SSE)
    reply.raw.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no", // Disables Nginx/proxy buffering so events stream instantly
    });

    // Send initial connected handshake event
    reply.raw.write(
      `event: connected\ndata: ${JSON.stringify({
        sourceId: source.id,
        sourceName: source.name,
        token: source.token,
      })}\n\n`
    );

    // Subscribe to live + replayed events for this source
    const unsubscribe = inboundBus.subscribe(source.token, (event) => {
      reply.raw.write(`event: webhook\ndata: ${JSON.stringify(event)}\n\n`);
    });

    // Keep-alive ping every 20s so load balancers / NATs don't drop idle connections
    const heartbeat = setInterval(() => {
      reply.raw.write(`: heartbeat\n\n`);
    }, 20_000);

    request.raw.on("close", () => {
      clearInterval(heartbeat);
      unsubscribe();
    });

    return reply;
  });

  // CLI FORWARD ACKNOWLEDGMENT: POST /v1/inbound/events/:eventId/ack
  // Records the HTTP status code returned by the user's localhost server
  fastify.post("/v1/inbound/events/:eventId/ack", async (request, reply) => {
    const { eventId } = request.params as { eventId: string };
    const userId = await resolveUserId(request);

    if (!userId) {
      return reply.status(401).send({ error: "Unauthorized" });
    }

    const parsed = ackForwardSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "Invalid statusCode" });
    }

    const event = await prisma.inboundEvent.findFirst({
      where: {
        id: eventId,
        source: { project: { userId } },
      },
      select: { id: true },
    });

    if (!event) {
      return reply.status(404).send({ error: "Event not found" });
    }

    const updated = await prisma.inboundEvent.update({
      where: { id: eventId },
      data: {
        forwardedCount: { increment: 1 },
        lastStatusCode: parsed.data.statusCode,
        lastForwardedAt: new Date(),
      },
    });

    return reply.status(200).send({ success: true, data: updated });
  });

  // DASHBOARD CRUD & REPLAY ROUTES
  // List inbound sources for a project
  fastify.get(
    "/v1/projects/:projectId/inbound-sources",
    { preHandler: authenticate },
    async (request, reply) => {
      const { projectId } = request.params as { projectId: string };

      const project = await prisma.project.findFirst({
        where: { id: projectId, userId: request.authSession!.user.id },
        select: { id: true },
      });
      if (!project) return reply.status(404).send({ error: "Project not found" });

      const sources = await prisma.inboundSource.findMany({
        where: { projectId },
        orderBy: { createdAt: "desc" },
        include: {
          _count: { select: { events: true } },
        },
      });

      return reply.status(200).send({ success: true, data: sources });
    }
  );

  // Create a new permanent inbound source URL
  fastify.post(
    "/v1/projects/:projectId/inbound-sources",
    { preHandler: authenticate },
    async (request, reply) => {
      const { projectId } = request.params as { projectId: string };
      const parsed = createSourceSchema.safeParse(request.body);

      if (!parsed.success) {
        return reply.status(400).send({
          error: "Bad Request",
          message: parsed.error.issues[0]?.message || "Invalid payload",
        });
      }

      const project = await prisma.project.findFirst({
        where: { id: projectId, userId: request.authSession!.user.id },
        select: { id: true },
      });
      if (!project) return reply.status(404).send({ error: "Project not found" });

      const token = `src_${crypto.randomBytes(12).toString("hex")}`;

      const source = await prisma.inboundSource.create({
        data: {
          projectId,
          name: parsed.data.name,
          description: parsed.data.description,
          token,
        },
      });

      return reply.status(201).send({ success: true, data: source });
    }
  );

  // List captured events for an inbound source
  fastify.get(
    "/v1/inbound-sources/:sourceId/events",
    { preHandler: authenticate },
    async (request, reply) => {
      const { sourceId } = request.params as { sourceId: string };

      const source = await prisma.inboundSource.findFirst({
        where: {
          id: sourceId,
          project: { userId: request.authSession!.user.id },
        },
        select: { id: true },
      });
      if (!source) return reply.status(404).send({ error: "Source not found" });

      const events = await prisma.inboundEvent.findMany({
        where: { sourceId },
        orderBy: { createdAt: "desc" },
        take: 50,
      });

      return reply.status(200).send({ success: true, data: events });
    }
  );

  // Replay a captured event straight down to any connected CLI listener
  fastify.post(
    "/v1/inbound/events/:eventId/replay",
    { preHandler: authenticate },
    async (request, reply) => {
      const { eventId } = request.params as { eventId: string };

      const event = await prisma.inboundEvent.findFirst({
        where: {
          id: eventId,
          source: { project: { userId: request.authSession!.user.id } },
        },
        include: {
          source: { select: { token: true } },
        },
      });

      if (!event) {
        return reply.status(404).send({ error: "Inbound event not found" });
      }

      const listenerCount = inboundBus.listenerCount(`source:${event.source.token}`);

      inboundBus.publish(event.source.token, {
        id: event.id,
        sourceId: event.sourceId,
        sourceToken: event.source.token,
        method: event.method,
        headers: (event.headers as Record<string, string | string[] | undefined>) ?? {},
        query: (event.query as Record<string, unknown>) ?? null,
        rawBody: event.rawBody,
        contentType: event.contentType,
        createdAt: event.createdAt.toISOString(),
        isReplay: true,
      });


if (listenerCount === 0) {
  return reply.status(409).send({
    error: "No Active CLI Listener",
    message: "Start `relaydock listen` in your terminal before replaying events.",
  });
}

if (event.forwardedCount >= 50) {
  return reply.status(429).send({
    error: "Replay Limit Reached",
    message: "Maximum 50 replays per captured event.",
  });
}
    }
  );
}