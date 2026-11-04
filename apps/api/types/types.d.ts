import "fastify";
import type { PrismaClient } from "@relaydock/db";
import type { auth } from "@relaydock/auth";

type AuthSession = Awaited<
  ReturnType<typeof auth.api.getSession>
>;

declare module "fastify" {
  interface FastifyInstance {
    prisma: PrismaClient;
  }

  interface FastifyRequest {
    authSession: AuthSession;
      apiKey?: ApiKey;
    project?: Project;
  }
 
}