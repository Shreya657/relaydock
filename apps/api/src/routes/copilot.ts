import { type FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "@relaydock/db";
import { authenticate } from "../middleware/authenticate.js";
import { copilotGraph, Command } from "../copilot/graph.js";

const diagnoseBodySchema = z.object({
  deliveryId: z.string().min(1),
});

const resumeBodySchema = z.object({
  threadId: z.string().min(1),
  decision: z.enum(["yes", "no"]),
});

// Runs deterministic diagnostics + 1 Groq call, then pauses at interrupt() if a replay is proposed
export async function copilotRoutes(fastify: FastifyInstance) {

  
  fastify.post(
    "/v1/copilot/diagnose",
    {
      preHandler: authenticate,
      config: {
        rateLimit: {
          max: 5,
          timeWindow: "1 minute",
        },
      },
    },
    async (request, reply) => {
      const parsed = diagnoseBodySchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({
          error: "Invalid request body",
          details: parsed.error.issues,
        });
      }

      const { deliveryId } = parsed.data;
      const userId = request.authSession!.user.id;

      // Verify ownership before invoking the graph
      const delivery = await prisma.delivery.findFirst({
        where: {
          id: deliveryId,
          event: { project: { userId } },
        },
        select: { id: true, status: true },
      });

      if (!delivery) {
        return reply.status(404).send({ error: "Delivery not found" });
      }

      if (delivery.status === "PENDING" || delivery.status === "PROCESSING") {
        return reply.status(409).send({
          error: "Conflict",
          message: "Delivery is still in progress. Wait until it finishes or fails.",
        });
      }

      // Deterministic thread_id scoped to user + delivery so reopening doesn't mix runs
      const threadId = `copilot:${userId}:${deliveryId}`;
      const config = { configurable: { thread_id: threadId } };

      try {
        const result: any = await copilotGraph.invoke({ deliveryId }, config);

        if (result.__interrupt__?.length) {
          return reply.status(200).send({
            success: true,
            status: "paused",
            threadId,
            approval: result.__interrupt__[0].value,
          });
        }

        return reply.status(200).send({
          success: true,
          status: "completed",
          threadId,
          summary: result.summary,
          proposedAction: result.proposedAction,
          executionResult: result.executionResult || null,
        });
      } catch (err) {
        request.log.error(err, "Copilot diagnose failed");
        return reply.status(502).send({
          error: "Copilot diagnosis failed",
          message: err instanceof Error ? err.message : "Upstream LLM error",
        });
      }
    }
  );


  // Resumes a paused checkpoint with the user's yes/no approval
  fastify.post(
    "/v1/copilot/resume",
    {
      preHandler: authenticate,
      config: {
        rateLimit: {
          max: 10,
          timeWindow: "1 minute",
        },
      },
    },
    async (request, reply) => {
      const parsed = resumeBodySchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({
          error: "Invalid request body",
          details: parsed.error.issues,
        });
      }

      const { threadId, decision } = parsed.data;
      const userId = request.authSession!.user.id;

      // Ensure the user can only resume their own copilot thread
      if (!threadId.startsWith(`copilot:${userId}:`)) {
        return reply.status(403).send({ error: "Forbidden" });
      }

      const config = { configurable: { thread_id: threadId } };

      try {
        const finalResult: any = await copilotGraph.invoke(
          new Command({ resume: decision }),
          config
        );

        return reply.status(200).send({
          success: true,
          status: "completed",
          threadId,
          approved: finalResult.approved,
          executionResult: finalResult.executionResult,
        });
      } catch (err) {
        request.log.error(err, "Copilot resume failed");
        return reply.status(500).send({
          error: "Failed to resume copilot workflow",
          message: err instanceof Error ? err.message : "Unknown error",
        });
      }
    }
  );
}