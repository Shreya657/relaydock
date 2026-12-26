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
import { sendTestRoutes } from "./routes/sendTest.js";
import { rollSecretRoutes } from "./routes/rollSecret.js";
import { bulkReplayHandler } from "./routes/bulkReplay.js";
import { inboundRoutes } from "./routes/inbound.js";
import rateLimit from "@fastify/rate-limit";
import { copilotRoutes } from "./routes/copilot.js";

const app = Fastify({
  logger: true,
  trustProxy: true,
});

const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:9000",
  ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL] : []),
];

// Configure CORS 
await app.register(cors, {
  origin: allowedOrigins,
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "Cookie"],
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

// Mount BetterAuth handler for ALL HTTP verbs under /api/auth/*
app.route({
  method: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  url: "/api/auth/*",

  async handler(request, reply) {
    try {
      const url = new URL(
        request.url,
       `${request.protocol}://${request.headers.host || "localhost:3001"}`
      );

      const headers = fromNodeHeaders(request.headers);

      // Handle raw body serialization cleanly
      const body =
        request.body && Object.keys(request.body).length > 0
          ? JSON.stringify(request.body)
          : undefined;

      const authRequest = new Request(url.toString(), {
        method: request.method,
        headers,
        body: body ?? null,
      });

      const response = await auth.handler(authRequest);

      reply.status(response.status);

      response.headers.forEach((value, key) => {
        reply.header(key, value);
      });

      return reply.send(
        response.body ? await response.text() : null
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
  }
);



await app.register(rateLimit, {
  global: true,
  max: 120, // 120 requests per minute per IP/key by default
  timeWindow: "1 minute",
  keyGenerator: (req) => {
    // Rate-limit by API key if present, otherwise by client IP
    return req.authSession?.user?.id ||
      req.headers.authorization ||
      req.ip
  },
  errorResponseBuilder: (_req, context) => ({
    success: false,
    error: `Rate limit exceeded. Try again in ${Math.ceil(context.ttl / 1000)}s.`,
  }),
});

const start = async () => {
  try {
    await prisma.$connect();
    console.log("database connected");

    app.register(projectRoutes);
    app.register(apiKeyRoutes);
    app.register(endpointRoutes);
    app.register(eventRoutes);
    app.register(manualReplayRoutes);
    app.register(sendTestRoutes);
    app.register(rollSecretRoutes);
    app.register(bulkReplayHandler)
    app.register(inboundRoutes);
app.register(copilotRoutes);
   await app.listen({
  port: Number(process.env.PORT) || 3001,
  host: "0.0.0.0",
});
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
};

start();