"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Activity,
  KeyRound,
  Webhook,
  ArrowUpRight,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  FolderKanban,
  Gauge,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useProject } from "@/context/proj-context";

interface ProjectStats {
  counts: {
    endpoints: number;
    apiKeys: number;
    events: number;
    deliveries: number;
  };
  deliveries: {
    SUCCESS: number;
    FAILED: number;
    PENDING: number;
    PROCESSING: number;
    RETRYING: number;
  };
  successRate: number;
  recentEvents: Array<{
    id: string;
    eventType: string;
    createdAt: string;
    deliveries: Array<{ status: string }>;
  }>;
}

export default function DashboardPage() {
  const { activeProject, loading: projectLoading } = useProject();
  const [stats, setStats] = useState<ProjectStats | null>(null);
  const [loading, setLoading] = useState(true);

  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

  const fetchStats = useCallback(async () => {
    if (!activeProject) {
      setStats(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`${apiBase}/v1/projects/${activeProject.id}/stats`, {
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      if (res.ok) {
        const body = await res.json();
        setStats(body.data);
      }
    } catch (err) {
      console.error("Failed to fetch dashboard stats", err);
    } finally {
      setLoading(false);
    }
  }, [activeProject, apiBase]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  if (projectLoading) {
    return (
      <div className="flex h-64 items-center justify-center font-mono text-xs text-zinc-500">
        Loading project metadata...
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-5 font-mono sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Overview
          </h1>
          <p className="truncate text-xs text-zinc-400">
            Live telemetry for{" "}
            <span className="font-semibold text-emerald-400">
              {activeProject ? activeProject.name : "your workspace"}
            </span>
          </p>
        </div>

        {activeProject && (
          <Button
            variant="outline"
            size="sm"
            onClick={fetchStats}
            disabled={loading}
            className="h-9 w-full justify-center gap-1.5 border-zinc-800 text-xs sm:h-8 sm:w-auto"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh Metrics
          </Button>
        )}
      </div>

      {!activeProject ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 px-5 py-10 text-center sm:p-12">
          <FolderKanban className="mb-3 h-10 w-10 text-zinc-600" />
          <h3 className="text-sm font-semibold text-zinc-300">No Active Project</h3>
          <p className="mt-1 max-w-sm text-xs text-zinc-500">
            Create your first project to start ingesting webhook events and monitoring deliveries.
          </p>
          <Link href="/projects" className="mt-4 w-full sm:w-auto">
            <Button className="w-full bg-emerald-500 text-xs font-semibold text-black hover:bg-emerald-400 sm:w-auto">
              Go to Projects
            </Button>
          </Link>
        </div>
      ) : (
        <>
          {/* 4 Live KPI Cards */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 sm:p-5">
              <div className="flex items-center justify-between text-zinc-400">
                <span className="text-[11px] uppercase tracking-wider">Delivery Rate</span>
                <Gauge className="h-4 w-4 shrink-0 text-emerald-400" />
              </div>
              <div className="mt-2.5 text-2xl font-bold text-white sm:mt-3">
                {loading ? "—" : `${stats?.successRate ?? 100}%`}
              </div>
              <p className="mt-1 text-[11px] text-zinc-500">
                {stats?.deliveries.SUCCESS ?? 0} succeeded · {stats?.deliveries.FAILED ?? 0} failed
              </p>
            </div>

            <Link
              href="/events"
              className="group rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 transition hover:border-zinc-700 hover:bg-zinc-900 sm:p-5"
            >
              <div className="flex items-center justify-between text-zinc-400">
                <span className="text-[11px] uppercase tracking-wider">Total Events</span>
                <Activity className="h-4 w-4 shrink-0 text-cyan-400" />
              </div>
              <div className="mt-2.5 flex items-baseline justify-between sm:mt-3">
                <span className="text-2xl font-bold text-white">
                  {loading ? "—" : stats?.counts.events ?? 0}
                </span>
                <ArrowUpRight className="h-4 w-4 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <p className="mt-1 text-[11px] text-zinc-500">
                {stats?.counts.deliveries ?? 0} total fan-out deliveries
              </p>
            </Link>

            <Link
              href="/endpoints"
              className="group rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 transition hover:border-zinc-700 hover:bg-zinc-900 sm:p-5"
            >
              <div className="flex items-center justify-between text-zinc-400">
                <span className="text-[11px] uppercase tracking-wider">Endpoints</span>
                <Webhook className="h-4 w-4 shrink-0 text-teal-400" />
              </div>
              <div className="mt-2.5 flex items-baseline justify-between sm:mt-3">
                <span className="text-2xl font-bold text-white">
                  {loading ? "—" : stats?.counts.endpoints ?? 0}
                </span>
                <ArrowUpRight className="h-4 w-4 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <p className="mt-1 text-[11px] text-zinc-500">
                Registered webhook destinations
              </p>
            </Link>

            <Link
              href="/api-keys"
              className="group rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 transition hover:border-zinc-700 hover:bg-zinc-900 sm:p-5"
            >
              <div className="flex items-center justify-between text-zinc-400">
                <span className="text-[11px] uppercase tracking-wider">API Keys</span>
                <KeyRound className="h-4 w-4 shrink-0 text-emerald-400" />
              </div>
              <div className="mt-2.5 flex items-baseline justify-between sm:mt-3">
                <span className="text-2xl font-bold text-white">
                  {loading ? "—" : stats?.counts.apiKeys ?? 0}
                </span>
                <ArrowUpRight className="h-4 w-4 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <p className="mt-1 text-[11px] text-zinc-500">
                Active `rd_live_...` ingestion tokens
              </p>
            </Link>
          </div>

          {/* Queue Breakdown + Recent Events Split */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Queue Status Breakdown */}
            <div className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5 lg:col-span-5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Delivery Queue Breakdown
              </h2>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    Succeeded
                  </span>
                  <span className="font-bold text-white">
                    {stats?.deliveries.SUCCESS ?? 0}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-amber-400">
                    <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                    Retrying
                  </span>
                  <span className="font-bold text-white">
                    {stats?.deliveries.RETRYING ?? 0}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-zinc-300">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    Pending / Processing
                  </span>
                  <span className="font-bold text-white">
                    {(stats?.deliveries.PENDING ?? 0) +
                      (stats?.deliveries.PROCESSING ?? 0)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-red-400">
                    <XCircle className="h-3.5 w-3.5 shrink-0" />
                    Failed (Exhausted)
                  </span>
                  <span className="font-bold text-white">
                    {stats?.deliveries.FAILED ?? 0}
                  </span>
                </div>
              </div>
            </div>

            {/* Recent Events Feed */}
            <div className="min-w-0 space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5 lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Recent Events
                </h2>
                <Link
                  href="/events"
                  className="shrink-0 text-[11px] text-emerald-400 hover:underline"
                >
                  View Full Stream →
                </Link>
              </div>

              {!stats || stats.recentEvents.length === 0 ? (
                <p className="py-6 text-center text-xs text-zinc-500">
                  No events ingested yet for this project.
                </p>
              ) : (
                <div className="divide-y divide-zinc-800/60">
                  {stats.recentEvents.map((evt) => {
                    const failed = evt.deliveries.some((d) => d.status === "FAILED");
                    const succeeded =
                      evt.deliveries.length > 0 &&
                      evt.deliveries.every((d) => d.status === "SUCCESS");

                    return (
                      <Link
                        key={evt.id}
                        href="/events"
                        className="flex flex-col gap-1.5 rounded px-2 py-2.5 text-xs transition hover:bg-zinc-900/60 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                      >
                        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
                          <span className="max-w-[160px] shrink-0 truncate rounded border border-cyan-500/20 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-semibold text-cyan-300 sm:max-w-none">
                            {evt.eventType}
                          </span>
                          <code className="min-w-0 truncate text-[11px] text-zinc-500">
                            {evt.id}
                          </code>
                        </div>

                        <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                          <span
                            className={`text-[10px] font-semibold ${
                              failed
                                ? "text-red-400"
                                : succeeded
                                ? "text-emerald-400"
                                : "text-zinc-400"
                            }`}
                          >
                            {evt.deliveries.length === 0
                              ? "No endpoints"
                              : failed
                              ? "Failed"
                              : succeeded
                              ? "Delivered"
                              : "In Progress"}
                          </span>
                          <span className="text-[10px] text-zinc-500">
                            {new Date(evt.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}