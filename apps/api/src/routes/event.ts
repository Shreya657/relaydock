import type { FastifyInstance } from "fastify";
import { Prisma, prisma } from "@relaydock/db";
import { authenticateApiKey } from "../middleware/ApiAuthenticate.js";
import { ingestEventSchema } from "../schemas/event.schema.js";
import { isEventSubscribed } from "../utils/eventMatcher.js";
import { authenticate } from "../middleware/authenticate.js";
 import type { DeliveryStatus } from "@relaydock/db"; 


export async function eventRoutes(fastify: FastifyInstance) {


fastify.post(
  "/v1/events",
  { preHandler: authenticateApiKey,config: {
      rateLimit: {
        max: 60,
        timeWindow: "1 minute",
      },}, },
  async (request, reply) => {
    const project = request.project!;
    const body = ingestEventSchema.parse(request.body);

    // Extract & validate optional Idempotency Key header
    const rawIdempotencyKey =
  request.headers["idempotency-key"] ?? request.headers["x-idempotency-key"];
    let idempotencyKey: string | null = null;

    if (rawIdempotencyKey !== undefined) {
      if (typeof rawIdempotencyKey !== "string" || !rawIdempotencyKey.trim()) {
        return reply.status(400).send({
          error: "Bad Request",
          message: "Idempotency-Key header must be a non-empty string",
        });
      }

      idempotencyKey = rawIdempotencyKey.trim();

      if (idempotencyKey.length > 255) {
        return reply.status(400).send({
          error: "Bad Request",
          message: "Idempotency-Key must be 255 characters or fewer",
        });
      }
    }

    // return existing event if this Idempotency-Key was already processed
    if (idempotencyKey) {
      const existingEvent = await prisma.event.findUnique({
        where: {
          projectId_idempotencyKey: {
            projectId: project.id,
            idempotencyKey,
          },
        },
        include: {
          _count: { select: { deliveries: true } },
        },
      });

      if (existingEvent) {
        return reply.status(200).send({
          success: true,
          idempotentReplay: true,
          message: "Event already accepted (idempotency key matched)",
          data: {
            eventId: existingEvent.id,
            eventType: existingEvent.eventType,
            matchedEndpointsCount: existingEvent._count.deliveries,
            createdAt: existingEvent.createdAt,
          },
        });
      }
    }

    //  Fetch active endpoints for this project
    const activeEndpoints = await prisma.endpoint.findMany({
      where: {
        projectId: project.id,
        isDisabled: false,
      },
    });

    // Filter endpoints subscribed to this event type
    const matchingEndpoints = activeEndpoints.filter((endpoint) =>
      isEventSubscribed(endpoint.eventsFilter, body.eventType)
    );

    // Atomically persist Event & create Delivery records in DB
    try {
      const result = await prisma.$transaction(async (tx) => {
        const event = await tx.event.create({
          data: {
            eventType: body.eventType,
            payload: body.payload,
            projectId: project.id,
            idempotencyKey,
          },
        });

        // Create PENDING delivery jobs for each matching endpoint
        if (matchingEndpoints.length > 0) {
          await tx.delivery.createMany({
            data: matchingEndpoints.map((endpoint) => ({
              eventId: event.id,
              endpointId: endpoint.id,
              status: "PENDING",
              nextAttemptAt: new Date(),
            })),
          });
        }

        return event;
      });

      // 202 is for async req success
      return reply.status(202).send({
        success: true,
        idempotentReplay: false,
        message: "Event accepted for processing",
        data: {
          eventId: result.id,
          eventType: result.eventType,
          matchedEndpointsCount: matchingEndpoints.length,
          createdAt: result.createdAt,
        },
      });
    } catch (err) {
      // Handle simultaneous duplicate requests hitting the DB at the exact same millisecond
      if (
        idempotencyKey &&
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        const existingEvent = await prisma.event.findUnique({
          where: {
            projectId_idempotencyKey: {
              projectId: project.id,
              idempotencyKey,
            },
          },
          include: {
            _count: { select: { deliveries: true } },
          },
        });

        if (existingEvent) {
          return reply.status(200).send({
            success: true,
            idempotentReplay: true,
            message: "Event already accepted (idempotency key matched)",
            data: {
              eventId: existingEvent.id,
              eventType: existingEvent.eventType,
              matchedEndpointsCount: existingEvent._count.deliveries,
              createdAt: existingEvent.createdAt,
            },
          });
        }
      }

      throw err;
    }
  }
);


fastify.get(
    "/v1/projects/:projectId/events",
    { preHandler: authenticate },
    async (request, reply) => {
      const userId = request.authSession!.user.id;
      const { projectId } = request.params as { projectId: string };
      const {
        eventType,
        status,
        page = "1",
        limit = "15",
      } = request.query as {
        eventType?: string;
        status?: string;
        page?: string;
        limit?: string;
      };

      const project = await prisma.project.findFirst({
        where: { id: projectId, userId },
      });

      if (!project) {
        return reply.status(404).send({
          error: "Not Found",
          message: "Project not found or access denied",
        });
      }

      const parsedPage = Math.max(Number(page) || 1, 1);
      const parsedLimit = Math.min(Math.max(Number(limit) || 15, 1), 100);
      const skip = (parsedPage - 1) * parsedLimit;

      const where: Prisma.EventWhereInput = {
        projectId,
        ...(eventType
          ? {
              eventType: {
                contains: eventType,
                mode: "insensitive",
              },
            }
          : {}),
        deliveries:
          status && status !== "ALL"
            ? { some: { status: status as DeliveryStatus } }
            : { some: {} }, // Hides orphaned events with 0 deliveries
      };

      const [events, total] = await prisma.$transaction([
        prisma.event.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip,
          take: parsedLimit,
          include: {
            deliveries: {
              orderBy: { createdAt: "asc" },
              select: {
                id: true,
                status: true,
                attemptsCount: true,
                maxAttempts: true,
                nextAttemptAt: true,
                updatedAt: true,
                endpoint: {
                  select: {
                    id: true,
                    name: true,
                    url: true,
                  },
                },
                attempts: {
                  orderBy: { attemptNo: "desc" },
                  take: 1,
                  select: {
                    statusCode: true,
                    latencyMs: true,
                  },
                },
              },
            },
          },
        }),
        prisma.event.count({ where }),
      ]);

      return reply.send({
        success: true,
        data: events,
        pagination: {
          page: parsedPage,
          limit: parsedLimit,
          total,
          totalPages: Math.max(1, Math.ceil(total / parsedLimit)),
        },
      });
    }
  );


