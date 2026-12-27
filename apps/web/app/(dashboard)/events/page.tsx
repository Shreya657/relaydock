"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Activity,
  Search,
  RefreshCw,
  FolderKanban,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  X,
  Copy,
  Check,
  Webhook,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Loader2,
  Send,
} from "lucide-react";
import { useProject } from "@/context/proj-context";
import { EndpointOption, SendTestEventModal } from "@/app/component/modal/sendTest";
import { BulkReplayModal } from "@/app/component/modal/bulkReplay";
import { CopilotDiagnoseCard } from "@/app/component/copilotDiagnosed";

type DeliveryStatus = "PENDING" | "PROCESSING" | "SUCCESS" | "RETRYING" | "FAILED";

interface AttemptSummary {
  statusCode: number | null;
  latencyMs: number | null;
}

interface DeliverySummary {
  id: string;
  status: DeliveryStatus;
  attemptsCount: number;
  maxAttempts: number;
  nextAttemptAt: string;
  updatedAt: string;
  endpoint: {
    id: string;
    name: string;
    url: string;
  };
  attempts: AttemptSummary[];
}

interface EventListItem {
  id: string;
  eventType: string;
  projectId: string;
  createdAt: string;
  deliveries: DeliverySummary[];
}

interface AttemptDetail {
  id: string;
  attemptNo: number;
  statusCode: number | null;
  responseBody: string | null;
  headers: Record<string, any> | null;
  error: string | null;
  latencyMs: number | null;
  createdAt: string;
}

interface DeliveryDetail {
  id: string;
  status: DeliveryStatus;
  attemptsCount: number;
  maxAttempts: number;
  nextAttemptAt: string;
  createdAt: string;
  updatedAt: string;
  endpoint: {
    id: string;
    name: string;
    url: string;
    isDisabled: boolean;
  };
  attempts: AttemptDetail[];
}

interface EventDetail {
  id: string;
  eventType: string;
  payload: Record<string, any>;
  projectId: string;
  createdAt: string;
  deliveries: DeliveryDetail[];
}

const STATUS_FILTERS: Array<"ALL" | DeliveryStatus> = [
  "ALL",
  "SUCCESS",
  "PENDING",
  "PROCESSING",
  "RETRYING",
  "FAILED",
];

const PAGE_LIMIT = 15;

