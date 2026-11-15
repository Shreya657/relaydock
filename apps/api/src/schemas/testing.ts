import { z } from "zod";
export const sendTestEventSchema = z.object({
  eventType: z.string().min(1, "Event type is required").max(100),
  payload: z.record(z.string(), z.unknown()),
  endpointId: z.string().optional(), // If omitted, fans out to all matching active endpoints
});