"use client";

import { useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { ArrowRight, BookOpen, Check, Copy, Cpu, Terminal } from "lucide-react";
import { Navbar } from "./component/home/navbar";
import { TerminalShowcase } from "./component/home/terminal";
import { LandingSections } from "./component/home/sections";
import { HeroTitle } from "./component/home/heroTitle";

export default function Home() {
  const { data: session, isPending } = authClient.useSession();
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const handleCopy = (cmd: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedCmd(cmd);
    setTimeout(() => setCopiedCmd(null), 1800);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-zinc-950 text-zinc-100 selection:bg-emerald-400 selection:text-zinc-950">
      <Navbar />

      <main className="relative overflow-hidden">
        {/* Subtle Architectural Grid */}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#27272a22_1px,transparent_1px),linear-gradient(to_bottom,#27272a22_1px,transparent_1px)] bg-[size:2.5rem_2.5rem] sm:bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_70%_50%_at_50%_0%,#000_70%,transparent_100%)]" />

        {/* Hero Section */}
        <section className="relative mx-auto max-w-5xl px-4 pt-12 text-center sm:px-6 sm:pt-24">
          {/* Status Pill */}
          <div className="mb-5 inline-flex max-w-full items-center justify-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3 py-1 font-mono text-[10px] leading-tight text-zinc-400 sm:mb-7 sm:px-3.5 sm:text-[11px]">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400 sm:h-2 sm:w-2" />
            <span className="truncate sm:whitespace-normal">
              Outbound Delivery • Local CLI Tunnel • MCP Server
            </span>
          </div>

          <HeroTitle />

          {/* Subtitle */}
          <p className="mx-auto mt-4 max-w-2xl px-1 text-sm leading-relaxed text-zinc-400 sm:mt-6 sm:px-0 sm:text-base">
            Reliable outbound webhook delivery with exponential retries, HMAC-SHA256 signing, and circuit breakers—paired with a local CLI tunnel, permanent request logs, and an MCP server for Cursor &amp; Claude.
          </p>

          {/* Hero CTA Group */}
          <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:mt-9 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
            {isPending ? (
              <div className="h-11 w-full animate-pulse rounded-xl bg-zinc-900 sm:w-40" />
            ) : session ? (
              <>
                <Link
                  href="/dashboard"
                  className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-6 py-3 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-300 sm:w-auto sm:text-sm"
                >
                  Open Dashboard
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>

                <Link
                  href="/docs"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/80 px-6 py-3 text-xs font-semibold text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800 sm:w-auto sm:text-sm"
                >
                  <BookOpen className="h-4 w-4 text-emerald-400" />
                  Documentation
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/sign-up"
                  className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-6 py-3 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-300 sm:w-auto sm:text-sm"
                >
                  Start Building Free
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>

                <Link
                  href="/docs"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/80 px-6 py-3 text-xs font-semibold text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800 sm:w-auto sm:text-sm"
                >
                  <BookOpen className="h-4 w-4 text-emerald-400" />
                  Read the Docs
                </Link>
              </>
            )}
          </div>

          {/* Quick Install Strip (SDK/CLI + MCP Server) */}
          <div className="mt-5 flex flex-col items-stretch justify-center gap-2 sm:mt-6 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5">
            <button
              type="button"
              onClick={() => handleCopy("npm i relaydock-node relaydock")}
              className="group inline-flex w-full items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/50 px-3.5 py-2 font-mono text-[11px] text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200 sm:w-auto sm:justify-center sm:py-1.5"
              title="Copy SDK & CLI install command"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Terminal className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span className="truncate">npm i relaydock-node relaydock</span>
              </span>
              {copiedCmd === "npm i relaydock-node relaydock" ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400 sm:h-3 sm:w-3" />
              ) : (
                <Copy className="h-3.5 w-3.5 shrink-0 opacity-60 transition-opacity group-hover:opacity-100 sm:h-3 sm:w-3 sm:opacity-50" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleCopy("npx relaydock-mcp")}
              className="group inline-flex w-full items-center justify-between gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-3.5 py-2 font-mono text-[11px] text-emerald-300/90 transition hover:border-emerald-500/40 hover:bg-emerald-500/10 sm:w-auto sm:justify-center sm:py-1.5"
              title="Copy MCP server command"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Cpu className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span className="truncate">npx relaydock-mcp</span>
              </span>
              {copiedCmd === "npx relaydock-mcp" ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400 sm:h-3 sm:w-3" />
              ) : (
                <Copy className="h-3.5 w-3.5 shrink-0 opacity-60 transition-opacity group-hover:opacity-100 sm:h-3 sm:w-3 sm:opacity-50" />
              )}
            </button>
          </div>

          {/* Terminal Preview Card */}
          <TerminalShowcase />
        </section>

        {/* Feature Bento, Architecture & Comparison */}
        <LandingSections />
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-6 text-center font-mono text-xs text-zinc-500 sm:py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <span className="leading-relaxed">
            RelayDock • Webhook Reliability, Local Tunnel &amp; MCP Engine
          </span>
          <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-6">
            <Link href="/docs" className="hover:text-zinc-300">
              Docs
            </Link>
            <Link href="/dashboard" className="hover:text-zinc-300">
              Dashboard
            </Link>
            <a
              href="https://github.com/Shreya657/relaydock"
              target="_blank"
              rel="noreferrer"
              className="hover:text-zinc-300"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}