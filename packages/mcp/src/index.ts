#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const API_KEY = process.env.RELAYDOCK_API_KEY;
const API_URL = (
  process.env.RELAYDOCK_API_URL ||
  process.env.RELAYDOCK_BASE_URL ||
  "https://relaydockapi-production.up.railway.app"
).replace(/\/$/, "");

if (!API_KEY) {
  console.error("Error: RELAYDOCK_API_KEY environment variable is required.");
  process.exit(1);
}

async function relaydockFetch(path: string, init?: RequestInit) {
  const method = (init?.method ?? "GET").toUpperCase();
  const needsJsonBody = method !== "GET" && method !== "HEAD";
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    body: init?.body ?? (needsJsonBody ? "{}" : undefined),
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${API_KEY}`,
      ...(init?.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      `RelayDock API error (${res.status}): ${data.message || data.error || res.statusText}`
    );
  }
  return data;
}

function textResult(data: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  };
}

const server = new McpServer({
  name: "relaydock",
  version: "0.1.0",
});

//  List outbound endpoints
server.registerTool(
  "list_endpoints",
  {
    description:
    "List all registered outbound webhook destination endpoints in the current RelayDock project, returning each endpoint's `id` (`endpointId`), name, target `url`, `eventsFilter`, `isDisabled` status, and delivery count. Call this first whenever you need an `endpointId`.",
  },
  async () => {
    const res = await relaydockFetch("/v1/endpoints");
    return textResult(res.data);
  }
);

// Create outbound endpoint
server.registerTool(
  "create_endpoint",
  {
    description:
    "Register a new outbound webhook destination URL (HTTPS or localhost HTTP for dev) and subscribe it to event patterns (e.g. ['*'] for all events or ['order.created', 'payment.*']). Returns the newly created endpoint including its signing secret.",
 inputSchema: z.object({
      name: z.string().min(1).describe("Human-readable label for the endpoint (e.g. 'Local Billing Handler')"),
      url: z.string().url().describe("Target HTTP/HTTPS URL that will receive POST webhook deliveries"),
      eventsFilter: z
        .array(z.string())
        .min(1)
        .default(["*"])
        .describe("Event patterns to subscribe to, e.g. ['*'] or ['order.*', 'payment.captured']"),
      description: z.string().optional().describe("Optional notes about what this endpoint handles"),
    }),
  },
  async ({ name, url, eventsFilter, description }) => {
    const res = await relaydockFetch("/v1/endpoints", {
      method: "POST",
      body: JSON.stringify({ name, url, eventsFilter, description }),
    });
    return textResult(res.data);
  }
);

//  Send a demo test webhook event
server.registerTool(
  "send_test_event",
  {
 description:
      "Dispatch a synthetic test webhook event to verify endpoint connectivity and HMAC signature verification. If `endpointId` is provided (from `list_endpoints`), delivers directly to that active endpoint bypassing `eventsFilter`; otherwise fans out to all matching active endpoints.",
    inputSchema: z.object({
      eventType: z
        .string()
        .min(1)
        .default("webhook.test")
        .describe("Test event type name (defaults to 'webhook.test')"),
      payload: z
        .record(z.string(), z.unknown())
        .default({ test: true, source: "relaydock-mcp" })
        .describe("JSON object body to deliver in the test webhook"),
      endpointId: z
        .string()
        .optional()
        .describe("Optional target Endpoint ID (obtain via `list_endpoints`). Omit to match by `eventType`."),
    }),
  },
  async ({ eventType, payload, endpointId }) => {
    const res = await relaydockFetch("/v1/mcp/test-event", {
      method: "POST",
      body: JSON.stringify({ eventType, payload, endpointId }),
    });
    return textResult(res);
  }
);

// Publish an outbound event
server.registerTool(
  "send_event",
  {
   description:
      "Publish an application outbound event (`POST /v1/events`) so RelayDock fans it out to all active endpoints subscribed to `eventType`. Supports optional `idempotencyKey` deduplication.",
    inputSchema: z.object({
      eventType: z
        .string()
        .min(1)
        .describe("Dot-namespaced event name, e.g. 'order.created' or 'payment.captured'"),
      payload: z
        .record(z.string(), z.unknown())
        .describe("JSON payload object to send to subscribed endpoints"),
      idempotencyKey: z
        .string()
        .optional()
        .describe("Optional unique key to safely deduplicate retried event publications"),
    }),
  },
  async ({ eventType, payload, idempotencyKey }) => {
    const res = await relaydockFetch("/v1/events", {
      method: "POST",
      headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {},
      body: JSON.stringify({ eventType, payload }),
    });
    return textResult(res);
  }
);

//  List recent outbound events & delivery statuses
server.registerTool(
  "list_events",
  {
    description:
      "List recent outbound webhook events along with their nested `deliveries` (each containing `deliveryId`, target endpoint, `status` such as SUCCESS/PENDING/RETRYING/FAILED, attempt count, and latest HTTP status code). Call this first to find `eventId` or failed `deliveryId` values.",
    inputSchema: z.object({
     status: z
  .enum(["ALL", "SUCCESS", "PENDING", "PROCESSING", "RETRYING", "FAILED"])
  .optional()
  .describe("Filter events by delivery status (use 'FAILED' for dead-lettered deliveries, 'SUCCESS' for completed ones)"),
      eventType: z
        .string()
        .optional()
        .describe("Optional case-insensitive substring filter on `eventType`"),
      limit: z
        .number()
        .int()
        .min(1)
        .max(50)
        .optional()
        .default(20)
        .describe("Max number of recent events to return (1–50, default 20)"),
    }),
  },
  async ({ status, eventType, limit }) => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (eventType) params.set("eventType", eventType);
    if (limit) params.set("limit", String(limit));
    const query = params.toString() ? `?${params.toString()}` : "";
    const res = await relaydockFetch(`/v1/events${query}`);
    return textResult(res.data);
  }
);

//  Inspect full event payload + HTTP attempt logs
server.registerTool(
  "get_event_details",
  {
    description:
      "Inspect the complete JSON payload and full chronological HTTP attempt history (status codes, response bodies, latency in ms, and network/timeout errors) for a single outbound event. Obtain `eventId` from `list_events`, `send_event`, or `send_test_event`.",
    inputSchema: z.object({
      eventId: z.string().min(1).describe("The outbound Event ID to inspect"),
    }),
  },
  async ({ eventId }) => {
    const res = await relaydockFetch(`/v1/events/${encodeURIComponent(eventId)}`);
    return textResult(res.data);
  }
);

//  Replay a failed or completed outbound delivery
server.registerTool(
  "replay_delivery",
  {
  description:
      "Re-queue a specific outbound webhook delivery (e.g. a FAILED DLQ delivery after fixing handler code) for immediate execution by the worker. Obtain `deliveryId` from the `deliveries[].id` array returned by `list_events` or `get_event_details`.",
    inputSchema: z.object({
      deliveryId: z.string().min(1).describe("The Delivery ID (`deliveries[].id`) to re-queue"),
    }),
  },
  async ({ deliveryId }) => {
    const res = await relaydockFetch(
      `/v1/mcp/deliveries/${encodeURIComponent(deliveryId)}/replay`,
      { method: "POST" }
    );
    return textResult(res);
  }
);

//  List inbound tunnel sources
server.registerTool(
  "list_inbound_sources",
  {
 description:
      "List permanent inbound webhook tunnel sources in this project (used to capture external webhooks from Stripe, Razorpay, GitHub, etc. via `/in/:token` and tunnel them to localhost). Call this first to obtain `sourceId` and tunnel `token`.",
  },
  async () => {
    const res = await relaydockFetch("/v1/mcp/inbound-sources");
    return textResult(res.data);
  }
);

// List captured inbound events for a source
server.registerTool(
  "list_inbound_events",
  {
   description:
      "List raw external webhook requests captured by an inbound tunnel source, including HTTP method, headers, `rawBody`, and local CLI forwarding attempts. Obtain `sourceId` from `list_inbound_sources`.",
    inputSchema: z.object({
      sourceId: z.string().min(1).describe("The InboundSource ID (from `list_inbound_sources`)"),
    }),
  },
  async ({ sourceId }) => {
    const res = await relaydockFetch(
      `/v1/mcp/inbound-sources/${encodeURIComponent(sourceId)}/events`
    );
    return textResult(res.data);
  }
);

// Replay a captured inbound event to connected CLI
server.registerTool(
  "replay_inbound_event",
  {
   description:
      "Re-emit a previously captured inbound webhook event over SSE straight to an active `relaydock listen` CLI process on localhost. Requires `relaydock listen` to be running; obtain `eventId` from `list_inbound_events`.",
    inputSchema: z.object({
      eventId: z.string().min(1).describe("The captured InboundEvent ID (from `list_inbound_events`)"),
    }),
  },
  async ({ eventId }) => {
    const res = await relaydockFetch(
      `/v1/mcp/inbound/events/${encodeURIComponent(eventId)}/replay`,
      { method: "POST" }
    );
    return textResult(res);
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("RelayDock MCP server running on stdio");
}

main().catch((err) => {
  console.error("Fatal MCP error:", err);
  process.exit(1);
});