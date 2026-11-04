import { z } from "zod";

export const ingestEventSchema = z.object({
  eventType: z.string().min(1, "eventType is required").max(100),
  payload: z.record(z.string(), z.any()).refine((val) => Object.keys(val).length > 0, {
    message: "payload must be a non-empty JSON object",
  }),
});

export type IngestEventInput = z.infer<typeof ingestEventSchema>;