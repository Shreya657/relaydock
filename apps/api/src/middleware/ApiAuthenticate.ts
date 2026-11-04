import type { FastifyReply, FastifyRequest } from "fastify";
import { prisma } from "@relaydock/db";
import { hashApiKey } from "../utils/crypto.js";


export async function authenticateApiKey(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const authHeader = request.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return reply.status(401).send({
      error: "Unauthorized",
      message: "Missing or invalid Authorization header. Expected format: 'Bearer rd_live_...'",
    });
  }

  const rawKey = authHeader.replace("Bearer ", "").trim();
  const keyHash = hashApiKey(rawKey);

  const apiKey = await prisma.apiKey.findUnique({
    where: { keyHash },
    include: { project: true },
  });

  if (!apiKey) {
    return reply.status(401).send({
      error: "Unauthorized",
      message: "Invalid API key",
    });
  }

  
  request.apiKey = apiKey;
  request.project = apiKey.project;

  prisma.apiKey.update({
    where: { id: apiKey.id },
    data: { lastUsedAt: new Date() },
  }).catch((err) => request.log.error(err, "Failed to update lastUsedAt"));
}