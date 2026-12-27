import {
  StateGraph,
  START,
  END,
  interrupt,
  Command,
} from "@langchain/langgraph";
import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import { prisma } from "@relaydock/db"; 
import { CopilotState, type IncidentDelivery } from "./state.js";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "openai/gpt-oss-20b";

export const checkpointer = PostgresSaver.fromConnString(
  process.env.DATABASE_URL!,
  { schema: "langgraph" }
);

// Node 1- Real Prisma query for delivery + latest attempt + endpoint + DLQ count 
async function fetchIncident(state: typeof CopilotState.State) {
  const row = await prisma.delivery.findUnique({
    where: { id: state.deliveryId },
    include: {
      event: { select: { eventType: true } },
      endpoint: true,
      attempts: {
        orderBy: { attemptNo: "desc" },
        take: 1,
      },
    },
  });

  if (!row) {
    return {
      delivery: null,
      diagnostics: [`Delivery "${state.deliveryId}" not found.`],
    };
  }

  const latest = row.attempts[0];
  const dlqCount = await prisma.delivery.count({
    where: {
      endpointId: row.endpointId,
      status: "FAILED",
    },
  });

  const delivery: IncidentDelivery = {
    id: row.id,
    endpointId: row.endpointId,
    endpointUrl: row.endpoint.url,
    eventType: row.event.eventType,
    status: row.status,
    statusCode: latest?.statusCode ?? null,
    error: latest?.error ?? null,
    latencyMs: latest?.latencyMs ?? null,
    isDisabled: row.endpoint.isDisabled,
    disabledReason: row.endpoint.disabledReason,
    consecutiveFailures: row.endpoint.consecutiveFailures,
    previousSecretExpiresAt: row.endpoint.previousSecretExpiresAt?.toISOString() ?? null,
    dlqCount,
  };

  return {
    delivery,
    diagnostics: [
      `Delivery ${delivery.id} (event: ${delivery.eventType}) has status=${delivery.status}, HTTP ${delivery.statusCode ?? "N/A"}, error="${delivery.error ?? "none"}", latency=${delivery.latencyMs ?? "N/A"}ms.`,
      `Endpoint ${delivery.endpointId} (${delivery.endpointUrl}): isDisabled=${delivery.isDisabled}, consecutiveFailures=${delivery.consecutiveFailures}, failedDeliveriesInDLQ=${delivery.dlqCount}.`,
    ],
  };
}

//  Deterministic Router 
function routeByFailure(state: typeof CopilotState.State) {
  const d = state.delivery;
  if (!d) 
   return "synthesize";
  if (d.isDisabled || d.consecutiveFailures >= 5) 
   return "inspectCircuit";
  if (d.statusCode === 401 || d.statusCode === 403)
    return "inspectSignature";
  return "inspectNetwork";
}

async function inspectCircuit(state: typeof CopilotState.State) {
  const d = state.delivery!;
  return {
    diagnostics: [
      `Endpoint is disabled/degraded (${d.disabledReason ?? `${d.consecutiveFailures} consecutive failures`}). Verify receiver health before replaying ${d.dlqCount} failed deliveries.`,
    ],
  };
}

async function inspectSignature(state: typeof CopilotState.State) {
  const d = state.delivery!;
  const rotationNote = d.previousSecretExpiresAt
    ? `Previous secret rotation grace window expires/expired at ${d.previousSecretExpiresAt}.`
    : "No active secret rotation grace window.";
  return {
    diagnostics: [
      `HTTP ${d.statusCode} suggests HMAC-SHA256 signature verification failure. ${rotationNote}`,
    ],
  };
}

async function inspectNetwork(state: typeof CopilotState.State) {
  const d = state.delivery!;
  return {
    diagnostics: [
      `Network/upstream error (status=${d.statusCode ?? "timeout"}, latency=${d.latencyMs ?? "N/A"}ms). Check destination uptime, timeout limit, or SSRF guard blocks.`,
    ],
  };
}

