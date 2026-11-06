import "dotenv/config";
import Fastify from "fastify";
import { prisma } from "@relaydock/db";
import prismaPlugin from "../plugins/prisma.js";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "@relaydock/auth";
import { authenticate } from "./middleware/authenticate.js";
import cors from "@fastify/cors";
import { projectRoutes } from "./routes/project.js";
import { apiKeyRoutes } from "./routes/apiKeys.js";
import { endpointRoutes } from "./routes/endpoint.js";
import { eventRoutes } from "./routes/event.js";
import { manualReplayRoutes } from "./routes/manualReplay.js";


const app = Fastify({
  logger: true,
});

app.register(cors, {
  origin: ["http://localhost:3000"],
  credentials: true,
});

app.decorateRequest("authSession", null);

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

app.route({
  method: ["GET", "POST"],
  url: "/api/auth/*",

  async handler(request, reply) {
    try {
      const url = new URL(
        request.url,
        `http://${request.headers.host}`,
      );

      const headers = fromNodeHeaders(request.headers);

      const authRequest = new Request(url.toString(), {
        method: request.method,
        headers,
        ...(request.body
          ? { body: JSON.stringify(request.body) }
          : {}),
      });

      const response = await auth.handler(authRequest);

      reply.status(response.status);

      response.headers.forEach((value, key) => {
        reply.header(key, value);
      });

      return reply.send(
        response.body ? await response.text() : null,
      );
    } catch (error) {
      request.log.error(error, "Authentication handler failed");

      return reply.status(500).send({
        error: "Internal authentication error",
        code: "AUTH_FAILURE",
      });
    }
  },
});

app.get(
  "/api/me",
  {
    preHandler: authenticate,
  },
  async (request) => {
    return {
      user: request.authSession!.user,
    };
  },
);

const start = async () => {
  try {
     await prisma.$connect();
      console.log("database connected");
     app.register(projectRoutes);
   app.register(apiKeyRoutes);
   app.register(endpointRoutes);
   app.register(eventRoutes); 
   app.register(manualReplayRoutes);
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