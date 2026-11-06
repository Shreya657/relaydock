import fastify, { type FastifyInstance } from "fastify";
import { authenticate } from "../middleware/authenticate.js";
import { prisma } from "@relaydock/db";


export async function manualReplayRoutes(fastify: FastifyInstance) {
fastify.post("/v1/deliveries/:id/replay", { preHandler: authenticate }, async (request, reply) => {
  const { id } = request.params as { id: string };

  const delivery = await prisma.delivery.findUnique({
    where: { id },
  });

  if (!delivery) {
    return reply.status(404).send({ error: "Delivery not found" });
  }

  // Reset the delivery state so the worker claims it immediately on the next poll cycle
  const updatedDelivery = await prisma.delivery.update({
    where: { id },
    data: {
      status: "PENDING",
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
}