import { prisma } from "@relaydock/db";
import type { DeliveryStatus } from "@relaydock/db";

export interface ClaimedJob {
  deliveryId: string;
  eventId: string;
  endpointId: string;
  eventType: string;
  payload: Record<string, any>;
  targetUrl: string;
  secret: string;
  previousSecret?: string | null ;
  previousSecretExpiresAt?: Date | null;
  attemptsCount: number;
  maxAttempts: number;
}


export async function claimDueDeliveries(batchSize = 10): Promise<ClaimedJob[]> {
  const now = new Date();
  const STALE_THRESHOLD_SECONDS = 300; // 5 minutes
  const staleBefore = new Date(now.getTime() - STALE_THRESHOLD_SECONDS * 1000);

  return await prisma.$transaction(async (tx) => {
    // fetch & lock due deliveries without blocking other concurrent workers
    const dueDeliveries = await tx.$queryRaw<
      Array<{
        id: string;
        eventId: string;
        endpointId: string;
        attemptsCount: number;
        maxAttempts: number;
      }>
    >`
      SELECT d.id, d."eventId", d."endpointId", d."attemptsCount", d."maxAttempts"
      FROM "delivery" d
      INNER JOIN "endpoint" e ON e.id = d."endpointId"
      WHERE e."isDisabled" = false
        AND (
          (d.status IN ('PENDING', 'RETRYING') AND d."nextAttemptAt" <= ${now}::timestamp)
          OR
          (d.status = 'PROCESSING' AND d."updatedAt" <= ${staleBefore}::timestamp)
        )
      ORDER BY d."nextAttemptAt" ASC
      LIMIT ${batchSize}
      FOR UPDATE OF d SKIP LOCKED;
    `;

    if (dueDeliveries.length === 0) {
      return [];
    }

    const claimedIds = dueDeliveries.map((d) => d.id);

    // Mark claimed rows as 'PROCESSING' atomically within the same transaction
    await tx.delivery.updateMany({
      where: { id: { in: claimedIds } },
      data: {
        status: "PROCESSING" as DeliveryStatus,
        updatedAt: new Date(),
      },
    });

    // Hydrate event payload and endpoint details for claimed jobs
    const fullJobs = await tx.delivery.findMany({
      where: { id: { in: claimedIds } },
      include: {
        event: {
          select: {
            eventType: true,
            payload: true,
          },
        },
        endpoint: {
          select: {
            url: true,
            secret: true,
            previousSecret: true,
            previousSecretExpiresAt: true,
            isDisabled: true,
          },
        },
      },
    });

    // Map DB records into strongly-typed worker jobs
    return fullJobs
      .filter((j) => !j.endpoint.isDisabled) // Ignore manually disabled endpoints
      .map((j) => ({
        deliveryId: j.id,
        eventId: j.eventId,
        endpointId: j.endpointId,
        eventType: j.event.eventType,
        payload: j.event.payload as Record<string, any>,
        targetUrl: j.endpoint.url,
        secret: j.endpoint.secret,
        previousSecret: j.endpoint.previousSecret,
        previousSecretExpiresAt: j.endpoint.previousSecretExpiresAt,
        attemptsCount: j.attemptsCount,
        maxAttempts: j.maxAttempts,
      }));
  },
{
    maxWait: 15000, // Wait up to 15s for Neon compute wake-up / pool connection
    timeout: 15000, // Allow 15s for the transaction to complete
  });
}