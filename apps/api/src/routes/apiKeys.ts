import type { FastifyInstance } from "fastify";
import { prisma } from "@relaydock/db";
import { authenticate } from "../middleware/authenticate.js";
import { apiKeyParamsSchema, createApiKeySchema } from "../schemas/apiKey.schema.js";
import { generateApiKey } from "../utils/crypto.js";


export async function apiKeyRoutes(fastify: FastifyInstance) {
  fastify.addHook("preHandler", authenticate);

  // generate a new key
  fastify.post("/v1/projects/:projectId/keys", async (request, reply) => {
    const userId = request.authSession!.user.id;
    const { projectId } = apiKeyParamsSchema.parse(request.params);
    const body = createApiKeySchema.parse(request.body ?? {});

    // Ensure project exists and belongs to the user
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
    });

    if (!project) {
      return reply.status(404).send({
        error: "Not Found",
        message: "Project not found or access denied",
      });
    }

    const { rawKey, keyPrefix, keyHash } = generateApiKey();

    const apiKey = await prisma.apiKey.create({
      data: {
        name: body.name,
        keyPrefix,
        keyHash,
        projectId,
      },
    });

    return reply.status(201).send({
      success: true,
      data: {
        id: apiKey.id,
        name: apiKey.name,
        keyPrefix: apiKey.keyPrefix,
        apiKey: rawKey, 
        createdAt: apiKey.createdAt,
      },
    });
  });

  // get all the keys in a project
  fastify.get("/v1/projects/:projectId/keys", async (request, reply) => {
    const userId = request.authSession!.user.id;
    const { projectId } = apiKeyParamsSchema.parse(request.params);

    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
    });

    if (!project) {
      return reply.status(404).send({
        error: "Not Found",
        message: "Project not found or access denied",
      });
    }

    const keys = await prisma.apiKey.findMany({
      where: { projectId },
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        lastUsedAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return reply.send({
      success: true,
      data: keys,
    });
  });

  //  Revoke an API Key
  fastify.delete("/v1/projects/:projectId/keys/:keyId", async (request, reply) => {
    const userId = request.authSession!.user.id;
    const { projectId, keyId } = apiKeyParamsSchema.parse(request.params);

    if (!keyId) {
      return reply.status(400).send({
        error: "Bad Request",
        message: "API Key ID is required",
      });
    }

    // Verify key belongs to a project owned by the user
    const apiKey = await prisma.apiKey.findFirst({
      where: {
        id: keyId,
        projectId,
        project: { userId },
      },
    });

    if (!apiKey) {
      return reply.status(404).send({
        error: "Not Found",
        message: "API Key not found or access denied",
      });
    }

    await prisma.apiKey.delete({
      where: { id: keyId },
    });

    return reply.send({
      success: true,
      message: "API Key revoked successfully",
    });
  });
}