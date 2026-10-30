import type { auth } from "@exchange/auth";

type AuthUser = typeof auth.$Infer.Session.user;

declare module "fastify" {
  interface FastifyRequest {
    user: AuthUser;
  }
}