import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Repeat,
  Cpu,
  Database,
  Server,
  Layers,
  AlertTriangle,
} from "lucide-react";
import { MultiModeCodeTabs, SingleCodeBlock } from "../component/docs/codeTabs";
import { DocsSidebar } from "../component/docs/docSidebar";
import { RelayDockLogo } from "../component/logo";

const MOBILE_NAV_LINKS = [
  { href: "#introduction", label: "Overview" },
  { href: "#how-it-works", label: "Architecture" },
  { href: "#quickstart", label: "Quickstart" },
  { href: "#authentication", label: "Auth" },
  { href: "#publish-events", label: "Outbound" },
  { href: "#inbound-tunnel", label: "Inbound CLI" },
  { href: "#mcp-server", label: "MCP Server" },
  { href: "#cli-reference", label: "CLI Ref" },
  { href: "#hmac-verification", label: "HMAC" },
  { href: "#retries-dlq", label: "Retries & DLQ" },
  { href: "#circuit-breakers-ssrf", label: "Circuit & SSRF" },
  { href: "#api-status-codes", label: "Status Codes" },
];

export default function DocsPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-zinc-950 text-zinc-100 selection:bg-emerald-400 selection:text-zinc-950">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-zinc-900 bg-zinc-950/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <RelayDockLogo />
            <span className="shrink-0 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-[10px] text-emerald-400 sm:text-[11px]">
              Docs
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/60 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white sm:px-3"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden xs:inline sm:inline">Home</span>
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-300 sm:px-3.5"
            >
              Dashboard
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Mobile / Tablet Quick Section Jump Strip (Hidden on lg+ where DocsSidebar is visible) */}
        <nav
          aria-label="Documentation sections"
          className="flex items-center gap-1.5 overflow-x-auto border-t border-zinc-900/80 px-4 py-2 [-ms-overflow-style:none] [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden"
        >
          {MOBILE_NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="shrink-0 rounded-md border border-zinc-800/80 bg-zinc-900/60 px-2.5 py-1 font-mono text-[11px] text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </header>

      {/* Main Layout */}
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:grid lg:grid-cols-12 lg:gap-10">
        <DocsSidebar />

        <main className="min-w-0 space-y-12 sm:space-y-16 lg:col-span-9">
          {/* 1. WHAT IS RELAYDOCK */}
          <section id="introduction" className="scroll-mt-28 space-y-4 sm:scroll-mt-24 sm:space-y-5">
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/70 px-3 py-1 font-mono text-[10px] text-emerald-400 sm:text-[11px]">
              <span>OVERVIEW</span>
              <span className="text-zinc-600">•</span>
              <span className="truncate text-zinc-400">API • SDK • CLI • MCP</span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
              What is RelayDock?
            </h1>

            <p className="text-sm leading-relaxed text-zinc-300 sm:text-base">
              RelayDock is a full-lifecycle webhook infrastructure platform engineered for modern backends. It solves both halves of event-driven communication—plus AI-assisted debugging directly inside Cursor and Claude:
            </p>

            <div className="grid gap-3.5 sm:grid-cols-3 sm:gap-4">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                  1. Outbound Engine
                </span>
                <h3 className="mt-1.5 text-sm font-semibold text-white">
                  Guaranteed Event Delivery
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                  Publish events once via REST API or <code className="break-words text-zinc-200">relaydock-node</code>. RelayDock fans out signed deliveries to subscribed URLs with exponential backoff retries, Dead Letter Queues (DLQ), SSRF IP validation, and circuit breakers.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                  2. Inbound Tunnel
                </span>
                <h3 className="mt-1.5 text-sm font-semibold text-white">
                  Permanent URLs + Local SSE
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                  Generate permanent public ingress URLs (<code className="break-all text-zinc-200">/v1/in/:sourceToken</code>) for Stripe, Razorpay, or GitHub. Every payload is stored in Postgres and streamed in real time to <code className="text-zinc-200">localhost</code> via <code className="text-zinc-200">relaydock</code> CLI.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                  3. AI IDE Control
                </span>
                <h3 className="mt-1.5 text-sm font-semibold text-white">
                  Official MCP Server
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                  Connect Cursor, Claude Desktop, or Windsurf using <code className="text-zinc-200">relaydock-mcp</code> to inspect failed deliveries, read raw webhook payloads, and trigger event replays using natural language.
                </p>
              </div>
            </div>
          </section>

          {/* 2. HOW IT WORKS */}
          <section id="how-it-works" className="scroll-mt-28 space-y-4 border-t border-zinc-900 pt-10 sm:scroll-mt-24 sm:space-y-5 sm:pt-12">
            <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
              // Architecture &amp; Internals
            </p>
            <h2 className="text-xl font-bold text-white sm:text-2xl">How It Works</h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              RelayDock decouples fast HTTP ingestion from asynchronous network dispatch using PostgreSQL row-level locking and zero-polling EventEmitter streams so your application never blocks on slow or failing endpoints.
            </p>

            {/* Visual Flow Cards */}
            <div className="grid gap-3.5 sm:gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
                <div className="flex items-center gap-2 font-mono text-xs font-semibold text-emerald-400">
                  <Server className="h-4 w-4 shrink-0" />
                  <span>Step 1 • Ingestion</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                  <code className="text-zinc-200">POST /v1/events</code> validates your project API key, checks <code className="text-zinc-200">Idempotency-Key</code> uniqueness, persists the immutable event in PostgreSQL, and creates per-endpoint delivery records.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
                <div className="flex items-center gap-2 font-mono text-xs font-semibold text-amber-400">
                  <Database className="h-4 w-4 shrink-0" />
                  <span>Step 2 • Row-Lock Claiming</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                  Background workers claim due jobs directly in PostgreSQL using atomic row-level locks (<code className="text-zinc-200">PENDING → PROCESSING</code>) so concurrent worker instances never double-deliver an event.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
                <div className="flex items-center gap-2 font-mono text-xs font-semibold text-emerald-400">
                  <Cpu className="h-4 w-4 shrink-0" />
                  <span>Step 3 • Signed Dispatch</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                  Before opening a socket, the worker resolves DNS to block private/SSRF IPs, verifies circuit breaker health, signs the raw JSON with HMAC-SHA256, and logs latency + status code.
                </p>
              </div>
            </div>

            <div className="max-w-full overflow-x-auto">
              <SingleCodeBlock
                language="architecture"
                filename="dual-engine-topology"
                code={`OUTBOUND FLOW:
[Your App / SDK] ──POST /v1/events──▶ [Fastify API] ──▶ [PostgreSQL Delivery Queue]
                                                               │ (Row-Level Lock)
                                                               ▼
[Customer Endpoint] ◀──HMAC Signed HTTP── [Worker: SSRF Check + Circuit Breaker]

INBOUND TUNNEL & MCP FLOW:
[Stripe / Razorpay] ──POST /v1/in/:token──▶ [Ingress API] ──▶ [Postgres InboundEvent]
                                                 │
                                          (EventEmitter SSE)
                                                 ▼
                                         [relaydock CLI] ──▶ http://localhost:3000/webhooks
                                                 │
[Cursor / Claude (MCP)] ◀──REST API──▶ [Fastify API] ◀──POST /ack (status, ms)`}
              />
            </div>
          </section>

          {/* 3. QUICKSTART (4-WAY TOGGLE) */}
          <section id="quickstart" className="scroll-mt-28 space-y-4 border-t border-zinc-900 pt-10 sm:scroll-mt-24 sm:space-y-5 sm:pt-12">
            <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
              // Quickstart
            </p>
            <h2 className="text-xl font-bold text-white sm:text-2xl">5-Minute Setup</h2>
            <p className="text-sm text-zinc-400">
              Choose how you want to interact with RelayDock—direct HTTP API, the official Node.js/TypeScript SDK, the local tunnel CLI, or the MCP server:
            </p>

            <MultiModeCodeTabs
              title="Install & Initialize"
              tabs={[
                {
                  id: "api",
                  label: "REST API",
                  language: "bash",
                  code: `# Production API Base URL
export RELAYDOCK_URL="https://relaydockapi-production.up.railway.app"
export RELAYDOCK_API_KEY="rd_live_9f8a7b6c5d4e3f2a1b0c"

# Verify API connectivity and project auth
curl -X GET "$RELAYDOCK_URL/v1/endpoints" \\
  -H "Authorization: Bearer $RELAYDOCK_API_KEY"`,
                },
                {
                  id: "sdk",
                  label: "Node SDK",
                  language: "typescript",
                  code: `// 1. Install the official SDK
// npm install relaydock-node

import { RelayDock } from "relaydock-node";

const relaydock = new RelayDock({
  apiKey: process.env.RELAYDOCK_API_KEY!,
  baseUrl: process.env.RELAYDOCK_URL || "https://relaydockapi-production.up.railway.app",
});`,
                },
                {
                  id: "cli",
                  label: "CLI Tunnel",
                  language: "bash",
                  code: `# 1. Install the CLI globally (or run with npx)
npm install -g relaydock

# 2. Start forwarding inbound webhooks to localhost
relaydock listen \\
  --source src_7a40295f38e1f9df256849f0 \\
  --forward http://localhost:3000/api/webhooks \\
  --api-key rd_live_9f8a7b6c5d4e3f2a1b0c \\
  --url https://relaydockapi-production.up.railway.app`,
                },
                {
                  id: "mcp",
                  label: "MCP Server",
                  language: "json",
                  code: `{
  "mcpServers": {
    "relaydock": {
      "command": "npx",
      "args": ["-y", "relaydock-mcp"],
      "env": {
        "RELAYDOCK_API_KEY": "rd_live_9f8a7b6c5d4e3f2a1b0c",
        "RELAYDOCK_BASE_URL": "https://relaydockapi-production.up.railway.app"
      }
    }
  }
}`,
                },
              ]}
            />
          </section>

          {/* 4. AUTHENTICATION & PROJECTS */}
          <section id="authentication" className="scroll-mt-28 space-y-4 border-t border-zinc-900 pt-10 sm:scroll-mt-24 sm:pt-12">
            <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
              // Security Scope
            </p>
            <h2 className="text-xl font-bold text-white sm:text-2xl">
              Authentication &amp; Multi-Project Isolation
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              Every API key in RelayDock is scoped to a single <strong className="text-zinc-200">Project</strong> (e.g., Production, Staging, or a specific microservice). Keys are hashed with SHA-256 at rest—raw secrets are shown once upon creation in <code className="font-mono text-xs text-zinc-200">Dashboard → API Keys</code>.
            </p>

            <SingleCodeBlock
              language="http"
              filename="request-headers"
              code={`Authorization: Bearer rd_live_9f8a7b6c5d4e3f2a1b0c
Content-Type: application/json
Idempotency-Key: evt_order_2026_00192`}
            />
          </section>

          {/* 5. PUBLISHING EVENTS (3-WAY TOGGLE) */}
          <section id="publish-events" className="scroll-mt-28 space-y-4 border-t border-zinc-900 pt-10 sm:scroll-mt-24 sm:space-y-5 sm:pt-12">
            <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
              // Outbound Delivery
            </p>
            <h2 className="text-xl font-bold text-white sm:text-2xl">
              Publishing &amp; Inspecting Events
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              When you publish an event, RelayDock matches all enabled endpoints subscribed to that <code className="font-mono text-xs text-zinc-200">type</code> (or wildcard <code className="font-mono text-xs text-zinc-200">*</code>) within your project and queues asynchronous deliveries.
            </p>

            <MultiModeCodeTabs
              title="Publish Event & Fan-Out"
              tabs={[
                {
                  id: "api",
                  label: "REST API",
                  language: "bash",
                  code: `curl -X POST https://relaydockapi-production.up.railway.app/v1/events \\
  -H "Authorization: Bearer rd_live_9f8a7b6c5d4e3f2a1b0c" \\
  -H "Content-Type: application/json" \\
  -H "Idempotency-Key: pay_2026_99182" \\
  -d '{
    "type": "payment.captured",
    "data": {
      "paymentId": "pay_2026_99182",
      "amount": 49900,
      "currency": "INR"
    }
  }'

# Response (202 Accepted):
# {
#   "success": true,
#   "data": { "eventId": "cmwl7egpj0001botwimtiiiju", "deliveriesQueued": 2 }
# }`,
                },
                {
                  id: "sdk",
                  label: "Node SDK",
                  language: "typescript",
                  code: `import { RelayDock } from "relaydock-node";

const relaydock = new RelayDock({
  apiKey: process.env.RELAYDOCK_API_KEY!,
  baseUrl: "https://relaydockapi-production.up.railway.app",
});

// Publish with automatic idempotency protection
const { eventId, deliveriesQueued } = await relaydock.events.publish({
  type: "payment.captured",
  idempotencyKey: "pay_2026_99182",
  data: {
    paymentId: "pay_2026_99182",
    amount: 49900,
    currency: "INR",
  },
});

console.log(\`Event \${eventId} queued for \${deliveriesQueued} endpoints\`);`,
                },
                {
                  id: "cli",
                  label: "CLI Test Trigger",
                  language: "bash",
                  code: `# Simulate an incoming provider webhook against your local tunnel source
curl -X POST https://relaydockapi-production.up.railway.app/v1/in/src_7a40295f38e1f9df256849f0 \\
  -H "Content-Type: application/json" \\
  -H "X-Razorpay-Signature: test_sig_987654" \\
  -d '{"event":"payment.captured","payload":{"amount":49900,"currency":"INR"}}'`,
                },
              ]}
            />
          </section>

          {/* 6. INBOUND TUNNEL & LOCALHOST */}
          <section id="inbound-tunnel" className="scroll-mt-28 space-y-4 border-t border-zinc-900 pt-10 sm:scroll-mt-24 sm:space-y-5 sm:pt-12">
            <p className="font-mono text-xs uppercase tracking-widest text-amber-400">
              // Inbound Tunnel Engine
            </p>
            <h2 className="text-xl font-bold text-white sm:text-2xl">
              Inbound Webhook Capture &amp; Local Tunneling
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              Traditional tunneling tools generate random ephemeral URLs that break every time you restart your terminal, and drop payloads if your local server isn&apos;t running. RelayDock solves both:
            </p>

            <ul className="space-y-2.5 text-xs text-zinc-300 sm:space-y-2 sm:text-sm">
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400 sm:mt-1" />
                <span className="min-w-0">
                  <strong className="text-white">Permanent Ingress URLs:</strong> Configure{" "}
                  <code className="break-all font-mono text-xs text-emerald-300">
                    https://relaydockapi-production.up.railway.app/v1/in/src_...
                  </code>{" "}
                  once inside Stripe, Razorpay, or GitHub webhook settings.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400 sm:mt-1" />
                <span className="min-w-0">
                  <strong className="text-white">Zero-Polling SSE Push:</strong> Incoming requests emit immediately over an internal Node.js <code className="font-mono text-xs text-zinc-200">EventEmitter</code> stream to connected CLI listeners without database polling overhead.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400 sm:mt-1" />
                <span className="min-w-0">
                  <strong className="text-white">Attempt History &amp; 1-Click Replay:</strong> Every local forward reports back HTTP status, target URL, and round-trip latency (<code className="font-mono text-xs text-zinc-200">ms</code>). Re-send any historical payload from the dashboard while debugging your handler.
                </span>
              </li>
            </ul>

            <MultiModeCodeTabs
              title="Inbound Source & Replay Workflow"
              tabs={[
                {
                  id: "cli",
                  label: "CLI Tunnel",
                  language: "bash",
                  code: `# Forward incoming webhooks from your permanent source to localhost:3000
relaydock listen \\
  --source src_7a40295f38e1f9df256849f0 \\
  --forward http://localhost:3000/api/webhooks \\
  --api-key rd_live_9f8a7b6c5d4e3f2a1b0c \\
  --url https://relaydockapi-production.up.railway.app

# Terminal output:
# ● Connected to "Stripe Production" (src_7a40295f38e1f9df256849f0) — waiting for webhooks...
#   POST http://localhost:3000/api/webhooks → 200 OK (18ms) id=cmwl7egpj
#   [REPLAY] POST http://localhost:3000/api/webhooks → 200 OK (11ms) id=cmwl7egpj`,
                },
                {
                  id: "api",
                  label: "REST API",
                  language: "bash",
                  code: `# 1. List captured inbound events for a source
curl -X GET https://relaydockapi-production.up.railway.app/v1/inbound-sources/<SOURCE_ID>/events \\
  -H "Authorization: Bearer rd_live_9f8a7b6c5d4e3f2a1b0c"

# 2. Trigger a replay to the active CLI listener
curl -X POST https://relaydockapi-production.up.railway.app/v1/inbound/events/<EVENT_ID>/replay \\
  -H "Authorization: Bearer rd_live_9f8a7b6c5d4e3f2a1b0c"`,
                },
                {
                  id: "sdk",
                  label: "Local Receiver (Next.js)",
                  language: "typescript",
                  code: `// apps/web/app/api/webhooks/route.ts
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature");

  // Process webhook locally with original headers preserved by RelayDock
  const payload = JSON.parse(rawBody);
  console.log("Received event:", payload.event, { signature });

  return NextResponse.json({ received: true });
}`,
                },
              ]}
            />
          </section>

          {/* 7. MCP SERVER INTEGRATION */}
          <section id="mcp-server" className="scroll-mt-28 space-y-4 border-t border-zinc-900 pt-10 sm:scroll-mt-24 sm:space-y-5 sm:pt-12">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-cyan-400">
              <Cpu className="h-3.5 w-3.5 shrink-0" />
              <span>// Model Context Protocol</span>
            </div>
            <h2 className="text-xl font-bold text-white sm:text-2xl">
              MCP Server (<code className="text-cyan-400">relaydock-mcp</code>)
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              RelayDock ships an official Model Context Protocol (MCP) server so AI coding assistants like <strong className="text-zinc-200">Cursor</strong>, <strong className="text-zinc-200">Claude Desktop</strong>, and <strong className="text-zinc-200">Windsurf</strong> can query your webhook endpoints, inspect failed deliveries, and replay events without leaving your editor.
            </p>

            <MultiModeCodeTabs
              title="Configure MCP in Your AI IDE"
              tabs={[
                {
                  id: "cursor",
                  label: "Cursor (~/.cursor/mcp.json)",
                  language: "json",
                  code: `{
  "mcpServers": {
    "relaydock": {
      "command": "npx",
      "args": ["-y", "relaydock-mcp"],
      "env": {
        "RELAYDOCK_API_KEY": "rd_live_9f8a7b6c5d4e3f2a1b0c",
        "RELAYDOCK_BASE_URL": "https://relaydockapi-production.up.railway.app"
      }
    }
  }
}`,
                },
                {
                  id: "claude",
                  label: "Claude Desktop",
                  language: "json",
                  code: `// claude_desktop_config.json
{
  "mcpServers": {
    "relaydock": {
      "command": "npx",
      "args": ["-y", "relaydock-mcp"],
      "env": {
        "RELAYDOCK_API_KEY": "rd_live_9f8a7b6c5d4e3f2a1b0c",
        "RELAYDOCK_BASE_URL": "https://relaydockapi-production.up.railway.app"
      }
    }
  }
}`,
                },
                {
                  id: "prompts",
                  label: "Example Prompts",
                  language: "text",
                  code: `# Once connected, ask your AI assistant directly:
> "List all active webhook endpoints and their circuit breaker states in RelayDock."
> "Show me the last 5 failed webhook deliveries and why they errored."
> "Inspect the payload for event cmwl7egpj0001botwimtiiiju and replay it."
> "Publish a test payment.captured event to my staging endpoint."`,
                },
              ]}
            />
          </section>

          {/* 8. CLI COMMAND REFERENCE */}
          <section id="cli-reference" className="scroll-mt-28 space-y-4 border-t border-zinc-900 pt-10 sm:scroll-mt-24 sm:pt-12">
            <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
              // relaydock
            </p>
            <h2 className="text-xl font-bold text-white sm:text-2xl">CLI Command Reference</h2>

            <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900/30">
              <table className="min-w-[540px] w-full text-left text-xs">
                <thead className="border-b border-zinc-800 bg-zinc-900/80 font-mono text-zinc-400">
                  <tr>
                    <th className="whitespace-nowrap px-3.5 py-2.5 sm:px-4 sm:py-3">Command / Flag</th>
                    <th className="whitespace-nowrap px-3.5 py-2.5 sm:px-4 sm:py-3">Required</th>
                    <th className="px-3.5 py-2.5 sm:px-4 sm:py-3">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80 text-zinc-300">
                  <tr>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-emerald-400 sm:px-4 sm:py-3">relaydock guide</td>
                    <td className="px-3.5 py-2.5 text-zinc-500 sm:px-4 sm:py-3">—</td>
                    <td className="px-3.5 py-2.5 sm:px-4 sm:py-3">Displays step-by-step terminal setup instructions.</td>
                  </tr>
                  <tr>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-emerald-400 sm:px-4 sm:py-3">relaydock listen</td>
                    <td className="px-3.5 py-2.5 text-zinc-500 sm:px-4 sm:py-3">—</td>
                    <td className="px-3.5 py-2.5 sm:px-4 sm:py-3">Opens an authenticated SSE tunnel and forwards events locally.</td>
                  </tr>
                  <tr>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-zinc-200 sm:px-4 sm:py-3">--source &lt;token&gt;</td>
                    <td className="px-3.5 py-2.5 text-amber-400 sm:px-4 sm:py-3">Yes</td>
                    <td className="px-3.5 py-2.5 sm:px-4 sm:py-3">Inbound source token (<code className="text-zinc-400">src_...</code>) from your dashboard.</td>
                  </tr>
                  <tr>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-zinc-200 sm:px-4 sm:py-3">--forward &lt;url&gt;</td>
                    <td className="px-3.5 py-2.5 text-amber-400 sm:px-4 sm:py-3">Yes</td>
                    <td className="px-3.5 py-2.5 sm:px-4 sm:py-3">Local target URL (e.g., <code className="text-zinc-400">http://localhost:3000/api/webhooks</code>).</td>
                  </tr>
                  <tr>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-zinc-200 sm:px-4 sm:py-3">--api-key &lt;key&gt;</td>
                    <td className="px-3.5 py-2.5 text-amber-400 sm:px-4 sm:py-3">Yes*</td>
                    <td className="px-3.5 py-2.5 sm:px-4 sm:py-3">Project API key (or set <code className="text-zinc-400">RELAYDOCK_API_KEY</code> env var).</td>
                  </tr>
                  <tr>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-zinc-200 sm:px-4 sm:py-3">--url &lt;baseUrl&gt;</td>
                    <td className="px-3.5 py-2.5 text-zinc-500 sm:px-4 sm:py-3">No</td>
                    <td className="px-3.5 py-2.5 sm:px-4 sm:py-3">RelayDock API server URL (e.g., <code className="text-zinc-400">https://relaydockapi-production.up.railway.app</code>).</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* 9. HMAC VERIFICATION */}
          <section id="hmac-verification" className="scroll-mt-28 space-y-4 border-t border-zinc-900 pt-10 sm:scroll-mt-24 sm:space-y-5 sm:pt-12">
            <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
              // Cryptographic Authenticity
            </p>
            <h2 className="text-xl font-bold text-white sm:text-2xl">
              Verifying Outbound HMAC-SHA256 Signatures
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              Every outbound request dispatched by RelayDock includes two security headers: <code className="font-mono text-xs text-zinc-200">X-RelayDock-Timestamp</code> and <code className="font-mono text-xs text-zinc-200">X-RelayDock-Signature</code> formatted as <code className="break-all font-mono text-xs text-emerald-300">t=&lt;unix_seconds&gt;,v1=&lt;hex_hmac&gt;</code>.
            </p>

            <MultiModeCodeTabs
              title="Signature Verification"
              tabs={[
                {
                  id: "sdk",
                  label: "Node SDK (Built-in)",
                  language: "typescript",
                  code: `import { RelayDock } from "relaydock-node";

// Recommended: constant-time verification + 5-minute replay tolerance built in
const isValid = RelayDock.verifySignature({
  rawBody, // raw unparsed string/Buffer body
  signatureHeader: req.headers["x-relaydock-signature"] as string,
  secret: process.env.RELAYDOCK_WEBHOOK_SECRET!,
  toleranceSeconds: 300,
});

if (!isValid) {
  return res.status(401).json({ error: "Invalid webhook signature" });
}`,
                },
                {
                  id: "api",
                  label: "Manual Crypto (Node.js)",
                  language: "typescript",
                  code: `import crypto from "crypto";

export function verifySignatureManual(
  rawBody: string,
  header: string,
  secret: string
): boolean {
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=")));
  const timestamp = Number(parts.t);
  const sig = parts.v1;

  if (!timestamp || !sig) return false;
  if (Math.abs(Math.floor(Date.now() / 1000) - timestamp) > 300) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(\`\${timestamp}.\${rawBody}\`)
    .digest("hex");

  return crypto.timingSafeEqual(
    Buffer.from(sig, "hex"),
    Buffer.from(expected, "hex")
  );
}`,
                },
                {
                  id: "cli",
                  label: "Signature Format",
                  language: "http",
                  code: `# Outbound HTTP Headers sent to your endpoint:
POST /webhooks/relaydock HTTP/1.1
Content-Type: application/json
X-RelayDock-Event-Id: cmwl7egpj0001botwimtiiiju
X-RelayDock-Delivery-Id: cmwl7egpk0003botw99182734
X-RelayDock-Timestamp: 1795041200
X-RelayDock-Signature: t=1795041200,v1=8f4e9c2b1a...`,
                },
              ]}
            />
          </section>

          {/* 10. RETRIES & DLQ */}
          <section id="retries-dlq" className="scroll-mt-28 space-y-4 border-t border-zinc-900 pt-10 sm:scroll-mt-24 sm:pt-12">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-emerald-400">
              <Repeat className="h-3.5 w-3.5 shrink-0" />
              <span>// Fault Tolerance</span>
            </div>
            <h2 className="text-xl font-bold text-white sm:text-2xl">
              Exponential Backoff &amp; Dead Letter Queue
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              Any HTTP status outside <code className="font-mono text-xs text-zinc-200">200–299</code>, connection timeout, or socket error marks the attempt as failed and schedules a retry using exponential backoff with randomized jitter (<code className="font-mono text-xs text-zinc-200">baseDelay × 2^attempt + jitter</code>) to avoid thundering herds.
            </p>
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 text-xs leading-relaxed text-zinc-300">
              Once an endpoint exhausts its configured <code className="font-mono text-emerald-300">maxRetries</code>, the delivery transitions to <code className="font-mono text-red-400">DLQ</code> (Dead Letter Queue) so you can inspect the exact response body and trigger a manual replay once your downstream service recovers.
            </div>
          </section>

          {/* 11. CIRCUIT BREAKERS & SSRF */}
          <section id="circuit-breakers-ssrf" className="scroll-mt-28 space-y-4 border-t border-zinc-900 pt-10 sm:scroll-mt-24 sm:pt-12">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>// Defense in Depth</span>
            </div>
            <h2 className="text-xl font-bold text-white sm:text-2xl">
              Circuit Breakers &amp; SSRF Protection
            </h2>

            <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
                <h3 className="text-sm font-semibold text-white">Per-Endpoint Circuit Breaker</h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                  Tracks consecutive failures per endpoint: <strong className="text-emerald-400">CLOSED</strong> (normal traffic) → <strong className="text-red-400">OPEN</strong> (fast-fails/defers traffic after threshold breaches) → <strong className="text-amber-400">HALF_OPEN</strong> (sends a single probe request after cooldown to auto-heal).
                </p>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
                <h3 className="text-sm font-semibold text-white">SSRF &amp; DNS Rebinding Guard</h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                  Every outbound URL is validated and DNS-resolved prior to dispatch. Loopback (<code className="text-zinc-200">127.0.0.0/8</code>), RFC1918 private networks (<code className="text-zinc-200">10/8</code>, <code className="text-zinc-200">172.16/12</code>, <code className="text-zinc-200">192.168/16</code>), and link-local cloud metadata IPs (<code className="text-zinc-200">169.254.169.254</code>) are rejected immediately.
                </p>
              </div>
            </div>
          </section>

          {/* 12. HTTP STATUS CODES */}
          <section id="api-status-codes" className="scroll-mt-28 space-y-4 border-t border-zinc-900 pt-10 pb-12 sm:scroll-mt-24 sm:pt-12 sm:pb-16">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-emerald-400">
              <Layers className="h-3.5 w-3.5 shrink-0" />
              <span>// Reference</span>
            </div>
            <h2 className="text-xl font-bold text-white sm:text-2xl">API Status Codes</h2>

            <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900/30">
              <table className="min-w-[480px] w-full text-left text-xs">
                <thead className="border-b border-zinc-800 bg-zinc-900/80 font-mono text-zinc-400">
                  <tr>
                    <th className="whitespace-nowrap px-3.5 py-2.5 sm:px-4 sm:py-3">Status</th>
                    <th className="whitespace-nowrap px-3.5 py-2.5 sm:px-4 sm:py-3">Meaning</th>
                    <th className="px-3.5 py-2.5 sm:px-4 sm:py-3">When It Occurs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80 text-zinc-300">
                  <tr>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-emerald-400 sm:px-4 sm:py-3">200 / 202</td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-medium sm:px-4 sm:py-3">Accepted / OK</td>
                    <td className="px-3.5 py-2.5 text-zinc-400 sm:px-4 sm:py-3">Event persisted &amp; queued, or inbound payload captured.</td>
                  </tr>
                  <tr>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-amber-400 sm:px-4 sm:py-3">400 / 422</td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-medium sm:px-4 sm:py-3">Validation Error</td>
                    <td className="px-3.5 py-2.5 text-zinc-400 sm:px-4 sm:py-3">Malformed JSON payload, invalid target URL, or SSRF block.</td>
                  </tr>
                  <tr>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-red-400 sm:px-4 sm:py-3">401 / 403</td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-medium sm:px-4 sm:py-3">Unauthorized</td>
                    <td className="px-3.5 py-2.5 text-zinc-400 sm:px-4 sm:py-3">Missing/revoked API key or cross-project resource access.</td>
                  </tr>
                  <tr>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-amber-400 sm:px-4 sm:py-3">409</td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-medium sm:px-4 sm:py-3">Idempotency Conflict</td>
                    <td className="px-3.5 py-2.5 text-zinc-400 sm:px-4 sm:py-3">Duplicate <code className="text-zinc-200">Idempotency-Key</code> already processed for this project.</td>
                  </tr>
                  <tr>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-red-400 sm:px-4 sm:py-3">429</td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-medium sm:px-4 sm:py-3">Rate Limited</td>
                    <td className="px-3.5 py-2.5 text-zinc-400 sm:px-4 sm:py-3">Project ingestion rate limit exceeded; retry after backoff.</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3.5 text-xs text-amber-200/90 sm:items-center sm:p-4">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400 sm:mt-0" />
              <span>
                Need to inspect live deliveries or replay failed payloads? Head to your{" "}
                <Link href="/dashboard" className="font-semibold underline hover:text-white">
                  RelayDock Dashboard
                </Link>
                .
              </span>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}