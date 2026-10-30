import Fastify from "fastify";
import { prisma } from "@relaydock/db";
import prismaPlugin from "../plugins/prisma.js";
import "dotenv/config";


const app = Fastify({
  logger: true,
});




app.register(prismaPlugin);

app.get("/health", async () => {
  return {
    status: "ok",
    service: "relaydock-api",
    timestamp: new Date().toISOString(),
  };
});
app.get("/db", async () => {
  await app.prisma.$queryRaw`SELECT 1`;

  return {
    status: "ok",
    database: "connected",
  };
});

const start = async () => {
  try {
    await app.listen({
      port: 3001,
      host: "127.0.0.1",
    });
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
};

start();