import Link from "next/link";
import {
  ShieldCheck,
  Repeat,
  Radio,
  Activity,
  Lock,
  ArrowRight,
  Cpu,
  Check,
  Minus,
} from "lucide-react";
import { ArchitectureDiagram } from "./architect";

const FEATURES = [
  {
    icon: Repeat,
    title: "Exponential Backoff & DLQ",
    desc: "Row-level PostgreSQL locking with automatic jittered retries, dead-letter isolation, and 1-click manual replay.",
    tag: "Outbound Engine",
  },
  {
    icon: ShieldCheck,
    title: "HMAC-SHA256 Signatures",
    desc: "Every payload is signed with per-endpoint secrets and timestamp replay windows so receivers verify authenticity.",
    tag: "Security",
  },
  {
    icon: Activity,
    title: "Per-Endpoint Circuit Breakers",
    desc: "Automatically trips failing destinations from CLOSED → OPEN → HALF_OPEN so downed endpoints never choke workers.",
    tag: "Resilience",
  },
  {
    icon: Lock,
    title: "SSRF & DNS Rebinding Guard",
    desc: "Blocks localhost, private RFC1918 ranges, and cloud metadata IPs before outbound worker connections are opened.",
    tag: "Zero-Trust",
  },
  {
    icon: Radio,
    title: "Permanent Inbound Tunnel URLs",
    desc: "Generate static /in/:token URLs for Stripe, Razorpay, or GitHub and stream payloads to localhost over SSE.",
    tag: "CLI Tunnel",
  },
  {
    icon: Cpu,
    title: "AI IDE Control via MCP Server",
    desc: "Connect Cursor or Claude via relaydock-mcp to inspect failed deliveries, query payload logs, and trigger replays by prompt.",
    tag: "MCP Server",
  },
];

