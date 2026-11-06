import type { FastifyInstance } from "fastify";
import { prisma } from "@relaydock/db";
import { authenticateApiKey } from "../middleware/ApiAuthenticate.js";
import { ingestEventSchema } from "../schemas/event.schema.js";
import { isEventSubscribed } from "../utils/eventMatcher.js";


export async function eventRoutes(fastify: FastifyInstance) {

  fastify.post("/v1/events", { preHandler: authenticateApiKey }, async (request, reply) => {
    const project = request.project!;
    const body = ingestEventSchema.parse(request.body);

    // fetch active endpoints for this project
    const activeEndpoints = await prisma.endpoint.findMany({
      where: {
        projectId: project.id,
        isDisabled: false,
      },
    });

    // filter endpoints subscribed to this event type
    const matchingEndpoints = activeEndpoints.filter((endpoint) =>
      isEventSubscribed(endpoint.eventsFilter, body.eventType)
    );

    // atomically persist Event & create Delivery records in DB
    const result = await prisma.$transaction(async (tx) => {
      const event = await tx.event.create({
        data: {
          eventType: body.eventType,
          payload: body.payload,
          projectId: project.id,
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

   //202 is for async req success
    return reply.status(202).send({
      success: true,
      message: "Event accepted for processing",
      data: {
        eventId: result.id,
        eventType: result.eventType,
        matchedEndpointsCount: matchingEndpoints.length,
        createdAt: result.createdAt,
      },
    });
  });


  
}