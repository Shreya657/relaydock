import { z } from "zod";

export const createApiKeySchema = z.object({
  name: z.string().min(1, "Key name is required").max(100).default("Default Key"),
});

export const apiKeyParamsSchema = z.object({
  projectId: z.string().min(1),
  keyId: z.string().min(1).optional(),
});