//  Single Groq LLM Synthesis 
// In apps/api/src/copilot/graph.ts — replace synthesize()
async function synthesize(state: typeof CopilotState.State) {
  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `You are RelayDock's webhook incident copilot.
Return ONLY valid JSON with these exact keys (plain text, NO markdown, NO backticks, NO bold asterisks):
{
  "rootCause": "One crisp sentence stating the exact cause.",
  "nextSteps": ["Short actionable step 1", "Short actionable step 2"]
}`,
        },
        {
          role: "user",
          content: state.diagnostics.map((d) => `- ${d}`).join("\n"),
        },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`Groq API error ${res.status}: ${await res.text()}`);
  }

  const data = (await res.json()) as {
    choices: Array<{ message: { content: string } }>;
  };

  let summary = data?.choices?.[0]?.message?.content ?? "Unable to synthesize diagnosis.";
  try {
    const parsed = JSON.parse(summary) as {
      rootCause: string;
      nextSteps: string[];
    };
    summary = JSON.stringify(parsed);
  } catch {
    // Fallback if model somehow didn't return valid JSON
  }

  const d = state.delivery;

  // Deterministic action logic: never propose blind replay for permanent client errors (400/404/410)
  const isNonRetryableClientError =
    d?.statusCode === 400 || d?.statusCode === 404 || d?.statusCode === 410;

  const proposedAction =
    !d || d.status !== "FAILED" || isNonRetryableClientError
      ? "no_action"
      : d.dlqCount > 1
        ? "bulk_replay_dlq"
        : "replay_delivery";

  return { summary, proposedAction };
}

function routeAfterSynthesis(state: typeof CopilotState.State) {
  return state.proposedAction === "no_action" ? END : "approvalGate";
}

// --- Human-in-the-Loop Gate ---
async function approvalGate(state: typeof CopilotState.State) {
  const decision = interrupt({
    deliveryId: state.deliveryId,
    endpointId: state.delivery?.endpointId,
    proposedAction: state.proposedAction,
    dlqCount: state.delivery?.dlqCount ?? 0,
    summary: state.summary,
  });

  return { approved: String(decision).toLowerCase() === "yes" };
}

function routeAfterApproval(state: typeof CopilotState.State) {
  return state.approved ? "executeAction" : "cancelAction";
}

//  Replay Action (queues back to PENDING for apps/worker!) 
async function executeAction(state: typeof CopilotState.State) {
  const d = state.delivery!;

  if (state.proposedAction === "bulk_replay_dlq") {
    const result = await prisma.delivery.updateMany({
      where: { endpointId: d.endpointId, status: "FAILED" },
      data: { status: "PENDING", nextAttemptAt: new Date(), attemptsCount: 0 },
    });
    return {
      executionResult: `Re-queued ${result.count} failed deliveries for endpoint ${d.endpointId}.`,
    };
  }

  await prisma.delivery.update({
    where: { id: d.id },
    data: { status: "PENDING", nextAttemptAt: new Date(), attemptsCount: 0 },
  });

  return {
    executionResult: `Re-queued delivery ${d.id} for immediate retry.`,
  };
}

async function cancelAction(state: typeof CopilotState.State) {
  return {
    executionResult: `Cancelled ${state.proposedAction} for ${state.deliveryId}. No delivery was re-queued.`,
  };
}

export const copilotGraph = new StateGraph(CopilotState)
  .addNode("fetchIncident", fetchIncident)
  .addNode("inspectCircuit", inspectCircuit)
  .addNode("inspectSignature", inspectSignature)
  .addNode("inspectNetwork", inspectNetwork)
  .addNode("synthesize", synthesize)
  .addNode("approvalGate", approvalGate)
  .addNode("executeAction", executeAction)
  .addNode("cancelAction", cancelAction)
  .addEdge(START, "fetchIncident")
  .addConditionalEdges("fetchIncident", routeByFailure, [
    "inspectCircuit",
    "inspectSignature",
    "inspectNetwork",
    "synthesize",
  ])
  .addEdge("inspectCircuit", "synthesize")
  .addEdge("inspectSignature", "synthesize")
  .addEdge("inspectNetwork", "synthesize")
  .addConditionalEdges("synthesize", routeAfterSynthesis, [
    "approvalGate",
    END,
  ])
  .addConditionalEdges("approvalGate", routeAfterApproval, [
    "executeAction",
    "cancelAction",
  ])
  .addEdge("executeAction", END)
  .addEdge("cancelAction", END)
  .compile({ checkpointer });

export { Command };