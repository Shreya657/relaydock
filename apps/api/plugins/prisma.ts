import fp from "fastify-plugin";
import type { FastifyPluginAsync } from "fastify";
import { prisma } from "@relaydock/db";
import "dotenv/config";
const prismaPlugin: FastifyPluginAsync = async (app) => {
    // console.log("DATABASE_URL loaded:", Boolean(process.env.DATABASE_URL));
  app.decorate("prisma", prisma);

  app.addHook("onClose", async (app) => {
    await app.prisma.$disconnect();
  });
};

export default fp(prismaPlugin);