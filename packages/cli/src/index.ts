#!/usr/bin/env node
import { Command } from "commander";
import pc from "picocolors";

interface InboundStreamPayload {
  id: string;
  sourceId: string;
  sourceToken: string;
  method: string;
  headers: Record<string, string | string[] | undefined>;
  query: Record<string, unknown> | null;
  rawBody: string;
  contentType: string | null;
  createdAt: string;
  isReplay?: boolean;
}

const program = new Command();

program
  .name("relaydock")
  .description("RelayDock CLI — forward public webhooks to your local environment")
  .version("0.1.0");

program
  .command("listen")
  .description("Stream inbound webhooks from a RelayDock source to a local URL")
  .requiredOption("-s, --source <token>", "Inbound source token (e.g. src_9f8a7b6c)")
  .requiredOption(
    "-f, --forward <url>",
    "Local destination URL (e.g. http://localhost:3000/api/webhooks)"
  )
  .option(
    "-k, --api-key <key>",
    "RelayDock API key (or set RELAYDOCK_API_KEY env var)",
    process.env.RELAYDOCK_API_KEY
  )
  .option(
    "-u, --url <apiUrl>",
    "RelayDock API base URL",
    process.env.RELAYDOCK_API_URL || "http://localhost:4000"
  )
  .action(async (opts) => {
    const { source, forward, apiKey, url } = opts as {
      source: string;
      forward: string;
      apiKey?: string;
      url: string;
    };

    if (!apiKey) {
      console.error(
        pc.red("Error: Missing API key. Pass --api-key <rk_live_...> or set RELAYDOCK_API_KEY.")
      );
      process.exit(1);
    }

    const baseUrl = url.replace(/\/+$/, "");

    console.log("");
    console.log(pc.bold(pc.cyan("  RelayDock Local Webhook Tunnel")));
    console.log(pc.dim("  ─────────────────────────────────────────────"));
    console.log(`  Source Token : ${pc.yellow(source)}`);
    console.log(`  Forwarding   : ${pc.green(forward)}`);
    console.log(`  RelayDock API: ${pc.dim(baseUrl)}`);
    console.log("");

    await connectWithAutoRetry({ baseUrl, sourceToken: source, forwardUrl: forward, apiKey });
  });

async function connectWithAutoRetry(params: {
  baseUrl: string;
  sourceToken: string;
  forwardUrl: string;
  apiKey: string;
}) {
  let attempt = 0;

  while (true) {
    try {
      attempt++;
      await streamSseEvents(params);
      // Clean exit if stream closed normally
      attempt = 0;
    } catch (err: any) {
      if (err?.fatal) {
        console.error(pc.red(`  ✖ ${err.message}`));
        process.exit(1);
      }
      const delaySec = Math.min(3 * attempt, 15);
      console.log(
        pc.yellow(`  ↻ Tunnel disconnected (${err?.message || "stream closed"}). Reconnecting in ${delaySec}s...`)
      );
      await new Promise((r) => setTimeout(r, delaySec * 1000));
    }
  }
}

