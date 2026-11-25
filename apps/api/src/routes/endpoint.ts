import type { FastifyInstance } from "fastify";
import { prisma } from "@relaydock/db";
import { authenticate } from "../middleware/authenticate.js";
import { createEndpointSchema, endpointParamsSchema, updateEndpointSchema } from "../schemas/endpoint.schema.js";
import { generateEndpointSecret } from "../utils/crypto.js";
import { resolveAuthScope } from "./inbound.js";


export async function endpointRoutes(fastify: FastifyInstance) {
  await fastify.register(async function sessionEndpointRoutes(scope) {
    scope.addHook("preHandler", authenticate);

  // register a new endpoint for a proj
  scope.post("/v1/projects/:projectId/endpoints", async (request, reply) => {
    const userId = request.authSession!.user.id;
    const { projectId } = endpointParamsSchema.parse(request.params);
    const body = createEndpointSchema.parse(request.body);

    // verify project ownership
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
    });

    if (!project) {
      return reply.status(404).send({
        error: "Not Found",
        message: "Project not found or access denied",
      });
    }

    const secret = generateEndpointSecret();

    const endpoint = await prisma.endpoint.create({
      data: {
        name: body.name,
        url: body.url,
        secret,
        eventsFilter: body.eventsFilter,
        projectId,
        ...(body.description ? { description: body.description } : {}),
      },
    });

    return reply.status(201).send({
      success: true,
      data: endpoint,
    });
  });

  // get all Endpoints for a proj
  scope.get("/v1/projects/:projectId/endpoints", async (request, reply) => {
    const userId = request.authSession!.user.id;
    const { projectId } = endpointParamsSchema.parse(request.params);

    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
    });

    if (!project) {
      return reply.status(404).send({
        error: "Not Found",
        message: "Project not found or access denied",
      });
    }

    const endpoints = await prisma.endpoint.findMany({
      where: { projectId },
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { deliveries: true },
        },
      },
    });

    return reply.send({
      success: true,
      data: endpoints,
    });
  });

  // get endpoint by id
  scope.get("/v1/projects/:projectId/endpoints/:endpointId", async (request, reply) => {
    const userId = request.authSession!.user.id;
    const { projectId, endpointId } = endpointParamsSchema.parse(request.params);

    const endpoint = await prisma.endpoint.findFirst({
      where: {
        id: endpointId,
        projectId,
        project: { userId },
      },
      include: {
        _count: {
          select: { deliveries: true },
        },
      },
    });

    if (!endpoint) {
      return reply.status(404).send({
        error: "Not Found",
        message: "Endpoint not found or access denied",
      });
    }

    return reply.send({
      success: true,
      data: endpoint,
    });
  });

  // update endpoint
  scope.patch("/v1/projects/:projectId/endpoints/:endpointId", async (request, reply) => {
    const userId = request.authSession!.user.id;
    const { projectId, endpointId } = endpointParamsSchema.parse(request.params);
    const body = updateEndpointSchema.parse(request.body);

    const existingEndpoint = await prisma.endpoint.findFirst({
      where: {
        id: endpointId,
        projectId,
        project: { userId },
      },
    });

    if (!existingEndpoint) {
      return reply.status(404).send({
        error: "Not Found",
        message: "Endpoint not found or access denied",
      });
    }

    const updatedEndpoint = await prisma.endpoint.update({
      where: { id: endpointId },
      data: {
        ...(body.name ? { name: body.name } : {}),
         ...(body.url ? { url: body.url } : {}),
         ...(body.eventsFilter ? { eventsFilter: body.eventsFilter } : {}),
        ...(body.isDisabled !== undefined ? { isDisabled: body.isDisabled } : {}),
         ...(body.description !== undefined ? { description: body.description } : {}),
      },
    });

    return reply.send({
      success: true,
      data: updatedEndpoint,
    });
  });

  // Delete an Endpoint
scope.delete("/v1/projects/:projectId/endpoints/:endpointId", async (request, reply) => {
    const userId = request.authSession!.user.id;
    const { projectId, endpointId } = endpointParamsSchema.parse(request.params);

    const existingEndpoint = await prisma.endpoint.findFirst({
      where: {
        id: endpointId,
        projectId,
        project: { userId },
      },
    });

    if (!existingEndpoint) {
      return reply.status(404).send({
        error: "Not Found",
        message: "Endpoint not found or access denied",
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.endpoint.delete({
        where: { id: endpointId },
      });

      await tx.event.deleteMany({
        where: {
          projectId,
          deliveries: { none: {} },
        },
      });
    });

    return reply.send({
      success: true,
      message: "Endpoint deleted successfully",
    });
  });
})


//mcp scoped routes for endpoints (no auth session required, but requires valid project API key)
fastify.get("/v1/endpoints", async (request, reply) => {
    const auth = await resolveAuthScope(request);
    if (!auth?.projectId) {
      return reply.status(401).send({
        error: "Unauthorized",
        message: "Valid project API key (Bearer rd_live_...) required",
      });
    }

    const endpoints = await prisma.endpoint.findMany({
      where: { projectId: auth.projectId },
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { deliveries: true } },
      },
    });

    return reply.send({ success: true, data: endpoints });
  });

  fastify.post("/v1/endpoints", async (request, reply) => {
    const auth = await resolveAuthScope(request);
    if (!auth?.projectId) {
      return reply.status(401).send({
        error: "Unauthorized",
        message: "Valid project API key (Bearer rd_live_...) required",
      });
    }

    const body = createEndpointSchema.parse(request.body);
    const secret = generateEndpointSecret();

    const endpoint = await prisma.endpoint.create({
      data: {
        name: body.name,
        url: body.url,
        secret,
        eventsFilter: body.eventsFilter,
        projectId: auth.projectId,
        ...(body.description ? { description: body.description } : {}),
      },
    });

    return reply.status(201).send({ success: true, data: endpoint });
  });
}