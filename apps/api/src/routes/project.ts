import type { FastifyInstance } from "fastify";
import { prisma } from "@relaydock/db";
import { authenticate } from "../middleware/authenticate.js";
import { createProjectSchema, projectParamsSchema, updateProjectSchema } from "../schemas/project.schema.js";
import { generateApiKey } from "../utils/crypto.js";

export async function projectRoutes(fastify: FastifyInstance) {

  fastify.addHook("preHandler", authenticate);

  // create a new Project+ auto generate default api key
 fastify.post("/v1/projects", async (request, reply) => {
    const userId = request.authSession!.user.id;
    const body = createProjectSchema.parse(request.body);

    const { rawKey, keyPrefix, keyHash } = generateApiKey();

  //make the project and api creation atomic
    const result = await prisma.$transaction(async (tx) => {
      const project = await tx.project.create({
        data: {
          name: body.name,
          userId: userId,
          ...(body.description ? { description: body.description } : {}),
          apiKeys: {
            create: {
              name: "Default Key",
              keyPrefix,
              keyHash,
            },
          },
        },
        include: {
          apiKeys: {
            select: {
              id: true,
              name: true,
              keyPrefix: true,
              createdAt: true,
            },
          },
        },
      });

      return { project, rawKey };
    });

    return reply.status(201).send({
      success: true,
      data: {
        ...result.project,
       
        defaultApiKey: {
          id: result?.project?.apiKeys[0]?.id,
          name: result?.project?.apiKeys[0]?.name,
          keyPrefix: result?.project?.apiKeys[0]?.keyPrefix,
          apiKey: result?.rawKey,
          createdAt: result?.project?.apiKeys[0]?.createdAt,
        },
      },
    });
  });

  // get all projs
  fastify.get("/v1/projects", async (request, reply) => {
    const userId = request.authSession!.user.id;

    const projects = await prisma.project.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            endpoints: true,
            apiKeys: true,
            events: true,
          },
        },
      },
    });

    return reply.send({
      success: true,
      data: projects,
    });
  });

  // get proj by id
  fastify.get("/v1/projects/:id", async (request, reply) => {
    const userId = request.authSession!.user.id;
    const { id } = projectParamsSchema.parse(request.params);

    const project = await prisma.project.findFirst({
      where: { id, userId },
      include: {
        _count: {
          select: {
            endpoints: true,
            apiKeys: true,
            events: true,
          },
        },
      },
    });

    if (!project) {
      return reply.status(404).send({
        error: "Not Found",
        message: "Project not found or access denied",
      });
    }

    return reply.send({
      success: true,
      data: project,
    });
  });

  // update proj
  fastify.patch("/v1/projects/:id", async (request, reply) => {
    const userId = request.authSession!.user.id;
    const { id } = projectParamsSchema.parse(request.params);
    const body = updateProjectSchema.parse(request.body);

    // Verify ownership before update
    const existingProject = await prisma.project.findFirst({
      where: { id, userId },
    });

    if (!existingProject) {
      return reply.status(404).send({
        error: "Not Found",
        message: "Project not found or access denied",
      });
    }

    const updatedProject = await prisma.project.update({
      where: { id },
      data: body,
    });

    return reply.send({
      success: true,
      data: updatedProject,
    });
  });

  // dlt proj
  fastify.delete("/v1/projects/:id", async (request, reply) => {
    const userId = request.authSession!.user.id;
    const { id } = projectParamsSchema.parse(request.params);

    const existingProject = await prisma.project.findFirst({
      where: { id, userId },
    });

    if (!existingProject) {
      return reply.status(404).send({
        error: "Not Found",
        message: "Project not found or access denied",
      });
    }

    await prisma.project.delete({
      where: { id },
    });

    return reply.send({
      success: true,
      message: "Project deleted successfully",
    });
  });

  // Get live telemetry & summary stats for a project
fastify.get("/v1/projects/:id/stats", async (request, reply) => {
  const userId = request.authSession!.user.id;
  const { id } = projectParamsSchema.parse(request.params);

  const project = await prisma.project.findFirst({
    where: { id, userId },
    include: {
      _count: {
        select: {
          endpoints: true,
          apiKeys: true,
          events: true,
        },
      },
    },
  });

  if (!project) {
    return reply.status(404).send({
      error: "Not Found",
      message: "Project not found or access denied",
    });
  }

  // Group deliveries by status for this project
  const deliveryGroups = await prisma.delivery.groupBy({
    by: ["status"],
    where: {
      event: { projectId: id },
    },
    _count: {
      _all: true,
    },
  });

  const breakdown = {
    SUCCESS: 0,
    FAILED: 0,
    PENDING: 0,
    PROCESSING: 0,
    RETRYING: 0,
  };

  for (const row of deliveryGroups) {
    breakdown[row.status] = row._count._all;
  }

  const totalDeliveries = Object.values(breakdown).reduce((a, b) => a + b, 0);
  const completedDeliveries = breakdown.SUCCESS + breakdown.FAILED;
  const successRate =
    completedDeliveries > 0
      ? Math.round((breakdown.SUCCESS / completedDeliveries) * 1000) / 10
      : 100;

  // Fetch 5 most recent events for quick overview feed
  const recentEvents = await prisma.event.findMany({
    where: { projectId: id },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: {
      id: true,
      eventType: true,
      createdAt: true,
      deliveries: {
        select: {
          status: true,
        },
      },
    },
  });

  return reply.send({
    success: true,
    data: {
      counts: {
        endpoints: project._count.endpoints,
        apiKeys: project._count.apiKeys,
        events: project._count.events,
        deliveries: totalDeliveries,
      },
      deliveries: breakdown,
      successRate,
      recentEvents,
    },
  });
});
}