async function streamSseEvents(params: {
  baseUrl: string;
  sourceToken: string;
  forwardUrl: string;
  apiKey: string;
}) {
  const { baseUrl, sourceToken, forwardUrl, apiKey } = params;
  const streamUrl = `${baseUrl}/v1/inbound/listen/${encodeURIComponent(sourceToken)}`;

  const res = await fetch(streamUrl, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: "text/event-stream",
    },
  });

  if (res.status === 401 || res.status === 403 || res.status === 404) {
    const body = await res.json().catch(() => ({}));
    const err: any = new Error(body?.error || `HTTP ${res.status} from RelayDock API`);
    err.fatal = true; // Do not retry invalid API key or missing source
    throw err;
  }

  if (!res.ok || !res.body) {
    throw new Error(`Unexpected status ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    // SSE frames are separated by double newlines (\n\n)
    const frames = buffer.split("\n\n");
    buffer = frames.pop() ?? ""; // Keep any incomplete trailing frame in buffer

    for (const frame of frames) {
      const trimmed = frame.trim();
      if (!trimmed || trimmed.startsWith(":")) {
        // Ignore empty lines and `: heartbeat` keep-alive comments
        continue;
      }

      let eventType = "message";
      let dataStr = "";

      for (const line of trimmed.split("\n")) {
        if (line.startsWith("event:")) {
          eventType = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          dataStr += line.slice(5).trim();
        }
      }

      if (!dataStr) continue;

      if (eventType === "connected") {
        const info = JSON.parse(dataStr);
        console.log(
          pc.green(`  ● Connected to "${info.sourceName}" (${info.token}) — waiting for webhooks...\n`)
        );
      } else if (eventType === "webhook") {
        const payload = JSON.parse(dataStr) as InboundStreamPayload;
        // Fire-and-forget local forwarding so multiple webhooks don't block the SSE reader
        void forwardToLocalhost(payload, forwardUrl, baseUrl, apiKey);
      }
    }
  }
}

export async function forwardToLocalhost(
  event: InboundStreamPayload,
  forwardUrl: string,
  baseUrl: string,
  apiKey: string
) {
  const forwardHeaders: Record<string, string> = {};
  for (const [key, value] of Object.entries(event.headers || {})) {
    if (value === undefined) continue;
    const lower = key.toLowerCase();
    if (["host", "content-length", "connection", "transfer-encoding"].includes(lower)) {
      continue;
    }
    forwardHeaders[key] = Array.isArray(value) ? value.join(", ") : String(value);
  }

  const start = performance.now();
  let statusCode: number | null = null;
  let errorMessage: string | undefined;

  try {
    const localRes = await fetch(forwardUrl, {
      method: event.method,
      headers: forwardHeaders,
      body: ["GET", "HEAD"].includes(event.method.toUpperCase()) ? undefined : event.rawBody,
    });
    statusCode = localRes.status;
  } catch (err: any) {
    errorMessage = err?.cause?.code || err?.message || "Local connection failed";
  }

  const durationMs = Math.round(performance.now() - start);
  const tag = event.isReplay ? pc.yellow("[REPLAY] ") : "";

  if (statusCode !== null) {
    const badge =
      statusCode >= 200 && statusCode < 300
        ? pc.green(`${statusCode} OK`)
        : pc.red(`${statusCode} ERR`);
    console.log(
      `  ${tag}${pc.bold(event.method)} ${forwardUrl} → ${badge} ${pc.dim(`(${durationMs}ms)`)} ${pc.dim(`id=${event.id}`)}`
    );
  } else {
    console.log(
      `  ${tag}${pc.bold(event.method)} ${forwardUrl} → ${pc.red(`ERR (${errorMessage})`)} ${pc.dim(`(${durationMs}ms)`)} ${pc.dim(`id=${event.id}`)}`
    );
  }

  await fetch(`${baseUrl}/v1/inbound/events/${event.id}/ack`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      statusCode,
      targetUrl: forwardUrl,
      durationMs,
      errorMessage,
      isReplay: Boolean(event.isReplay),
    }),
  }).catch(() => {});
}

// copy-pasteable usage examples to `relaydock --help`
program.addHelpText(
  "after",
  `
${pc.bold("Quickstart Examples:")}
  ${pc.dim("# 1. Forward webhooks to a local Next.js / Express route")}
  $ relaydock listen --source src_9f8a7b6c --forward http://localhost:3000/api/webhooks --api-key rk_live_xxx

  ${pc.dim("# 2. Using environment variables (recommended)")}
  $ export RELAYDOCK_API_KEY=rk_live_xxx
  $ relaydock listen -s src_9f8a7b6c -f http://localhost:3000/api/webhooks

${pc.bold("How It Works:")}
  1. Create an Inbound Source in your RelayDock Dashboard to get a permanent URL.
  2. Paste that URL into Stripe, Razorpay, GitHub, or Clerk webhook settings.
  3. Run ${pc.cyan("relaydock listen")} locally to stream & replay captured payloads to localhost.
`
);

// `relaydock guide` command for step-by-step onboarding
program
  .command("guide")
  .description("Show step-by-step instructions on setting up a local webhook tunnel")
  .action(() => {
    console.log("");
    console.log(pc.bold(pc.cyan("  RelayDock CLI — Local Webhook Tunnel Guide")));
    console.log(pc.dim("  ──────────────────────────────────────────────────────────"));
    console.log(`  ${pc.bold("Step 1:")} Open your RelayDock Dashboard → ${pc.yellow("Inbound Sources")}`);
    console.log(`  ${pc.bold("Step 2:")} Create a source to get your permanent public URL:`);
    console.log(`          ${pc.dim("https://api.relaydock.dev/in/src_xxxxxxxxxxxx")}`);
    console.log(`  ${pc.bold("Step 3:")} Paste that URL into Razorpay, Stripe, or GitHub.`);
    console.log(`  ${pc.bold("Step 4:")} Start your local listener:\n`);
    console.log(
      `          ${pc.green("relaydock listen --source src_xxxxxxxxxxxx --forward http://localhost:3000/api/webhooks --api-key rk_live_xxx")}\n`
    );
  });
if (process.env.VITEST !== "true") {
  program.parse();
}