import type { FastifyReply, FastifyRequest } from "fastify";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "@relaydock/auth";

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(request.headers),
    });

    if (!session) {
      return reply.status(401).send({
        error: "Unauthorized",
        message: "You must be logged in to access this resource",
      });
    }

    request.authSession = session;
  } catch (error) {
    request.log.error(error, "Authentication check failed");

    return reply.status(500).send({
      error: "Internal server error",
      message: "Could not verify authentication",
    });
  }
}