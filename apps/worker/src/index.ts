import "dotenv/config";
import { prisma } from "@relaydock/db";
import type { DeliveryStatus } from "@relaydock/db";
import { claimDueDeliveries, type ClaimedJob } from "./queue/poller.js";
import { validateDestinationUrl } from "./security/ssrfGuard.js";
import { dispatchWebhook } from "./http/dispatcher.js";
import { calculateNextAttemptAt } from "./retry/backoff.js";


const BATCH_SIZE = 10;
const POLL_INTERVAL_MS = 1000; //1 sec


function isFatalError(statusCode: number | null): boolean {
  if (statusCode === null)
   return false; // Network timeouts / drops are retryable
  
  // 429 (Rate Limit)  
  if (statusCode === 429)
     return false;

  // 4xx errors (except 429) mean the client configuration is wrong
  return statusCode >= 400 && statusCode < 500;
}

async function processJob(job: ClaimedJob) {
  const attemptNo = job.attemptsCount + 1;

  //  Pre-flight SSRF Validation
  try {
    await validateDestinationUrl(job.targetUrl);
  } catch (err: any) {
    const errorMessage = err.message || "SSRF or DNS validation failed";
    console.error(`[Worker] Job ${job.deliveryId} SSRF blocked: ${errorMessage}`);

    // If SSRF fails, fail immediately without retrying (security violation)
    await prisma.$transaction([
      prisma.delivery.update({
        where: { id: job.deliveryId },
        data: {
          status: "FAILED" as DeliveryStatus,
          attemptsCount: attemptNo,
          updatedAt: new Date(),
        },
      }),
      prisma.attempt.create({
        data: {
          deliveryId: job.deliveryId,
          attemptNo,
          error: errorMessage,
        },
      }),
    ]);
    return;
  }

  // outbound signed HTTP Dispatch
  const result = await dispatchWebhook({
    url: job.targetUrl,
    payload: job.payload,
    secret: job.secret,
    eventId: job.eventId,
    deliveryId: job.deliveryId,
  });

  const isSuccess = result.statusCode !== null && result.statusCode >= 200 && result.statusCode < 300;

  if (isSuccess) {
    // SUCCESS Path
    console.log(`[Worker] Job ${job.deliveryId} delivered successfully (${result.statusCode}) in ${result.latencyMs}ms`);
// Update delivery status and log attempt
    await prisma.$transaction([
      prisma.delivery.update({
        where: { id: job.deliveryId },
        data: {
          status: "SUCCESS" as DeliveryStatus,
          attemptsCount: attemptNo,
          updatedAt: new Date(),
        },
      }),
      prisma.attempt.create({
        data: {
          deliveryId: job.deliveryId,
          attemptNo,
          statusCode: result.statusCode,
          headers: result.headers,
          responseBody: result.responseBody,
          latencyMs: result.latencyMs,
          error: result.error,
        },
      }),
    ]);
  } else {
    const fatal = isFatalError(result.statusCode);
    //FAILURE & Retry Evaluation Path
    const isExhausted = attemptNo >= job.maxAttempts;
const nextStatus: DeliveryStatus = (fatal || isExhausted) ? "FAILED" : "RETRYING";
  const nextAttemptAt = (fatal || isExhausted) ? new Date() : calculateNextAttemptAt(attemptNo);

  if (fatal) {
    console.warn(`[Worker] Job ${job.deliveryId} hit fatal client error (${result.statusCode}). Moving to FAILED (DLQ) without retry.`);
  }

    console.warn(
      `[Worker] Job ${job.deliveryId} attempt ${attemptNo}/${job.maxAttempts} failed: ${result.error}. Next state: ${nextStatus}`
    );

    await prisma.$transaction([
      prisma.delivery.update({
        where: { id: job.deliveryId },
        data: {
          status: nextStatus,
          attemptsCount: attemptNo,
          nextAttemptAt,
          updatedAt: new Date(),
        },
      }),
      prisma.attempt.create({
        data: {
          deliveryId: job.deliveryId,
          attemptNo,
          statusCode: result.statusCode,
          headers: result.headers,
          responseBody: result.responseBody,
          latencyMs: result.latencyMs,
          error: fatal ? `Fatal Client Error ${result.statusCode} (No retry)` : result.error,
        },
      }),
    ]);
  }
}

async function runWorkerLoop() {
  console.log("..RelayDock Worker engine starting...");

  while (true) {
    try {
      const jobs = await claimDueDeliveries(BATCH_SIZE);

      if (jobs.length > 0) {
        console.log(`[Worker] Claimed ${jobs.length} delivery job(s)`);

        // Process batch concurrently across jobs in parallel
        await Promise.allSettled(jobs.map((job) => processJob(job)));
      }
    } catch (error) {
      console.error("[Worker] Error in polling loop:", error);
    }

    // Sleep before next poll cycle
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
}

// start worker loop
runWorkerLoop().catch((err) => {
  console.error("Fatal worker error:", err);
  process.exit(1);
});