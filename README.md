# RelayDock

**Webhook Reliability, Local Tunneling & AI IDE Integration Engine**

RelayDock is a comprehensive, full-lifecycle webhook infrastructure platform designed for modern backends. It provides robust solutions for reliable outbound event delivery, real-time local inbound webhook tunneling, and AI-assisted debugging capabilities directly within your development environment.

![RelayDock System Architecture](public/diagram.png)

## Features

RelayDock addresses the complexities of event-driven communication, ensuring your webhooks are delivered reliably, debugged effortlessly, and integrated intelligently.

### Outbound Webhook Engine
*   **Guaranteed Delivery with Exponential Backoff & DLQ**: Events are published once, and RelayDock intelligently handles retries with exponential backoff and jitter for transient failures. Undeliverable events are routed to a Dead Letter Queue (DLQ) for later inspection and manual replay. The system also supports automatic re-queuing of failed deliveries in bulk or individually.
*   **HMAC-SHA256 Signatures with Key Rotation**: Every outgoing payload is cryptographically signed with unique, per-endpoint secrets and includes a timestamp. This allows your receiving endpoints to verify the authenticity and integrity of events, preventing tampering and unauthorized access. Supports graceful secret rotation periods to avoid downtime.
*   **Per-Endpoint Circuit Breakers**: Automatically detect and isolate failing webhook destinations. Endpoints are transitioned from `CLOSED` to `OPEN` (blocking deliveries) and `HALF_OPEN` (allowing limited probes) states based on a configurable `FAILURE_THRESHOLD` (e.g., 50 consecutive failures), preventing downed endpoints from consuming worker resources and impacting overall system performance.
*   **SSRF & DNS Rebinding Guard**: A zero-trust security layer that actively blocks requests to localhost, private IP ranges (RFC1918), link-local, and cloud metadata endpoints before outbound connections are established, mitigating Server-Side Request Forgery (SSRF) and DNS rebinding attacks.

### Inbound Webhook Tunnel
*   **Permanent Inbound URLs**: Generate stable, public-facing `/in/:token` URLs. Configure these with third-party providers like Stripe, Razorpay, or GitHub to capture incoming payloads.
*   **Real-time Localhost Streaming via SSE**: Use the `relaydock` CLI to securely tunnel incoming webhooks from your permanent RelayDock URLs directly to your `localhost` development environment in real-time via Server-Sent Events (SSE). This provides zero-polling, instant feedback.
*   **Persisted Payload & Header Logs**: Every incoming webhook payload and its headers are securely stored in PostgreSQL, providing an immutable log for debugging, auditing, and replay.

### AI IDE Integration
*   **Model Context Protocol (MCP) Server**: An official `relaydock-mcp` server allows AI coding assistants (e.g., Cursor, Claude Code) to connect directly to your RelayDock project.
*   **Natural Language Interaction**: Inspect webhook endpoints, publish test events, diagnose failed deliveries, query payload logs, and trigger event replays using natural language prompts within your AI IDE.

## Monorepo Structure

This project is organized as a pnpm monorepo, comprising several distinct applications and packages that collectively form the RelayDock platform.

```
.
├── apps/
│   ├── api/          # Fastify API backend for core logic (auth, CRUD, event ingestion)
│   ├── web/          # Next.js frontend application (dashboard, docs, marketing site)
│   └── worker/       # Node.js worker for asynchronous webhook delivery, retries, and circuit breaking
├── packages/
│   ├── auth/         # BetterAuth integration for user authentication
│   ├── cli/          # Official RelayDock CLI for local inbound webhook tunneling
│   ├── db/           # Prisma ORM setup, database schema, and client
│   ├── mcp/          # Model Context Protocol (MCP) server for AI IDE integration
│   └── node/         # Official Node.js SDK for publishing events and verifying webhooks
└── docker-compose.yml # Docker Compose configuration for local development setup
```

### Components Overview:

