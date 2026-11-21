import fastify, { type FastifyInstance } from "fastify";
import { z } from "zod";
import { authenticate } from "../middleware/authenticate.js";
import { prisma } from "@relaydock/db";

const bulkReplaySchema = z.object({
  endpointId: z.string().optional(),
  sinceHours: z.number().min(1).max(720).optional(), // e.g. 1, 6, 24, 168; omit for all time
  limit: z.number().min(1).max(500).default(250),
});
export async function bulkReplayHandler(fastify:FastifyInstance) {
fastify.post(
  "/v1/projects/:projectId/deliveries/bulk-replay",
  { preHandler: authenticate,config: {
      rateLimit: {
        max: 3,
        timeWindow: "1 minute",
      },
    }, },
  async (request, reply) => {
    const { projectId } = request.params as { projectId: string };

    const parsed = bulkReplaySchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      return reply.status(400).send({
        error: "Bad Request",
        message: parsed.error.issues[0]?.message || "Invalid bulk replay parameters",
      });
    }

    const { endpointId, sinceHours, limit } = parsed.data;

    // project ownership
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        userId: request.authSession!.user.id,
      },
      select: { id: true },
    });

    if (!project) {
      return reply.status(404).send({ error: "Project not found" });
    }

    const createdAfter = sinceHours
      ? new Date(Date.now() - sinceHours * 60 * 60 * 1000)
      : undefined;

    // only FAILED deliveries on active (non-disabled) endpoints
    const baseWhere = {
      status: "FAILED" as const,
      endpoint: {
        projectId,
        isDisabled: false,
        ...(endpointId ? { id: endpointId } : {}),
      },
      ...(createdAfter ? { createdAt: { gte: createdAfter } } : {}),
    };

    //  Fetch up to `limit` matching failed delivery IDs (oldest first so events replay in order)
    const candidates = await prisma.delivery.findMany({
      where: baseWhere,
      orderBy: { createdAt: "asc" },
      take: limit,
      select: { id: true, maxAttempts: true },
    });

    if (candidates.length === 0) {
      return reply.status(200).send({
        success: true,
        requeuedCount: 0,
        remainingFailedCount: 0,
        message: "No eligible failed deliveries found for this filter.",
      });
    }

    // Stagger nextAttemptAt (150ms per delivery) to prevent thundering herd spikes
    const nowMs = Date.now();
    const STAGGER_INTERVAL_MS = 150;

    await prisma.$transaction(
      candidates.map((delivery, idx) =>
        prisma.delivery.update({
          where: { id: delivery.id },
          data: {
            status: "PENDING",
            // Grant a fresh retry budget (e.g., reset attemptsCount to 0 or bump maxAttempts)
            attemptsCount: 0,
            nextAttemptAt: new Date(nowMs + idx * STAGGER_INTERVAL_MS),
            updatedAt: new Date(),
          },
        })
      )
    );

    // Count any remaining failed deliveries beyond the batch cap
    const remainingFailedCount = await prisma.delivery.count({
      where: baseWhere,
    });

    return reply.status(200).send({
      success: true,
      requeuedCount: candidates.length,
      remainingFailedCount,
      message:
        remainingFailedCount > 0
          ? `Requeued ${candidates.length} deliveries (staggered). ${remainingFailedCount} failed deliveries still remain.`
          : `Successfully requeued ${candidates.length} failed ${
              candidates.length === 1 ? "delivery" : "deliveries"
            }.`,
    });
  }
);
}