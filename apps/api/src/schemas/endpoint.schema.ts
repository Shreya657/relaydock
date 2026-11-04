import { z } from "zod";

export const createEndpointSchema = z.object({
  name: z.string().min(1, "Endpoint name is required").max(100),
  url: z.string().url("Must be a valid HTTP or HTTPS URL"),
  description: z.string().max(500).optional(),
  eventsFilter: z.array(z.string()).default(["*"]),
});

export const updateEndpointSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  url: z.string().url("Must be a valid HTTP or HTTPS URL").optional(),
  description: z.string().max(500).optional(),
  eventsFilter: z.array(z.string()).optional(),
  isDisabled: z.boolean().optional(),
});

export const endpointParamsSchema = z.object({
  projectId: z.string().min(1),
  endpointId: z.string().min(1).optional(),
});

export type CreateEndpointInput = z.infer<typeof createEndpointSchema>;
export type UpdateEndpointInput = z.infer<typeof updateEndpointSchema>;