*   **`apps/api` (Fastify API)**: The central API gateway built with Fastify. It handles user authentication (via `@relaydock/auth`), manages projects, API keys, and endpoints. It's responsible for ingesting outbound events and handling inbound webhook capture via the `/in/:token` endpoint. Rate limiting is applied to public-facing and sensitive endpoints to prevent abuse.
*   **`apps/web` (Next.js Frontend)**: The user-facing dashboard and documentation site built with Next.js. It provides a rich UI to configure projects, manage API keys and endpoints, view event logs, trigger manual and bulk replays, and offers a real-time view of inbound tunnels. Next.js rewrites are used to proxy API calls to the `apps/api` service.
*   **`apps/worker` (Node.js Worker)**: The asynchronous workhorse of RelayDock. This Node.js service continuously polls the database for `PENDING` or `RETRYING` webhook deliveries. It performs critical functions including SSRF validation, dispatches webhooks with HMAC-SHA256 signatures, manages exponential backoff retries, and implements per-endpoint circuit breakers to ensure delivery reliability and security.
*   **`packages/auth` (BetterAuth Integration)**: Encapsulates the `better-auth` integration with Prisma, handling all aspects of user authentication, including email/password and OAuth providers (GitHub, Google).
*   **`packages/cli` (RelayDock CLI)**: A command-line interface tool (`relaydock`) that enables developers to stream inbound webhooks from RelayDock's permanent `/in/:token` URLs directly to their `localhost` development server using Server-Sent Events (SSE). It also facilitates local forwarding and acknowledgment of webhook deliveries.
*   **`packages/db` (Prisma ORM)**: Defines the entire PostgreSQL database schema using Prisma, manages database migrations, and exports a type-safe `PrismaClient` instance used across all Node.js services (API, Worker, Auth).
*   **`packages/mcp` (MCP Server)**: Implements a Model Context Protocol (MCP) server, allowing AI coding assistants like Cursor or Claude Code to interact with the RelayDock API using natural language. It provides tools for listing endpoints, sending test events, inspecting deliveries, and triggering replays.
*   **`packages/node` (Node.js SDK)**: The official Node.js SDK for RelayDock, providing a convenient way for application backends to publish outbound events to the RelayDock API and for receiving applications to verify incoming webhook HMAC-SHA256 signatures.

## Quick Start

### Prerequisites

Ensure you have the following installed on your system:

*   **Node.js**: Version `20` or higher
*   **pnpm**: Version `9` or higher (recommended package manager for monorepos)
*   **PostgreSQL**: Version `15` or higher (or access to a compatible cloud database like Neon)

### 1. Clone & Install Dependencies

Start by cloning the RelayDock repository and installing all project dependencies using pnpm:

```bash
git clone https://github.com/Shreya657/relaydock.git
cd relaydock
pnpm install
```

### 2. Configure Environment Variables

Copy the example environment files for each application and populate them with your specific configurations. You'll need a PostgreSQL connection string, a BetterAuth secret, and optionally, OAuth credentials (for GitHub/Google sign-in).

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
cp apps/worker/.env.example apps/worker/.env
cp packages/auth/.env.example packages/auth/.env # Not explicitly in map, but needed.
```

**Key Environment Variables to Set:**

*   `DATABASE_URL` (in `apps/api/.env`, `apps/worker/.env`, `packages/db/prisma7.config.ts`, `packages/auth/.env`): Your PostgreSQL connection string.
*   `BETTER_AUTH_SECRET` (in `apps/api/.env`, `packages/auth/.env`): A strong, 32-character or longer secret for authentication.
*   `BETTER_AUTH_URL` (in `apps/api/.env`, `packages/auth/.env`): The base URL for the authentication service (e.g., `http://localhost:3001` in development).
*   `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (in `packages/auth/.env`): OAuth credentials for social sign-in.
*   `NEXT_PUBLIC_API_URL` (in `apps/web/.env`): The public URL of your RelayDock API.
*   `FRONTEND_URL` (in `apps/api/.env`, `packages/auth/.env`): The public URL of your frontend application.

### 3. Push Database Schema & Run Services

Generate the Prisma client, apply database migrations, and then start all the core services in development mode:

```bash
# Generate Prisma client and apply migrations to your database
pnpm --filter @relaydock/db db:generate
pnpm --filter @relaydock/db prisma migrate dev --name init # Follow prompts to apply migrations

# Start the API, Web Dashboard, and Background Worker concurrently in development
pnpm dev
```

This command will concurrently run:
*   The Fastify API server (`apps/api`)
*   The Next.js web dashboard (`apps/web`)
*   The Node.js background worker (`apps/worker`)

The web dashboard will typically be accessible at `http://localhost:3000`.

## Usage Examples

### CLI Usage (Local Inbound Tunneling)

The `relaydock` CLI allows you to stream incoming webhooks from a permanent RelayDock inbound URL directly to your local development server.

```bash
# Ensure your RELAYDOCK_API_KEY environment variable is set
export RELAYDOCK_API_KEY=rd_live_your_project_api_key

# Alternatively, pass the API key directly
# npx relaydock listen --source src_live_xxxxx --forward http://localhost:3000/webhooks/stripe --api-key rd_live_your_project_api_key

# Forward live events from an inbound source token to localhost:3000/webhooks/stripe
npx relaydock listen --source src_live_xxxxx --forward http://localhost:3000/webhooks/stripe
```

