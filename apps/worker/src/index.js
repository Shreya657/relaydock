import "dotenv/config";
import { prisma } from "@relaydock/db";
import { claimDueDeliveries } from "./queue/poller.js";
import { validateDestinationUrl } from "./security/ssrfGuard.js";
import { dispatchWebhook } from "./http/dispatcher.js";
import { calculateNextAttemptAt } from "./retry/backoff.js";
const BATCH_SIZE = 10;
const POLL_INTERVAL_MS = 1000; // 1 sec
const FAILURE_THRESHOLD = 50; // Consecutive terminal delivery failures before auto-disabling
function isFatalError(statusCode) {
    if (statusCode === null)
        return false; // Network timeouts / drops are retryable
    if (statusCode === 429)
        return false; // 429 (Rate Limit) is retryable
    return statusCode >= 400 && statusCode < 500; // Other 4xx errors are non-retryable client config issues
}
async function recordEndpointTerminalFailure(endpointId, lastReason) {
    const endpoint = await prisma.endpoint.update({
        where: { id: endpointId },
        data: {
            consecutiveFailures: { increment: 1 },
            lastFailedAt: new Date(),
        },
        select: {
            id: true,
            name: true,
            url: true,
            isDisabled: true,
            consecutiveFailures: true,
            project: {
                select: {
                    id: true,
                    name: true,
                    user: { select: { email: true, name: true } },
                },
            },
        },
    });
    if (!endpoint.isDisabled && endpoint.consecutiveFailures >= FAILURE_THRESHOLD) {
        const reason = `Auto-disabled after ${endpoint.consecutiveFailures} consecutive failed deliveries (last error: ${lastReason.slice(0, 140)})`;
        // Atomic guard ensures only one worker trips the circuit and notifies the owner
        const tripped = await prisma.endpoint.updateMany({
            where: {
                id: endpoint.id,
                isDisabled: false,
            },
            data: {
                isDisabled: true,
                autoDisabledAt: new Date(),
                disabledReason: reason,
            },
        });
        if (tripped.count === 1) {
            // Mark any remaining queued deliveries for this dead endpoint as FAILED so workers don't churn on them
            await prisma.delivery.updateMany({
                where: {
                    endpointId: endpoint.id,
                    status: { in: ["PENDING", "RETRYING"] },
                },
                data: {
                    status: "FAILED",
                    updatedAt: new Date(),
                },
            });
            console.warn(`[CircuitBreaker] Endpoint "${endpoint.name}" (${endpoint.id}) auto-disabled after ${endpoint.consecutiveFailures} failures. Owner: ${endpoint.project.user.email}`);
            // TODO: Trigger Resend email / webhook alert here if configured
        }
    }
}
async function processJob(job) {
    const attemptNo = job.attemptsCount + 1;
    // 1. Pre-flight SSRF Validation
    try {
        await validateDestinationUrl(job.targetUrl);
    }
    catch (err) {
        const errorMessage = err.message || "SSRF or DNS validation failed";
        console.error(`[Worker] Job ${job.deliveryId} SSRF blocked: ${errorMessage}`);
        await prisma.$transaction([
            prisma.delivery.update({
                where: { id: job.deliveryId },
                data: {
                    status: "FAILED",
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
        await recordEndpointTerminalFailure(job.endpointId, errorMessage);
        return;
    }
    // 2. Outbound Signed HTTP Dispatch
    const result = await dispatchWebhook({
        url: job.targetUrl,
        payload: job.payload,
        secret: job.secret,
        previousSecret: job.previousSecret ?? null,
        previousSecretExpiresAt: job.previousSecretExpiresAt ?? null,
        eventId: job.eventId,
        deliveryId: job.deliveryId,
    });
    const isSuccess = result.statusCode !== null && result.statusCode >= 200 && result.statusCode < 300;
    if (isSuccess) {
        console.log(`[Worker] Job ${job.deliveryId} delivered successfully (${result.statusCode}) in ${result.latencyMs}ms`);
        await prisma.$transaction([
            prisma.delivery.update({
                where: { id: job.deliveryId },
                data: {
                    status: "SUCCESS",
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
            // Reset circuit breaker streak on any healthy delivery
            prisma.endpoint.update({
                where: { id: job.endpointId },
                data: {
                    consecutiveFailures: 0,
                    disabledReason: null,
                },
            }),
        ]);
    }
    else {
        const fatal = isFatalError(result.statusCode);
        const isExhausted = attemptNo >= job.maxAttempts;
        const nextStatus = fatal || isExhausted ? "FAILED" : "RETRYING";
        const nextAttemptAt = fatal || isExhausted ? new Date() : calculateNextAttemptAt(attemptNo);
        if (fatal) {
            console.warn(`[Worker] Job ${job.deliveryId} hit fatal client error (${result.statusCode}). Moving to FAILED (DLQ) without retry.`);
        }
        console.warn(`[Worker] Job ${job.deliveryId} attempt ${attemptNo}/${job.maxAttempts} failed: ${result.error}. Next state: ${nextStatus}`);
        const failureError = fatal
            ? `Fatal Client Error ${result.statusCode} (No retry)`
            : result.error || `HTTP ${result.statusCode}`;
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
                    error: failureError,
                },
            }),
        ]);
        // Only increment endpoint circuit breaker when a delivery reaches terminal FAILED
        if (nextStatus === "FAILED") {
            await recordEndpointTerminalFailure(job.endpointId, failureError);
        }
    }
}
async function runWorkerLoop() {
    console.log("..RelayDock Worker engine starting...");
    while (true) {
        try {
            const jobs = await claimDueDeliveries(BATCH_SIZE);
            if (jobs.length > 0) {
                console.log(`[Worker] Claimed ${jobs.length} delivery job(s)`);
                await Promise.allSettled(jobs.map((job) => processJob(job)));
            }
        }
        catch (error) {
            console.error("[Worker] Error in polling loop:", error);
        }
        await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
    }
}
runWorkerLoop().catch((err) => {
    console.error("Fatal worker error:", err);
    process.exit(1);
});
//# sourceMappingURL=index.js.map