fastify.get(
  "/v1/projects/:projectId/events/:eventId",
  { preHandler: authenticate },
  async (request, reply) => {
    const userId = request.authSession!.user.id;
    const { projectId, eventId } = request.params as {
      projectId: string;
      eventId: string;
    };

    const event = await prisma.event.findFirst({
      where: {
        id: eventId,
        projectId,
        project: { userId },
      },
      include: {
        deliveries: {
          orderBy: { createdAt: "asc" },
          include: {
            endpoint: {
              select: {
                id: true,
                name: true,
                url: true,
                isDisabled: true,
              },
            },
            attempts: {
              orderBy: { attemptNo: "desc" },
            },
          },
        },
      },
    });

    if (!event) {
      return reply.status(404).send({
        error: "Not Found",
        message: "Event not found or access denied",
      });
    }

    return reply.send({
      success: true,
      data: event,
    });
  }
);




//mcp scoped routes for events (no auth session required, but requires valid project API key)
  fastify.get(
    "/v1/events",
    { preHandler: authenticateApiKey },
    async (request, reply) => {
      const project = request.project!;
      const {
        eventType,
        status,
        page = "1",
        limit = "25",
      } = request.query as {
        eventType?: string;
        status?: string;
        page?: string;
        limit?: string;
      };

      const parsedPage = Math.max(Number(page) || 1, 1);
      const parsedLimit = Math.min(Math.max(Number(limit) || 25, 1), 100);
      const skip = (parsedPage - 1) * parsedLimit;

      const where: Prisma.EventWhereInput = {
        projectId: project.id,
        ...(eventType
          ? {
              eventType: {
                contains: eventType,
                mode: "insensitive",
              },
            }
          : {}),
        deliveries:
          status && status !== "ALL"
            ? { some: { status: status as DeliveryStatus } }
            : { some: {} },
      };

      const [events, total] = await prisma.$transaction([
        prisma.event.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip,
          take: parsedLimit,
          include: {
            deliveries: {
              orderBy: { createdAt: "asc" },
              select: {
                id: true,
                status: true,
                attemptsCount: true,
                maxAttempts: true,
                nextAttemptAt: true,
                updatedAt: true,
                endpoint: {
                  select: {
                    id: true,
                    name: true,
                    url: true,
                  },
                },
                attempts: {
                  orderBy: { attemptNo: "desc" },
                  take: 1,
                  select: {
                    statusCode: true,
                    latencyMs: true,
                  },
                },
              },
            },
          },
        }),
        prisma.event.count({ where }),
      ]);

      return reply.send({
        success: true,
        data: events,
        pagination: {
          page: parsedPage,
          limit: parsedLimit,
          total,
          totalPages: Math.max(1, Math.ceil(total / parsedLimit)),
        },
      });
    }
  );

  fastify.get(
    "/v1/events/:eventId",
    { preHandler: authenticateApiKey },
    async (request, reply) => {
      const project = request.project!;
      const { eventId } = request.params as { eventId: string };

      const event = await prisma.event.findFirst({
        where: {
          id: eventId,
          projectId: project.id,
        },
        include: {
          deliveries: {
            orderBy: { createdAt: "asc" },
            include: {
              endpoint: {
                select: {
                  id: true,
                  name: true,
                  url: true,
                  isDisabled: true,
                },
              },
              attempts: {
                orderBy: { attemptNo: "desc" },
              },
            },
          },
        },
      });

      if (!event) {
        return reply.status(404).send({
          error: "Not Found",
          message: "Event not found in this project",
        });
      }

      return reply.send({
        success: true,
        data: event,
      });
    }
  );


  
}