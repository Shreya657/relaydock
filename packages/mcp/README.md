# relaydock-mcp

Official Model Context Protocol (MCP) server for **RelayDock**. This server allows AI coding assistants like **Cursor** and **Claude Code** to connect directly to your RelayDock project, enabling powerful capabilities for managing webhooks. Use it to inspect webhook endpoints, publish test events, diagnose failed HTTP deliveries, replay dead-letter jobs, and re-emit inbound tunnel webhooks to localhost.

## Features

This MCP server provides a programmatic interface for AI assistants to interact with your RelayDock project, including:

*   **Endpoint Management**: List existing webhook destinations and create new ones.
*   **Event Publishing**: Send synthetic test events or publish real application events.
*   **Delivery Inspection**: Monitor outbound event deliveries, inspect full payloads, and review HTTP attempt histories.
*   **Delivery Replay**: Re-queue failed or completed deliveries for re-processing.

## Prerequisites

Before you begin, ensure you have:

*   **Node.js**: Version 18 or higher installed on your system.
*   **RelayDock Project API Key**: An `rd_live_...` API key generated from your RelayDock dashboard. This key grants access to your project's resources.

## Installation & Usage

This server is designed to be run as an executable via `npx` or as a globally installed package.

### With `npx` (Recommended for AI assistants)

AI coding assistants typically invoke `npx` to run the `relaydock-mcp` server on demand. This is the recommended method and does not require a global installation.

```bash
npx -y relaydock-mcp
```

### Global Installation

For command-line use outside of AI assistants, you can install it globally:

```bash
npm install -g relaydock-mcp
relaydock-mcp
```

## Configuration

The server requires specific environment variables to connect to your RelayDock project.

| Variable             | Required | Default                    | Description                                                                                                                                                                                                        |
| :------------------- | :------- | :------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `RELAYDOCK_API_KEY`  | Yes      | —                          | Your project-scoped RelayDock API key (e.g., `rd_live_your_project_api_key`). Obtain this from your RelayDock dashboard.                                                                                            |
| `RELAYDOCK_API_URL`  | No       | `http://localhost:3001`    | The base URL of your RelayDock API server. For production, use `https://api.relaydock.dev`. For local development, this might be `http://localhost:3001` if running a local RelayDock instance. |

## Setup with AI Coding Assistants

### Setup in Cursor

To enable `relaydock-mcp` in Cursor, add the following configuration to your project's `.cursor/mcp.json` file (or your global `~/.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "relaydock": {
      "command": "npx",
      "args": ["-y", "relaydock-mcp"],
      "env": {
        "RELAYDOCK_API_KEY": "rd_live_your_project_api_key",
        "RELAYDOCK_API_URL": "https://api.relaydock.dev"
      }
    }
  }
}
```

Replace `rd_live_your_project_api_key` with your actual RelayDock API key. Adjust `RELAYDOCK_API_URL` if you are targeting a non-production RelayDock instance.

### Setup in Claude Code

To add `relaydock-mcp` to Claude Code, use the `claude mcp add` command in your terminal:

```bash
claude mcp add relaydock \
  -e RELAYDOCK_API_KEY=rd_live_your_project_api_key \
  -e RELAYDOCK_API_URL=https://api.relaydock.dev \
  -- npx -y relaydock-mcp
```

Replace `rd_live_your_project_api_key` with your actual RelayDock API key. Adjust `RELAYDOCK_API_URL` if needed.

## Available Tools

The `relaydock-mcp` server exposes a set of tools that AI assistants can invoke to interact with your RelayDock project.

### Outbound Webhooks

These tools manage the sending of events from your RelayDock project to external webhook destinations.

#### `list_endpoints`

Lists all registered outbound webhook destination endpoints in the current RelayDock project. Returns each endpoint's `id` (`endpointId`), name, target `url`, `eventsFilter`, `isDisabled` status, and delivery count. Call this first whenever you need an `endpointId`.

#### `create_endpoint`

Register a new outbound webhook destination URL (HTTPS or localhost HTTP for dev) and subscribe it to event patterns (e.g. `['*']` for all events or `['order.created', 'payment.*']`). Returns the newly created endpoint including its signing secret.

**Input Schema:**

```typescript
{
  name: string; // Human-readable label for the endpoint (e.g. 'Local Billing Handler')
  url: string; // Target HTTP/HTTPS URL that will receive POST webhook deliveries
  eventsFilter?: string[]; // Event patterns to subscribe to, e.g. ['*'] or ['order.*', 'payment.captured']. Default: ['*']
  description?: string; // Optional notes about what this endpoint handles
}
```

#### `send_test_event`

Dispatch a synthetic test webhook event to verify endpoint connectivity and HMAC signature verification. If `endpointId` is provided (from `list_endpoints`), delivers directly to that active endpoint bypassing `eventsFilter`; otherwise, fans out to all matching active endpoints.

**Input Schema:**

```typescript
{
  eventType?: string; // Test event type name (defaults to 'webhook.test')
  payload?: Record<string, unknown>; // JSON object body to deliver in the test webhook. Default: { test: true, source: "relaydock-mcp" }
  endpointId?: string; // Optional target Endpoint ID (obtain via `list_endpoints`). Omit to match by `eventType`.
}
```

#### `send_event`

Publish an application outbound event (`POST /v1/events`) so RelayDock fans it out to all active endpoints subscribed to `eventType`. Supports optional `idempotencyKey` deduplication.

**Input Schema:**

```typescript
{
  eventType: string; // Dot-namespaced event name, e.g. 'order.created' or 'payment.captured'
  payload: Record<string, unknown>; // JSON payload object to send to subscribed endpoints
  idempotencyKey?: string; // Optional unique key to safely deduplicate retried event publications
}
```

#### `list_events`

List recent outbound webhook events along with their nested `deliveries` (each containing `deliveryId`, target endpoint, `status` such as `DELIVERED`/`PENDING`/`RETRYING`/`FAILED`, attempt count, and latest HTTP status code). Call this first to find `eventId` or failed `deliveryId` values.

**Input Schema:**

```typescript
{
  status?: "ALL" | "DELIVERED" | "PENDING" | "RETRYING" | "FAILED"; // Filter events by delivery status (use 'FAILED' to find dead-lettered deliveries)
  eventType?: string; // Optional case-insensitive substring filter on `eventType`
  limit?: number; // Max number of recent events to return (1–50, default 20)
}
```

#### `get_event_details`

Inspect the complete JSON payload and full chronological HTTP attempt history (status codes, response bodies, latency in ms, and network/timeout errors) for a single outbound event. Obtain `eventId` from `list_events`, `send_event`, or `send_test_event`.

**Input Schema:**

```typescript
{
  eventId: string; // The outbound Event ID to inspect
}
```

#### `replay_delivery`

Re-queue a specific outbound webhook delivery (e.g. a `FAILED` DLQ delivery after fixing handler code) for immediate execution by the worker. Obtain `deliveryId` from the `deliveries[].id` array returned by `list_events` or `get_event_details`.

**Input Schema:**

```typescript
{
  deliveryId: string; // The Delivery ID (`deliveries[].id`) to re-queue
}
```

## Example Prompts

Here are some examples of how you might prompt an AI assistant using the `relaydock-mcp` server:

*   "List my RelayDock endpoints, send a test event to the active one, and verify it returned HTTP 200."
*   "Check my RelayDock events for any failed deliveries, inspect the error response, and replay the delivery."
*   "List my inbound tunnel sources and replay the latest captured webhook to my local server."


## License

This project is licensed under the MIT License.