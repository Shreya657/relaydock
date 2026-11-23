import type { FastifyInstance } from "fastify";
import { authenticate } from "../middleware/authenticate.js";
import { sendTestEventSchema } from "../schemas/testing.js";
import { Prisma, prisma } from "@relaydock/db";
import { isEventSubscribed } from "../utils/eventMatcher.js";
import { resolveAuthScope } from "./inbound.js";
import { authenticateApiKey } from "../middleware/ApiAuthenticate.js";


export async function sendTestRoutes(fastify: FastifyInstance) {
fastify.post(
  "/v1/projects/:projectId/test-event",
  { preHandler: authenticate,config: {
      rateLimit: {
        max: 10,
        timeWindow: "1 minute",
      },
    }, },
  async (request, reply) => {
    const { projectId } = request.params as { projectId: string };
    const parsed = sendTestEventSchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.status(400).send({
        error: "Bad Request",
        message: parsed.error.issues[0]?.message || "Invalid request payload",
      });
    }

    const { eventType, payload, endpointId } = parsed.data;

    // Verify project acc
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        userId: request.authSession!.user.id,
      },
    });

    if (!project) {
      return reply.status(404).send({ error: "Project not found" });
    }

    // Determine target endpoints
    let targetEndpoints = [];

    if (endpointId) {
      const singleEndpoint = await prisma.endpoint.findFirst({
        where: {
          id: endpointId,
          projectId: project.id,
        },
      });

      if (!singleEndpoint) {
        return reply.status(404).send({ error: "Target endpoint not found" });
      }

      if (singleEndpoint.isDisabled) {
        return reply.status(400).send({
          error: "Bad Request",
          message: "Cannot send a test event to a disabled endpoint",
        });
      }

      targetEndpoints = [singleEndpoint];
    } else {
      const activeEndpoints = await prisma.endpoint.findMany({
        where: {
          projectId: project.id,
          isDisabled: false,
        },
      });

      targetEndpoints = activeEndpoints.filter((endpoint) =>
        isEventSubscribed(endpoint.eventsFilter, eventType)
      );
    }

    // 3. Atomically create Event + Delivery jobs
    const event = await prisma.$transaction(async (tx) => {
      const created = await tx.event.create({
        data: {
          eventType,
          payload: payload as Prisma.InputJsonValue,
          projectId: project.id,
        },
      });

      if (targetEndpoints.length > 0) {
        await tx.delivery.createMany({
          data: targetEndpoints.map((ep) => ({
            eventId: created.id,
            endpointId: ep.id,
            status: "PENDING",
            nextAttemptAt: new Date(),
          })),
        });
      }

      return created;
    });

    return reply.status(202).send({
      success: true,
      message: "Test event dispatched",
      data: {
        eventId: event.id,
        eventType: event.eventType,
        matchedEndpointsCount: targetEndpoints.length,
        createdAt: event.createdAt,
      },
    });
  }
);



// MCP / API-Key Scoped: Send a test event (project resolved automatically from Bearer rd_live_...)
fastify.post(
  "/v1/mcp/test-event",
  {
    preHandler: authenticateApiKey,
    config: {
      rateLimit: {
        max: 10,
        timeWindow: "1 minute",
      },
    },
  },
  async (request, reply) => {
    const project = request.project!;
    const parsed = sendTestEventSchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.status(400).send({
        error: "Bad Request",
        message: parsed.error.issues[0]?.message || "Invalid request payload",
      });
    }

    const { eventType, payload, endpointId } = parsed.data;

    let targetEndpoints = [];

    if (endpointId) {
      const singleEndpoint = await prisma.endpoint.findFirst({
        where: {
          id: endpointId,
          projectId: project.id,
        },
      });

      if (!singleEndpoint) {
        return reply.status(404).send({ error: "Target endpoint not found" });
      }

      if (singleEndpoint.isDisabled) {
        return reply.status(400).send({
          error: "Bad Request",
          message: "Cannot send a test event to a disabled endpoint",
        });
      }

      targetEndpoints = [singleEndpoint];
    } else {
      const activeEndpoints = await prisma.endpoint.findMany({
        where: {
          projectId: project.id,
          isDisabled: false,
        },
      });

      targetEndpoints = activeEndpoints.filter((endpoint) =>
        isEventSubscribed(endpoint.eventsFilter, eventType)
      );
    }

    const event = await prisma.$transaction(async (tx) => {
      const created = await tx.event.create({
        data: {
          eventType,
          payload: payload as Prisma.InputJsonValue,
          projectId: project.id,
        },
      });

      if (targetEndpoints.length > 0) {
        await tx.delivery.createMany({
          data: targetEndpoints.map((ep) => ({
            eventId: created.id,
            endpointId: ep.id,
            status: "PENDING",
            nextAttemptAt: new Date(),
          })),
        });
      }

      return created;
    });

    return reply.status(202).send({
      success: true,
      message: "Test event dispatched",
      data: {
        eventId: event.id,
        eventType: event.eventType,
        matchedEndpointsCount: targetEndpoints.length,
        createdAt: event.createdAt,
      },
    });
  }
);
}