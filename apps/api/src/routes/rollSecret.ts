import type { FastifyInstance } from "fastify";
import {z} from "zod";
import crypto from "node:crypto";
import { authenticate } from "../middleware/authenticate.js";
import { prisma } from "@relaydock/db";

const rotateSecretSchema = z.object({
  gracePeriodHours: z.number().min(0).max(720).default(24), // 0 = immediate, up to 30 days
});
export async function rollSecretRoutes(fastify: FastifyInstance) {
fastify.post(
  "/v1/projects/:projectId/endpoints/:endpointId/rotate-secret",
  { preHandler: authenticate },
  async (request, reply) => {
    const { projectId, endpointId } = request.params as {
      projectId: string;
      endpointId: string;
    };

    const parsed = rotateSecretSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      return reply.status(400).send({
        error: "Bad Request",
        message: parsed.error.issues[0]?.message || "Invalid gracePeriodHours",
      });
    }

    const { gracePeriodHours } = parsed.data;

    // 1. Verify project & endpoint ownership
    const endpoint = await prisma.endpoint.findFirst({
      where: {
        id: endpointId,
        projectId,
        project: {
          userId: request.authSession!.user.id,
        },
      },
    });

    if (!endpoint) {
      return reply.status(404).send({ error: "Endpoint not found" });
    }

    // 2. Generate new whsec_ signing secret
    const newSecret = `whsec_${crypto.randomBytes(24).toString("hex")}`;

    const hasGracePeriod = gracePeriodHours > 0;
    const previousSecret = hasGracePeriod ? endpoint.secret : null;
    const previousSecretExpiresAt = hasGracePeriod
      ? new Date(Date.now() + gracePeriodHours * 60 * 60 * 1000)
      : null;

    // 3. Atomically rotate secrets
    const updated = await prisma.endpoint.update({
      where: { id: endpoint.id },
      data: {
        secret: newSecret,
        previousSecret,
        previousSecretExpiresAt,
      },
    });

    return reply.status(200).send({
      success: true,
      message: hasGracePeriod
        ? `Signing secret rotated. Previous secret remains valid for ${gracePeriodHours}h.`
        : "Signing secret rotated immediately. Previous secret revoked.",
      data: updated,
    });
  }
);
}