Replace `src_live_xxxxx` with your actual Inbound Source Token (obtained from your RelayDock dashboard).

### MCP Server Setup (Cursor / Claude Code)

Connect your AI IDE (like Cursor or Claude Code) to RelayDock to inspect deliveries, debug errors, and replay failed events using natural language prompts.

Add the following configuration to your project's `.cursor/mcp.json` file (or your global `~/.cursor/mcp.json` for Cursor):

```json
{
  "mcpServers": {
    "relaydock": {
      "command": "npx",
      "args": ["-y", "relaydock-mcp@latest"],
      "env": {
        "RELAYDOCK_API_URL": "https://your-relaydock-api-url", # Use your deployed API URL or http://localhost:3001
        "RELAYDOCK_API_KEY": "rd_live_your_project_api_key"
      }
    }
  }
}
```
For Claude Code, use the `claude mcp add` command:
```bash
claude mcp add relaydock \
  -e RELAYDOCK_API_KEY=rd_live_your_project_api_key \
  -e RELAYDOCK_API_URL=https://your-relaydock-api-url \
  -- npx -y relaydock-mcp
```
Remember to replace `rd_live_your_project_api_key` and `https://your-relaydock-api-url` with your actual RelayDock API key and URL.

### Node.js SDK Usage

The `@relaydock/node` SDK simplifies publishing events and verifying webhook signatures in your Node.js applications.

#### Publishing an Outbound Event

```typescript
import { RelayDock } from "@relaydock/node";

const relaydock = new RelayDock({
  apiKey: process.env.RELAYDOCK_API_KEY!, // Your project's API key (rd_live_...)
  baseUrl: process.env.RELAYDOCK_API_URL, // e.g., "https://api.relaydock.dev" or "http://localhost:3001"
});

try {
  const result = await relaydock.events.send({
    eventType: "invoice.paid",
    idempotencyKey: "inv_987654321", // Optional: Prevents duplicate event processing
    payload: {
      invoiceId: "inv_987654321",
      amount: 4900,
      currency: "USD",
      customer: {
        id: "cus_abc",
        email: "customer@example.com"
      }
    },
  });
  console.log("Event published successfully:", result);
} catch (error) {
  console.error("Failed to publish event:", error.message);
}
```

#### Verifying Incoming Webhook Signatures

When receiving webhooks from RelayDock, you **must** verify their authenticity using the provided signature header and your endpoint's secret.

```typescript
import { WebhooksResource, WebhookVerificationError } from "@relaydock/node";

const webhooks = new WebhooksResource();

function handleRelayDockWebhook(req: Request) {
  const rawBody = await req.text(); // Get the raw, unparsed request body
  const signatureHeader = req.headers.get("x-relaydock-signature"); // Get the signature header
  const endpointSecret = process.env.RELAYDOCK_ENDPOINT_SECRET!; // Your endpoint's signing secret (whsec_...)

  try {
    const event = webhooks.verify(
      rawBody,
      signatureHeader,
      endpointSecret,
      { toleranceSeconds: 300 } // Optional: Time window for replay attack prevention (default 300s)
    );
    console.log("Webhook verified and parsed:", event);
    // Process your event...
  } catch (error) {
    if (error instanceof WebhookVerificationError) {
      console.error("Webhook signature verification failed:", error.message);
      // Respond with 401 Unauthorized or 400 Bad Request
      return new Response("Unauthorized", { status: 401 });
    }
    console.error("Error processing webhook:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
  return new Response("OK", { status: 200 });
}
```

## Production Deployment

RelayDock is designed for a split edge/compute deployment strategy for optimal performance, scalability, and cost-effectiveness.

*   **Frontend (`apps/web`)**: Can be deployed on platforms like [Vercel](https://vercel.com) for excellent performance and DX.
*   **API & Worker (`apps/api`, `apps/worker`)**: These Node.js services are typically containerized using Docker and deployed to a cloud provider. A common setup involves an Ubuntu VPS (e.g., AWS EC2 with a static Elastic IP) running Docker Compose, often behind a Caddy reverse proxy for automatic Let's Encrypt TLS certificates. Alternatively, platforms like [Railway](https://railway.app) offer simplified container deployments.

Example Docker Compose command for deployment:

```bash
docker compose up -d --build
```

## License

This project is licensed under the MIT License.