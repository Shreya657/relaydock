"use client";

import { useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { ArrowRight, BookOpen, Check, Copy, Cpu, LogOut, Terminal } from "lucide-react";
import { Navbar } from "./component/home/navbar";
import { TerminalShowcase } from "./component/home/terminal";
import { LandingSections } from "./component/home/sections";
import { HeroTitle } from "./component/home/heroTitle";

export default function Home() {
  const { data: session, isPending } = authClient.useSession();
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const handleSignOut = async () => {
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          window.location.reload();
        },
      },
    });
  };

  const handleCopy = (cmd: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedCmd(cmd);
    setTimeout(() => setCopiedCmd(null), 1800);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 selection:bg-emerald-400 selection:text-zinc-950">
      <Navbar />

      <main className="relative overflow-hidden">
        {/* Subtle Architectural Grid */}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#27272a22_1px,transparent_1px),linear-gradient(to_bottom,#27272a22_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_70%_50%_at_50%_0%,#000_70%,transparent_100%)]" />

        {/* Hero Section */}
        <section className="relative mx-auto max-w-5xl px-6 pt-20 text-center sm:pt-24">
          {/* Status Pill */}
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3.5 py-1 font-mono text-[11px] text-zinc-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span>Outbound Delivery • Local CLI Tunnel • MCP Server</span>
          </div>

          <HeroTitle />

          {/* Subtitle */}
          <p className="mx-auto mt-6 max-w-2xl text-sm leading-relaxed text-zinc-400 sm:text-base">
            Reliable outbound webhook delivery with exponential retries, HMAC-SHA256 signing, and circuit breakers—paired with a local CLI tunnel, permanent request logs, and an MCP server for Cursor &amp; Claude.
          </p>

          {/* Hero CTA Group */}
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            {isPending ? (
              <div className="h-11 w-40 animate-pulse rounded-xl bg-zinc-900" />
            ) : session ? (
              <>
                <Link
                  href="/dashboard"
                  className="group inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-6 py-3 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-300 sm:text-sm"
                >
                  Open Dashboard
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>

                <Link
                  href="/docs"
                  className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/80 px-6 py-3 text-xs font-semibold text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800 sm:text-sm"
                >
                  <BookOpen className="h-4 w-4 text-emerald-400" />
                  Documentation
                </Link>

                <button
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-2 rounded-xl border border-zinc-800/80 bg-zinc-950 px-4 py-3 text-xs font-medium text-zinc-400 transition hover:border-red-900/50 hover:text-red-400 sm:text-sm"
                >
                  <LogOut className="h-4 w-4" />
                  Log Out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/sign-up"
                  className="group inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-6 py-3 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-300 sm:text-sm"
                >
                  Start Building Free
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>

                <Link
                  href="/docs"
                  className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/80 px-6 py-3 text-xs font-semibold text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800 sm:text-sm"
                >
                  <BookOpen className="h-4 w-4 text-emerald-400" />
                  Read the Docs
                </Link>
              </>
            )}
          </div>

          {/* Quick Install Strip (SDK/CLI + MCP Server) */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => handleCopy("npm i relaydock-node relaydock")}
              className="group inline-flex items-center gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/50 px-3.5 py-1.5 font-mono text-[11px] text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200"
              title="Copy SDK & CLI install command"
            >
              <Terminal className="h-3.5 w-3.5 text-emerald-400" />
              <span>npm i relaydock-node relaydock</span>
              {copiedCmd === "npm i relaydock-node relaydock" ? (
                <Check className="h-3 w-3 text-emerald-400" />
              ) : (
                <Copy className="h-3 w-3 opacity-50 transition-opacity group-hover:opacity-100" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleCopy("npx relaydock-mcp")}
              className="group inline-flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-3.5 py-1.5 font-mono text-[11px] text-emerald-300/90 transition hover:border-emerald-500/40 hover:bg-emerald-500/10"
              title="Copy MCP server command"
            >
              <Cpu className="h-3.5 w-3.5 text-emerald-400" />
              <span>npx relaydock-mcp</span>
              {copiedCmd === "npx relaydock-mcp" ? (
                <Check className="h-3 w-3 text-emerald-400" />
              ) : (
                <Copy className="h-3 w-3 opacity-50 transition-opacity group-hover:opacity-100" />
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
      <footer className="border-t border-zinc-900 py-8 text-center font-mono text-xs text-zinc-500">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
          <span>RelayDock • Webhook Reliability, Local Tunnel &amp; MCP Engine</span>
          <div className="flex items-center gap-6">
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