export function LandingSections() {
  return (
    <div className="mx-auto max-w-6xl space-y-28 px-6 pb-28 pt-24">
      {/* 1. Feature Cards Grid */}
      <section id="features" className="space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
            // Built for Production Webhooks
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Both sides of webhook infrastructure, unified.
          </h2>
          <p className="text-sm leading-relaxed text-zinc-400 sm:text-base">
            Send reliable outbound webhooks from your backend, tunnel incoming provider callbacks locally, and debug deliveries straight from your AI IDE.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="group rounded-2xl border border-zinc-800/90 bg-zinc-900/40 p-6 transition hover:border-emerald-500/40 hover:bg-zinc-900/70"
              >
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-emerald-400 transition group-hover:border-emerald-500/40">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-0.5 font-mono text-[10px] text-zinc-400">
                    {item.tag}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-zinc-100">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400 sm:text-[13px]">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Interactive Dual-Engine System Architecture */}
      <section id="architecture" className="space-y-8">
        <div className="max-w-2xl space-y-3">
          <p className="font-mono text-xs uppercase tracking-widest text-amber-400">
            // System Architecture
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            End-to-end topology across outbound &amp; inbound engines.
          </h2>
          <p className="text-sm leading-relaxed text-zinc-400">
            Inspect how events flow from your SDK or external payment providers through PostgreSQL row locks, EventEmitter SSE tunnels, and signed worker pools.
          </p>
        </div>

        <ArchitectureDiagram />
      </section>

      {/* 3. Comparison Table */}
      <section id="comparison" className="space-y-8">
        <div className="max-w-2xl space-y-3">
          <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
            // Why RelayDock
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            More than a raw tunnel. Lighter than enterprise bloat.
          </h2>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/30">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-zinc-800 bg-zinc-900/80 font-mono text-xs text-zinc-400">
              <tr>
                <th className="px-5 py-4">Capability</th>
                <th className="px-5 py-4 text-emerald-400">RelayDock</th>
                <th className="px-5 py-4">Raw Tunnels (ngrok)</th>
                <th className="px-5 py-4">DIY Cron / Queue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80 text-zinc-300">
              {[
                ["Permanent Inbound URLs", true, false, false],
                ["Persisted Payload & Header Logs", true, false, true],
                ["1-Click & Bulk Event Replay", true, false, false],
                ["Outbound HMAC-SHA256 Signing", true, false, true],
                ["Per-Endpoint Circuit Breakers", true, false, false],
                ["Built-in SSRF IP Blocking", true, false, false],
                ["Native MCP Server for AI IDEs", true, false, false],
              ].map(([label, rd, ngrok, diy]) => (
                <tr key={String(label)} className="hover:bg-zinc-900/40">
                  <td className="px-5 py-3.5 font-medium text-zinc-200">{label}</td>
                  <td className="px-5 py-3.5">
                    {rd ? (
                      <Check className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Minus className="h-4 w-4 text-zinc-600" />
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    {ngrok ? (
                      <Check className="h-4 w-4 text-zinc-400" />
                    ) : (
                      <Minus className="h-4 w-4 text-zinc-600" />
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    {diy ? (
                      <Check className="h-4 w-4 text-zinc-400" />
                    ) : (
                      <Minus className="h-4 w-4 text-zinc-600" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Bottom CTA Banner */}
   {/* 4. Bottom CTA Banner with Live Webhook Stream Animation */}
      <section className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-gradient-to-b from-zinc-900/90 to-zinc-950 p-8 text-center sm:p-14">
        {/* Animated Webhook Routing Background Layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {/* Ambient radial glow behind the center hub */}
          <div className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500/10 blur-3xl" />

          {/* Subtle dot matrix */}
          <div className="absolute inset-0 bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:20px_20px] opacity-35 [mask-image:radial-gradient(ellipse_75%_75%_at_50%_50%,#000_40%,transparent_100%)]" />

          {/* Animated SVG Webhook Pipelines */}
          <svg
            viewBox="0 0 1000 320"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="xMidYMid slice"
            className="h-full w-full opacity-80"
          >
            <defs>
              {/* Glowing emerald packet gradient */}
              <linearGradient id="pulseEmerald" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0" />
                <stop offset="50%" stopColor="#34d399" stopOpacity="1" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
              </linearGradient>

              {/* Glowing cyan/amber packet gradient */}
              <linearGradient id="pulseCyan" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#06b6d4" stopOpacity="0" />
                <stop offset="50%" stopColor="#22d3ee" stopOpacity="1" />
                <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
              </linearGradient>

              <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Static Track Lines (Left Inbound Sources -> Center Hub) */}
            <path
              id="in-top"
              d="M -20 55 C 180 55, 260 160, 460 160"
              stroke="#27272a"
              strokeWidth="1.5"
            />
            <path
              id="in-mid"
              d="M -20 160 L 460 160"
              stroke="#27272a"
              strokeWidth="1.5"
            />
            <path
              id="in-bot"
              d="M -20 265 C 180 265, 260 160, 460 160"
              stroke="#27272a"
              strokeWidth="1.5"
            />

            {/* Static Track Lines (Center Hub -> Right Outbound Endpoints) */}
            <path
              id="out-top"
              d="M 540 160 C 740 160, 820 55, 1020 55"
              stroke="#27272a"
              strokeWidth="1.5"
            />
            <path
              id="out-mid"
              d="M 540 160 L 1020 160"
              stroke="#27272a"
              strokeWidth="1.5"
            />
            <path
              id="out-bot"
              d="M 540 160 C 740 160, 820 265, 1020 265"
              stroke="#27272a"
              strokeWidth="1.5"
            />

            {/* Traveling Webhook Packets (Inbound) */}
            <circle r="3.5" fill="#34d399" filter="url(#glow)">
              <animateMotion dur="3.2s" repeatCount="indefinite" begin="0s">
                <mpath href="#in-top" />
              </animateMotion>
            </circle>
            <circle r="3" fill="#22d3ee" filter="url(#glow)">
              <animateMotion dur="2.6s" repeatCount="indefinite" begin="0.9s">
                <mpath href="#in-mid" />
              </animateMotion>
            </circle>
            <circle r="3.5" fill="#34d399" filter="url(#glow)">
              <animateMotion dur="3.6s" repeatCount="indefinite" begin="1.7s">
                <mpath href="#in-bot" />
              </animateMotion>
            </circle>

            {/* Traveling Webhook Packets (Outbound Fan-out) */}
            <circle r="3.5" fill="#34d399" filter="url(#glow)">
              <animateMotion dur="3.0s" repeatCount="indefinite" begin="0.4s">
                <mpath href="#out-top" />
              </animateMotion>
            </circle>
            <circle r="3.5" fill="#34d399" filter="url(#glow)">
              <animateMotion dur="2.5s" repeatCount="indefinite" begin="1.3s">
                <mpath href="#out-mid" />
              </animateMotion>
            </circle>
            <circle r="3" fill="#fbbf24" filter="url(#glow)">
              <animateMotion dur="3.4s" repeatCount="indefinite" begin="2.1s">
                <mpath href="#out-bot" />
              </animateMotion>
            </circle>

            {/* Left & Right Terminal Node Rings */}
            <g fill="#09090b" stroke="#3f3f46" strokeWidth="1.5">
              <circle cx="95" cy="64" r="5" />
              <circle cx="75" cy="160" r="5" />
              <circle cx="95" cy="256" r="5" />
              <circle cx="905" cy="64" r="5" />
              <circle cx="925" cy="160" r="5" />
              <circle cx="905" cy="256" r="5" />
            </g>

            {/* Center RelayDock Pulse Ring */}
            <circle
              cx="500"
              cy="160"
              r="34"
              stroke="#10b981"
              strokeOpacity="0.25"
              strokeWidth="1"
              strokeDasharray="4 4"
            >
              <animateTransform
                attributeName="transform"
                type="rotate"
                from="0 500 160"
                to="360 500 160"
                dur="18s"
                repeatCount="indefinite"
              />
            </circle>
          </svg>

          {/* Top & Bottom Edge Vignette so text stays high-contrast */}
          <div className="absolute inset-0 bg-gradient-to-r from-zinc-950/70 via-zinc-950/40 to-zinc-950/70" />
        </div>

        {/* Foreground Content & Buttons (z-10 keeps everything crisp & clickable) */}
        <div className="relative z-10">
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Ready to ship resilient webhooks?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-xs text-zinc-300 sm:text-sm">
            Create a project, grab an API key, and inspect your first outbound or inbound webhook in under two minutes.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/sign-up"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-xs font-semibold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-300"
            >
              Create Free Account
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/docs"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700/80 bg-zinc-900/90 px-5 py-3 text-xs font-semibold text-zinc-200 backdrop-blur-sm transition hover:border-zinc-600 hover:bg-zinc-800"
            >
              Read Documentation
            </Link>
          </div>
        </div>
      </section>
     
    </div>
  );
}