export default function EventsPage() {
  const { activeProject, loading: projectLoading } = useProject();
  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

  // Stream & Pagination State
  const [events, setEvents] = useState<EventListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchEventType, setSearchEventType] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | DeliveryStatus>("ALL");
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalEvents, setTotalEvents] = useState(0);

  // Slide-Over Inspector State
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [inspectedEvent, setInspectedEvent] = useState<EventDetail | null>(null);
  const [inspectorLoading, setInspectorLoading] = useState(false);
  const [replayingDeliveryId, setReplayingDeliveryId] = useState<string | null>(null);
  const [expandedAttempts, setExpandedAttempts] = useState<Record<string, boolean>>({});
  const [copiedPayload, setCopiedPayload] = useState(false);

  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [endpoints, setEndpoints] = useState<EndpointOption[]>([]);
  const [isBulkReplayOpen, setIsBulkReplayOpen] = useState(false);

  // Reset to page 1 when project or filters change
  useEffect(() => {
    setPage(1);
  }, [activeProject?.id, searchEventType, statusFilter]);

  useEffect(() => {
    if (!activeProject) {
      setEndpoints([]);
      return;
    }
    fetch(`${apiBase}/v1/projects/${activeProject.id}/endpoints`, {
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        if (body?.data) setEndpoints(body.data);
      })
      .catch(() => {});
  }, [activeProject, apiBase]);

  // Fetch Event Stream
  const fetchEvents = useCallback(
    async (silent = false) => {
      if (!activeProject) {
        setEvents([]);
        setTotalPages(1);
        setTotalEvents(0);
        setLoading(false);
        return;
      }

      try {
        if (!silent) setLoading(true);
        const params = new URLSearchParams();
        params.set("page", String(page));
        params.set("limit", String(PAGE_LIMIT));
        if (searchEventType.trim()) params.set("eventType", searchEventType.trim());
        if (statusFilter !== "ALL") params.set("status", statusFilter);

        const res = await fetch(
          `${apiBase}/v1/projects/${activeProject.id}/events?${params.toString()}`,
          {
            headers: { "Content-Type": "application/json" },
            credentials: "include",
          }
        );

        if (res.ok) {
          const body = await res.json();
          setEvents(body.data || []);
          setTotalPages(body.pagination?.totalPages || 1);
          setTotalEvents(body.pagination?.total ?? (body.data?.length || 0));
        }
      } catch (err) {
        console.error("Failed to fetch events", err);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [activeProject, apiBase, page, searchEventType, statusFilter]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEvents();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchEvents]);

  // Fetch Single Event + Deliveries + Attempts for Inspector
  const fetchEventDetail = useCallback(
    async (eventId: string, silent = false) => {
      if (!activeProject) return;
      try {
        if (!silent) setInspectorLoading(true);
        const res = await fetch(
          `${apiBase}/v1/projects/${activeProject.id}/events/${eventId}`,
          {
            headers: { "Content-Type": "application/json" },
            credentials: "include",
          }
        );
        if (res.ok) {
          const body = await res.json();
          setInspectedEvent(body.data);
        }
      } catch (err) {
        console.error("Failed to inspect event", err);
      } finally {
        if (!silent) setInspectorLoading(false);
      }
    },
    [activeProject, apiBase]
  );

  // Optional 5s Live Polling
  useEffect(() => {
    if (!autoRefresh || !activeProject) return;
    const interval = setInterval(() => {
      fetchEvents(true);
      if (selectedEventId) {
        fetchEventDetail(selectedEventId, true);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [autoRefresh, activeProject, fetchEvents, selectedEventId, fetchEventDetail]);

  const openInspector = (eventId: string) => {
    setSelectedEventId(eventId);
    setInspectedEvent(null);
    setExpandedAttempts({});
    fetchEventDetail(eventId);
  };

  const closeInspector = () => {
    setSelectedEventId(null);
    setInspectedEvent(null);
  };

  // Manual Replay Handler
  const handleReplayDelivery = async (deliveryId: string) => {
    if (!selectedEventId) return;
    try {
      setReplayingDeliveryId(deliveryId);
      const res = await fetch(`${apiBase}/v1/deliveries/${deliveryId}/replay`, {
        method: "POST",
        credentials: "include",
      });

      if (res.ok) {
        await Promise.all([
          fetchEventDetail(selectedEventId, true),
          fetchEvents(true),
        ]);
      }
    } catch (err) {
      console.error("Failed to replay delivery", err);
    } finally {
      setReplayingDeliveryId(null);
    }
  };

  const copyPayload = () => {
    if (!inspectedEvent) return;
    navigator.clipboard.writeText(JSON.stringify(inspectedEvent.payload, null, 2));
    setCopiedPayload(true);
    setTimeout(() => setCopiedPayload(false), 2000);
  };

  const toggleAttemptExpand = (attemptId: string) => {
    setExpandedAttempts((prev) => ({ ...prev, [attemptId]: !prev[attemptId] }));
  };

  // Status Badge Helper
  const renderStatusBadge = (status: DeliveryStatus) => {
    switch (status) {
      case "SUCCESS":
        return (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
            <CheckCircle2 className="h-3 w-3" />
            SUCCESS
          </span>
        );
      case "FAILED":
        return (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[10px] font-medium text-red-400">
            <XCircle className="h-3 w-3" />
            FAILED
          </span>
        );
      case "RETRYING":
        return (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-400">
            <RotateCcw className="h-3 w-3" />
            RETRYING
          </span>
        );
      case "PROCESSING":
        return (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-400">
            <Loader2 className="h-3 w-3 animate-spin" />
            PROCESSING
          </span>
        );
      default:
        return (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-zinc-700 bg-zinc-800/80 px-2 py-0.5 text-[10px] font-medium text-zinc-300">
            <Clock className="h-3 w-3" />
            PENDING
          </span>
        );
    }
  };

  // Aggregate Delivery Summary Pill for Stream Row
  const renderEventDeliverySummary = (deliveries: DeliverySummary[]) => {
    if (deliveries.length === 0) {
      return (
        <span className="inline-block rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-[10px] text-zinc-500">
          No matching endpoints
        </span>
      );
    }

    const successCount = deliveries.filter((d) => d.status === "SUCCESS").length;
    const failedCount = deliveries.filter((d) => d.status === "FAILED").length;
    const retryingCount = deliveries.filter((d) => d.status === "RETRYING").length;

    if (failedCount > 0) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-0.5 text-[10px] text-red-400">
          <XCircle className="h-3 w-3 shrink-0" />
          <span>
            {successCount}/{deliveries.length} delivered · {failedCount} failed
          </span>
        </span>
      );
    }

    if (retryingCount > 0) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] text-amber-400">
          <RotateCcw className="h-3 w-3 shrink-0" />
          <span>
            {successCount}/{deliveries.length} delivered · {retryingCount} retrying
          </span>
        </span>
      );
    }

    if (successCount === deliveries.length) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] text-emerald-400">
          <CheckCircle2 className="h-3 w-3 shrink-0" />
          <span>
            {successCount}/{deliveries.length} delivered
          </span>
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-800/80 px-2.5 py-0.5 text-[10px] text-zinc-300">
        <Clock className="h-3 w-3 shrink-0" />
        <span>
          {successCount}/{deliveries.length} queued
        </span>
      </span>
    );
  };

  if (projectLoading) {
    return (
      <div className="flex h-64 items-center justify-center font-mono text-xs text-zinc-500">
        Loading project workspace...
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-5 font-mono sm:space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Events &amp; Delivery Logs
          </h1>
          <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">
            Inspect webhook payloads, HTTP attempt logs, and replay failed deliveries for{" "}
            {activeProject ? activeProject.name : "your workspace"}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <Button
            size="sm"
            onClick={() => setIsTestModalOpen(true)}
            disabled={!activeProject}
            className="h-8 justify-center gap-1.5 bg-emerald-500 text-xs font-semibold text-black hover:bg-emerald-400"
          >
            <Send className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Send Test Event</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsBulkReplayOpen(true)}
            disabled={!activeProject}
            className="h-8 justify-center gap-1.5 border-amber-500/30 bg-amber-500/10 text-xs font-semibold text-amber-400 hover:bg-amber-500/20 sm:gap-2"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Replay Failed</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`h-8 justify-center gap-1.5 text-xs ${
              autoRefresh
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                : "border-zinc-800 text-zinc-400"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                autoRefresh ? "animate-pulse bg-emerald-400" : "bg-zinc-600"
              }`}
            />
            <span className="truncate">{autoRefresh ? "Live (5s)" : "Auto-Refresh Off"}</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchEvents()}
            disabled={!activeProject || loading}
            className="h-8 justify-center gap-1.5 border-zinc-800 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {/* Filter & Search Controls */}
      {activeProject && (
        <div className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-900/40 p-3.5 sm:p-4 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <Input
              type="text"
              placeholder="Filter by eventType (e.g. user.created)"
              value={searchEventType}
              onChange={(e) => setSearchEventType(e.target.value)}
              className="h-8 border-zinc-800 bg-zinc-950 pl-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:flex-wrap sm:pb-0 [&::-webkit-scrollbar]:hidden">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`shrink-0 rounded-md px-2.5 py-1 text-[10px] font-semibold transition ${
                  statusFilter === st
                    ? "bg-emerald-500 text-black"
                    : "border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Content */}
      {!activeProject ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 px-5 py-10 text-center sm:p-12">
          <FolderKanban className="mb-3 h-10 w-10 text-zinc-600" />
          <h3 className="text-sm font-semibold text-zinc-300">No Active Project</h3>
          <p className="mt-1 text-xs text-zinc-500">
            Select or create a project first to inspect incoming webhook events.
          </p>
        </div>
      ) : loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-20 animate-pulse rounded-xl border border-zinc-800 bg-zinc-900/40 md:h-14"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 px-5 py-10 text-center sm:p-12">
          <Activity className="mb-3 h-10 w-10 text-zinc-600" />
          <h3 className="text-sm font-semibold text-zinc-300">No Events Found</h3>
          <p className="mt-1 max-w-md text-xs text-zinc-500">
            Send a <code className="text-emerald-400">POST /v1/events</code> request using your project API key to see real-time webhook ingestion and delivery logs here.
          </p>
        </div>
      ) : (
        /* Event Stream Table (Desktop md+) / Cards (Mobile <md) + Pagination Footer */
        <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
          {/* Desktop Table Header */}
          <div className="hidden grid-cols-12 border-b border-zinc-800 bg-zinc-950/60 px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 md:grid">
            <div className="col-span-4">Event Type</div>
            <div className="col-span-3">Event ID</div>
            <div className="col-span-3">Delivery Status</div>
            <div className="col-span-2 text-right">Ingested At</div>
          </div>

          <div className="divide-y divide-zinc-800/60">
            {events.map((evt) => {
              const isSelected = selectedEventId === evt.id;
              return (
                <button
                  key={evt.id}
                  type="button"
                  onClick={() => openInspector(evt.id)}
                  className={`flex w-full flex-col gap-2.5 p-4 text-left text-xs transition md:grid md:grid-cols-12 md:items-center md:gap-0 md:px-4 md:py-3.5 ${
                    isSelected ? "bg-emerald-500/10" : "hover:bg-zinc-900/80"
                  }`}
                >
                  {/* Event Type + Mobile Chevron */}
                  <div className="flex w-full min-w-0 items-center justify-between gap-2 md:col-span-4 md:pr-2">
                    <span className="max-w-full truncate rounded border border-cyan-500/20 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-semibold text-cyan-300">
                      {evt.eventType}
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-zinc-600 md:hidden" />
                  </div>

                  {/* Event ID */}
                  <div className="w-full min-w-0 md:col-span-3 md:pr-2">
                    <code className="block truncate text-[11px] text-zinc-400">
                      {evt.id}
                    </code>
                  </div>

                  {/* Delivery Health Summary & Timestamp */}
                  <div className="flex w-full flex-wrap items-center justify-between gap-2 md:col-span-5 md:grid md:grid-cols-5 md:items-center">
                    <div className="md:col-span-3">
                      {renderEventDeliverySummary(evt.deliveries)}
                    </div>

                    <div className="flex items-center justify-end gap-2 text-[11px] text-zinc-400 md:col-span-2">
                      <span className="whitespace-nowrap">
                        {new Date(evt.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </span>
                      <ChevronRight className="hidden h-4 w-4 shrink-0 text-zinc-600 md:block" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Pagination Controls */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-zinc-800 bg-zinc-950/60 px-4 py-3 text-xs text-zinc-400 sm:flex-row">
            <span className="text-center sm:text-left">
              Page <strong className="text-zinc-200">{page}</strong> of{" "}
              <strong className="text-zinc-200">{totalPages}</strong>{" "}
              <span className="text-zinc-500">({totalEvents} total events)</span>
            </span>

            <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-8 flex-1 gap-1 border-zinc-800 bg-zinc-900/60 px-2.5 text-[11px] text-zinc-300 hover:bg-zinc-800 disabled:opacity-40 sm:h-7 sm:flex-initial"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </Button>

              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-8 flex-1 gap-1 border-zinc-800 bg-zinc-900/60 px-2.5 text-[11px] text-zinc-300 hover:bg-zinc-800 disabled:opacity-40 sm:h-7 sm:flex-initial"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over Event & Delivery Inspector Drawer */}
      {selectedEventId && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs">
          <div className="flex h-dvh w-full max-w-2xl flex-col border-l border-zinc-800 bg-zinc-950 shadow-2xl">
            {/* Drawer Header */}
            <div className="flex items-start justify-between gap-3 border-b border-zinc-800 px-4 py-3.5 sm:items-center sm:px-6 sm:py-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    Event Inspector
                  </span>
                  {inspectedEvent && (
                    <span className="max-w-full truncate rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-semibold text-cyan-300">
                      {inspectedEvent.eventType}
                    </span>
                  )}
                </div>
                <p className="mt-1 truncate font-mono text-xs text-zinc-400">
                  ID: {selectedEventId}
                </p>
              </div>

              <button
                type="button"
                onClick={closeInspector}
                aria-label="Close event inspector"
                className="shrink-0 rounded-lg border border-zinc-800 p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="min-w-0 flex-1 space-y-5 overflow-y-auto p-4 sm:space-y-6 sm:p-6">
              {inspectorLoading || !inspectedEvent ? (
                <div className="flex h-48 items-center justify-center text-xs text-zinc-500">
                  Loading event payload &amp; attempt logs...
                </div>
              ) : (
                <>
                  {/* Metadata Grid */}
                  <div className="grid grid-cols-1 gap-3 rounded-xl border border-zinc-800 bg-zinc-900/40 p-3.5 text-xs sm:grid-cols-2 sm:p-4">
                    <div>
                      <span className="text-[10px] uppercase text-zinc-500">
                        Ingested Timestamp
                      </span>
                      <p className="mt-0.5 text-zinc-200">
                        {new Date(inspectedEvent.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase text-zinc-500">
                        Matched Endpoints
                      </span>
                      <p className="mt-0.5 text-zinc-200">
                        {inspectedEvent.deliveries.length} destination(s)
                      </p>
                    </div>
                  </div>

                  {/* JSON Payload Viewer */}
                  <div className="min-w-0 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                        Event Payload
                      </h3>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={copyPayload}
                        className="h-7 shrink-0 gap-1.5 text-[11px] text-zinc-400 hover:text-white"
                      >
                        {copiedPayload ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy JSON
                          </>
                        )}
                      </Button>
                    </div>

                    <pre className="max-h-64 max-w-full overflow-auto rounded-xl border border-zinc-800 bg-zinc-900/80 p-3.5 font-mono text-[11px] leading-relaxed text-emerald-300 sm:p-4">
                      {JSON.stringify(inspectedEvent.payload, null, 2)}
                    </pre>
                  </div>

                  {/* Deliveries & Attempt History */}
                  <div className="min-w-0 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Endpoint Deliveries ({inspectedEvent.deliveries.length})
                    </h3>

                    {inspectedEvent.deliveries.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-zinc-800 p-6 text-center text-xs text-zinc-500">
                        No active endpoints subscribed to{" "}
                        <code className="text-zinc-300">{inspectedEvent.eventType}</code>{" "}
                        when this event was ingested.
                      </div>
                    ) : (
                      <div className="space-y-3.5 sm:space-y-4">
                        {inspectedEvent.deliveries.map((delivery) => (
                          <div
                            key={delivery.id}
                            className="min-w-0 space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/40 p-3.5 sm:p-4"
                          >
                            {/* Delivery Header + Replay Button */}
                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <Webhook className="h-3.5 w-3.5 shrink-0 text-teal-400" />
                                  <span className="truncate text-xs font-bold text-white">
                                    {delivery.endpoint.name}
                                  </span>
                                  {renderStatusBadge(delivery.status)}
                                </div>
                                <code className="block break-all text-[11px] text-zinc-400">
                                  {delivery.endpoint.url}
                                </code>
                                <div className="break-all text-[10px] text-zinc-500">
                                  Attempts: {delivery.attemptsCount} / {delivery.maxAttempts} · Delivery ID: {delivery.id}
                                </div>
                              </div>

                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleReplayDelivery(delivery.id)}
                                disabled={replayingDeliveryId === delivery.id}
                                className="h-8 w-full shrink-0 justify-center gap-1.5 border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-400 hover:bg-emerald-500/20 sm:w-auto"
                              >
                                <RotateCcw
                                  className={`h-3.5 w-3.5 ${
                                    replayingDeliveryId === delivery.id
                                      ? "animate-spin"
                                      : ""
                                  }`}
                                />
                                {replayingDeliveryId === delivery.id
                                  ? "Re-queuing..."
                                  : "Replay"}
                              </Button>
                            </div>

                            {/* AI Incident Copilot (renders only when status === "FAILED") */}
                            <CopilotDiagnoseCard
                              deliveryId={delivery.id}
                              status={delivery.status}
                              apiBaseUrl={apiBase}
                              onActionComplete={async () => {
                                await Promise.all([
                                  fetchEventDetail(selectedEventId, true),
                                  fetchEvents(true),
                                ]);
                              }}
                            />


                            {/* Attempt Logs List */}
                            <div className="space-y-2 border-t border-zinc-800/80 pt-3">
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                                HTTP Attempt Logs ({delivery.attempts.length})
                              </span>

                              {delivery.attempts.length === 0 ? (
                                <p className="text-[11px] italic text-zinc-500">
                                  Waiting for worker pickup (next attempt scheduled for{" "}
                                  {new Date(delivery.nextAttemptAt).toLocaleTimeString()})
                                </p>
                              ) : (
                                <div className="space-y-2">
                                  {delivery.attempts.map((attempt) => {
                                    const isExpanded =
                                      expandedAttempts[attempt.id] || false;
                                    const isHttpOk =
                                      attempt.statusCode !== null &&
                                      attempt.statusCode >= 200 &&
                                      attempt.statusCode < 300;

                                    return (
                                      <div
                                        key={attempt.id}
                                        className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950"
                                      >
                                        <button
                                          type="button"
                                          onClick={() =>
                                            toggleAttemptExpand(attempt.id)
                                          }
                                          className="flex w-full items-center justify-between gap-2 px-3 py-2 text-[11px] hover:bg-zinc-900/70"
                                        >
                                          <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2.5">
                                            <span className="text-zinc-500">
                                              #{attempt.attemptNo}
                                            </span>
                                            {attempt.statusCode ? (
                                              <span
                                                className={`rounded px-1.5 py-0.5 font-bold ${
                                                  isHttpOk
                                                    ? "bg-emerald-500/10 text-emerald-400"
                                                    : "bg-red-500/10 text-red-400"
                                                }`}
                                              >
                                                HTTP {attempt.statusCode}
                                              </span>
                                            ) : (
                                              <span className="rounded bg-red-500/10 px-1.5 py-0.5 font-bold text-red-400">
                                                NETWORK ERROR
                                              </span>
                                            )}
                                            {attempt.latencyMs !== null && (
                                              <span className="text-zinc-500">
                                                {attempt.latencyMs}ms
                                              </span>
                                            )}
                                          </div>

                                          <div className="flex shrink-0 items-center gap-1.5 text-zinc-500 sm:gap-2">
                                            <span className="whitespace-nowrap">
                                              {new Date(
                                                attempt.createdAt
                                              ).toLocaleTimeString()}
                                            </span>
                                            {isExpanded ? (
                                              <ChevronUp className="h-3.5 w-3.5" />
                                            ) : (
                                              <ChevronDown className="h-3.5 w-3.5" />
                                            )}
                                          </div>
                                        </button>

                                        {isExpanded && (
                                          <div className="space-y-2.5 border-t border-zinc-800 p-3 text-[11px]">
                                            {attempt.error && (
                                              <div className="flex items-start gap-2 rounded border border-red-900/50 bg-red-950/30 p-2 text-red-400">
                                                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                                <span className="break-all">
                                                  {attempt.error}
                                                </span>
                                              </div>
                                            )}

                                            {attempt.headers && (
                                              <div>
                                                <span className="text-[10px] uppercase text-zinc-500">
                                                  Request Headers
                                                </span>
                                                <pre className="mt-1 max-h-28 max-w-full overflow-auto rounded bg-zinc-900 p-2 text-[10px] text-zinc-300">
                                                  {JSON.stringify(
                                                    attempt.headers,
                                                    null,
                                                    2
                                                  )}
                                                </pre>
                                              </div>
                                            )}

                                            <div>
                                              <span className="text-[10px] uppercase text-zinc-500">
                                                Response Body
                                              </span>
                                              <pre className="mt-1 max-h-32 max-w-full overflow-auto whitespace-pre-wrap break-all rounded bg-zinc-900 p-2 text-[10px] text-zinc-300">
                                                {attempt.responseBody ||
                                                  "(Empty response body)"}
                                              </pre>
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {activeProject && (
        <SendTestEventModal
          open={isTestModalOpen}
          onOpenChange={setIsTestModalOpen}
          projectId={activeProject.id}
          endpoints={endpoints}
          onSuccess={() => {
            setPage(1);
            fetchEvents();
          }}
        />
      )}

      {activeProject && (
        <BulkReplayModal
          open={isBulkReplayOpen}
          onOpenChange={setIsBulkReplayOpen}
          projectId={activeProject.id}
          endpoints={endpoints}
          onSuccess={() => fetchEvents()}
        />
      )}
    </div>
  );
}