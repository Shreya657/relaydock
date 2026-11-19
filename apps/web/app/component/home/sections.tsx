import Link from "next/link";
import {
  ShieldCheck,
  Repeat,
  Radio,
  Activity,
  Lock,
  Terminal,
  ArrowRight,
  Database,
  Cpu,
  Server,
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
    icon: Terminal,
    title: "Full Attempt & Latency Logs",
    desc: "Inspect raw bytes, headers, query params, HTTP status codes, and ms latencies across live deliveries and replays.",
    tag: "Observability",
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
            Send reliable outbound webhooks from your backend and capture/tunnel incoming provider callbacks locally without switching tools.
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

      {/* 2. Dual-Engine Architecture Flow */}
     {/* 2. Interactive Dual-Engine System Architecture */}
      <section id="architecture" className="space-y-8">
        <div className="max-w-2xl space-y-3">
          <p className="font-mono text-xs uppercase tracking-widest text-amber-400">
            // System Architecture
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            End-to-end topology across outbound & inbound engines.
          </h2>
          <p className="text-sm leading-relaxed text-zinc-400">
            Inspect how events flow from your SDK or external payment providers through Postgres, Redis, SSE tunnels, and signed worker pools.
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
                ["1-Click Replay (No Re-Paying)", true, false, false],
                ["Outbound HMAC-SHA256 Signing", true, false, true],
                ["Per-Endpoint Circuit Breakers", true, false, false],
                ["Built-in SSRF IP Blocking", true, false, false],
              ].map(([label, rd, ngrok, diy]) => (
                <tr key={String(label)} className="hover:bg-zinc-900/40">
                  <td className="px-5 py-3.5 font-medium text-zinc-200">{label}</td>
                  <td className="px-5 py-3.5">
                    {rd ? <Check className="h-4 w-4 text-emerald-400" /> : <Minus className="h-4 w-4 text-zinc-600" />}
                  </td>
                  <td className="px-5 py-3.5">
                    {ngrok ? <Check className="h-4 w-4 text-zinc-400" /> : <Minus className="h-4 w-4 text-zinc-600" />}
                  </td>
                  <td className="px-5 py-3.5">
                    {diy ? <Check className="h-4 w-4 text-zinc-400" /> : <Minus className="h-4 w-4 text-zinc-600" />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Bottom CTA Banner */}
      <section className="rounded-2xl border border-zinc-800 bg-gradient-to-b from-zinc-900/80 to-zinc-950 p-8 text-center sm:p-12">
        <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Ready to ship resilient webhooks?
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-xs text-zinc-400 sm:text-sm">
          Create a project, grab an API key, and inspect your first outbound or inbound webhook in under two minutes.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/sign-up"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-300"
          >
            Create Free Account
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/docs"
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-5 py-3 text-xs font-semibold text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800"
          >
            Read Documentation
          </Link>
        </div>
      </section>
    </div>
  );
}