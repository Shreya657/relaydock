"use client";

import { useProject } from "@/context/proj-context";
import { Activity, KeyRound, Webhook, ArrowUpRight } from "lucide-react";
import Link from "next/link";

export default function DashboardPage() {
  const { activeProject, loading } = useProject();

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center font-mono text-xs text-zinc-500">
        Loading project metadata...
      </div>
    );
  }

  return (
    <div className="space-y-6 font-mono">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Overview</h1>
          <p className="text-xs text-zinc-400">
            Control plane for {activeProject ? activeProject.name : "your workspace"}
          </p>
        </div>
      </div>

      {/* Quick Action Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          href="/api-keys"
          className="group rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 transition hover:border-zinc-700 hover:bg-zinc-900"
        >
          <div className="flex items-center justify-between">
            <KeyRound className="h-5 w-5 text-emerald-400" />
            <ArrowUpRight className="h-4 w-4 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
          <h3 className="mt-4 text-sm font-semibold">API Keys</h3>
          <p className="mt-1 text-xs text-zinc-400">Generate & revoke `rd_live_...` secrets</p>
        </Link>

        <Link
          href="/endpoints"
          className="group rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 transition hover:border-zinc-700 hover:bg-zinc-900"
        >
          <div className="flex items-center justify-between">
            <Webhook className="h-5 w-5 text-teal-400" />
            <ArrowUpRight className="h-4 w-4 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
          <h3 className="mt-4 text-sm font-semibold">Endpoints</h3>
          <p className="mt-1 text-xs text-zinc-400">Manage target URLs & HMAC secrets</p>
        </Link>

        <Link
          href="/events"
          className="group rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 transition hover:border-zinc-700 hover:bg-zinc-900"
        >
          <div className="flex items-center justify-between">
            <Activity className="h-5 w-5 text-cyan-400" />
            <ArrowUpRight className="h-4 w-4 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
          <h3 className="mt-4 text-sm font-semibold">Event Stream</h3>
          <p className="mt-1 text-xs text-zinc-400">Inspect delivery logs & trigger replays</p>
        </Link>
      </div>
    </div>
  );
}