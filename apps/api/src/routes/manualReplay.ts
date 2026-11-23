import fastify, { type FastifyInstance } from "fastify";
import { authenticate } from "../middleware/authenticate.js";
import { prisma } from "@relaydock/db";
import { authenticateApiKey } from "../middleware/ApiAuthenticate.js";


export async function manualReplayRoutes(fastify: FastifyInstance) {
fastify.post("/v1/deliveries/:id/replay", { preHandler: authenticate, config: {
      rateLimit: {
        max: 10,
        timeWindow: "1 minute",
      },
    }, }, async (request, reply) => {
  const { id } = request.params as { id: string };

  const delivery = await prisma.delivery.findFirst({
    where: { id ,
      event: {
        project: {
          userId: request.authSession!.user.id,
        },
      },
    },
   
  });

  if (!delivery) {
    return reply.status(404).send({ error: "Delivery not found" });
  }

  if (delivery.status === "PENDING" || delivery.status === "PROCESSING") {
      return reply.status(409).send({
        error: "Conflict",
        message: "Delivery is already queued or currently processing",
      });
    }


    const nextMaxAttempts =
      delivery.attemptsCount >= delivery.maxAttempts
        ? delivery.attemptsCount + 1
        : delivery.maxAttempts;

  // Reset the delivery state so the worker claims it immediately on the next poll cycle
  const updatedDelivery = await prisma.delivery.update({
    where: { id },
    data: {
      status: "PENDING",
      attemptsCount: nextMaxAttempts,
      nextAttemptAt: new Date(), // Immediate execution
      updatedAt: new Date(),
    },
  });

  return reply.status(200).send({
    success: true,
    message: "Delivery re-queued for immediate execution",
    data: updatedDelivery,
  });
});


//mcp scoped routes for manual replay (no auth session required, but requires valid project API key)
fastify.post(
    "/v1/mcp/deliveries/:id/replay",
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
      const { id } = request.params as { id: string };
      const project = request.project!;

      const delivery = await prisma.delivery.findFirst({
        where: {
          id,
          event: { projectId: project.id },
        },
      });

      if (!delivery) {
        return reply.status(404).send({ error: "Delivery not found in this project" });
      }

      if (delivery.status === "PENDING" || delivery.status === "PROCESSING") {
        return reply.status(409).send({
          error: "Conflict",
          message: "Delivery is already queued or currently processing",
        });
      }

      const nextMaxAttempts =
        delivery.attemptsCount >= delivery.maxAttempts
          ? delivery.attemptsCount + 1
          : delivery.maxAttempts;

      const updatedDelivery = await prisma.delivery.update({
        where: { id },
        data: {
          status: "PENDING",
          attemptsCount: nextMaxAttempts,
          nextAttemptAt: new Date(),
          updatedAt: new Date(),
        },
      });

      return reply.status(200).send({
        success: true,
        message: "Delivery re-queued for immediate execution",
        data: updatedDelivery,
      });
    }
  );



}