"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Radio,
  Plus,
  Copy,
  Check,
  RefreshCw,
  RotateCcw,
  Terminal,
  ChevronRight,
  ChevronLeft,
  Clock,
  Globe,
  AlertCircle,
  FolderKanban,
  Search,
  CheckCircle2,
  XCircle,
  Activity,
  ArrowUpRight,
} from "lucide-react";
import { useProject } from "@/context/proj-context";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
const PAGE_LIMIT = 9;

interface InboundSource {
  id: string;
  projectId: string;
  name: string;
  token: string;
  description?: string | null;
  createdAt: string;
  _count?: { events: number };
}

interface InboundAttempt {
  id: string;
  eventId: string;
  targetUrl?: string | null;
  statusCode?: number | null;
  durationMs?: number | null;
  errorMessage?: string | null;
  isReplay: boolean;
  createdAt: string;
}

interface InboundEvent {
  id: string;
  sourceId: string;
  method: string;
  headers: Record<string, string | string[]>;
  query?: Record<string, unknown> | null;
  rawBody: string;
  contentType?: string | null;
  sourceIp?: string | null;
  forwardedCount: number;
  lastStatusCode?: number | null;
  lastForwardedAt?: string | null;
  createdAt: string;
  attempts?: InboundAttempt[];
}

type StatusFilter = "ALL" | "SUCCESS" | "FAILED" | "PENDING";
type InspectorTab = "BODY" | "HEADERS" | "QUERY";

export default function InboundSourcesPage() {
  const { activeProject, loading: projectLoading } = useProject();

  const [sources, setSources] = useState<InboundSource[]>([]);
  const [selectedSource, setSelectedSource] = useState<InboundSource | null>(null);
  const [events, setEvents] = useState<InboundEvent[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<InboundEvent | null>(null);

  const [loadingSources, setLoadingSources] = useState(true);
  const [loadingEvents, setLoadingEvents] = useState(false);

  // Pagination state (9 per page)
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalEvents, setTotalEvents] = useState(0);

  // Filter & Inspector UI states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [activeTab, setActiveTab] = useState<InspectorTab>("BODY");

  // Create source form state
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [creating, setCreating] = useState(false);

  // Feedback & copy states
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [replayingId, setReplayingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const formatRelativeTime = (iso: string) => {
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 60) return `${diffSec}s ago`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    return `${Math.floor(diffHr / 24)}d ago`;
  };

  // Reset pagination when selected source changes
  useEffect(() => {
    setPage(1);
  }, [selectedSource?.id]);

  // 1. Fetch Inbound Sources whenever activeProject changes
  const fetchSources = useCallback(async () => {
    if (!activeProject) {
      setSources([]);
      setSelectedSource(null);
      setEvents([]);
      setSelectedEvent(null);
      setTotalPages(1);
      setTotalEvents(0);
      setLoadingSources(false);
      return;
    }

    setLoadingSources(true);
    setSelectedSource(null);
    setEvents([]);
    setSelectedEvent(null);
    setPage(1);

    try {
      const res = await fetch(`${API_URL}/v1/projects/${activeProject.id}/inbound-sources`, {
        credentials: "include",
      });
      const json = await res.json();
      if (json.success) {
        setSources(json.data || []);
        if (json.data?.length > 0) {
          setSelectedSource(json.data[0]);
        }
      }
    } catch (err) {
      console.error("Failed to fetch inbound sources", err);
    } finally {
      setLoadingSources(false);
    }
  }, [activeProject]);

  useEffect(() => {
    fetchSources();
  }, [fetchSources]);

  // 2. Fetch Paginated Captured Events (9 per page) for the selected source
  const fetchEvents = useCallback(async () => {
    if (!selectedSource) {
      setEvents([]);
      setSelectedEvent(null);
      setTotalPages(1);
      setTotalEvents(0);
      return;
    }

    setLoadingEvents(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_LIMIT),
      });

      const res = await fetch(
        `${API_URL}/v1/inbound-sources/${selectedSource.id}/events?${params.toString()}`,
        { credentials: "include" }
      );
      const json = await res.json();
      if (json.success) {
        const list: InboundEvent[] = json.data || [];
        setEvents(list);
        setTotalPages(json.pagination?.totalPages || 1);
        setTotalEvents(json.pagination?.total ?? list.length);

        if (list.length > 0) {
          setSelectedEvent((prev) =>
            prev && list.some((e) => e.id === prev.id)
              ? list.find((e) => e.id === prev.id)!
              : list[0]
          );
        } else {
          setSelectedEvent(null);
        }
      }
    } catch (err) {
      console.error("Failed to fetch inbound events", err);
    } finally {
      setLoadingEvents(false);
    }
  }, [selectedSource, page]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  // 3. Create new Inbound Source under activeProject
  const handleCreateSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !newName.trim()) return;

    setCreating(true);
    try {
      const res = await fetch(`${API_URL}/v1/projects/${activeProject.id}/inbound-sources`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: newName.trim(),
          description: newDesc.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setSources((prev) => [json.data, ...prev]);
        setSelectedSource(json.data);
        setNewName("");
        setNewDesc("");
        setShowCreate(false);
        showToast("success", "Permanent inbound webhook URL created.");
      } else {
        showToast("error", json.message || "Failed to create source");
      }
    } finally {
      setCreating(false);
    }
  };

  // 4. Replay a captured event down to the connected CLI
  const handleReplay = async (eventId: string) => {
    setReplayingId(eventId);
    try {
      const res = await fetch(`${API_URL}/v1/inbound/events/${eventId}/replay`, {
        method: "POST",
        credentials: "include",
      });
      const json = await res.json();
      if (res.ok && json.success) {
        showToast("success", json.message || "Replayed to connected CLI.");
        setTimeout(fetchEvents, 650);
      } else {
        showToast("error", json.message || json.error || "Replay failed");
      }
    } finally {
      setReplayingId(null);
    }
  };

  // Filtered log list for current page
  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (
        statusFilter === "SUCCESS" &&
        (!ev.lastStatusCode || ev.lastStatusCode < 200 || ev.lastStatusCode >= 300)
      ) {
        return false;
      }
      if (statusFilter === "FAILED" && (!ev.lastStatusCode || ev.lastStatusCode < 400)) {
        return false;
      }
      if (statusFilter === "PENDING" && ev.forwardedCount > 0) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inId = ev.id.toLowerCase().includes(q);
        const inBody = ev.rawBody.toLowerCase().includes(q);
        const inMethod = ev.method.toLowerCase().includes(q);
        return inId || inBody || inMethod;
      }
      return true;
    });
  }, [events, statusFilter, searchQuery]);

  const publicWebhookUrl = selectedSource ? `${API_URL}/in/${selectedSource.token}` : "";
  const cliCommand = selectedSource
    ? `relaydock listen --source ${selectedSource.token} --forward http://localhost:3000/api/webhooks --api-key <YOUR_API_KEY> --url ${API_URL}`
    : "";

  const formatJsonIfPossible = (raw: string) => {
    try {
      return JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      return raw || "(empty body)";
    }
  };

  const extractEventLabel = (rawBody: string) => {
    try {
      const parsed = JSON.parse(rawBody);
      return parsed.event || parsed.type || parsed.action || null;
    } catch {
      return null;
    }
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
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed inset-x-4 bottom-4 z-50 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium shadow-xl backdrop-blur-xs sm:inset-x-auto sm:bottom-5 sm:right-5 sm:max-w-md ${
            toast.type === "success"
              ? "border-emerald-500/30 bg-zinc-950/95 text-emerald-300"
              : "border-red-500/30 bg-zinc-950/95 text-red-300"
          }`}
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="min-w-0 break-words">{toast.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              Inbound Tunnels &amp; Request Logs
            </h1>
            {activeProject && (
              <span className="max-w-full truncate rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-400">
                {activeProject.name}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">
            Capture incoming provider webhooks in Postgres, stream to localhost via SSE, and replay on demand
          </p>
        </div>

        <Button
          size="sm"
          onClick={() => setShowCreate((v) => !v)}
          disabled={!activeProject}
          className="h-9 w-full shrink-0 justify-center gap-1.5 bg-emerald-500 text-xs font-semibold text-black hover:bg-emerald-400 sm:h-8 sm:w-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          New Inbound Source
        </Button>
      </div>

      {/* Create Source Form */}
      {showCreate && (
        <form
          onSubmit={handleCreateSource}
          className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/40 p-3.5 sm:p-4"
        >
          <div className="flex flex-col gap-1 border-b border-zinc-800/80 pb-2.5 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
              Create Permanent Inbound URL
            </h2>
            <span className="text-[11px] text-zinc-500">Generates static /in/src_... token</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-[11px] text-zinc-400">Source Name *</label>
              <Input
                type="text"
                required
                placeholder="e.g. Razorpay Local Dev"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="h-8 border-zinc-800 bg-zinc-950 text-xs text-zinc-100"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[11px] text-zinc-400">Description (Optional)</label>
              <Input
                type="text"
                placeholder="e.g. Payment callbacks for checkout testing"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="h-8 border-zinc-800 bg-zinc-950 text-xs text-zinc-100"
              />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowCreate(false)}
              className="h-8 w-full border-zinc-800 text-xs text-zinc-400 hover:text-zinc-200 sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={creating}
              className="h-8 w-full bg-emerald-500 text-xs font-semibold text-black hover:bg-emerald-400 sm:w-auto"
            >
              {creating ? "Creating..." : "Generate URL"}
            </Button>
          </div>
        </form>
      )}

      {/* Main Workspace */}
      {!activeProject ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 px-5 py-10 text-center sm:p-12">
          <FolderKanban className="mb-3 h-10 w-10 text-zinc-600" />
          <h3 className="text-sm font-semibold text-zinc-300">No Active Project</h3>
          <p className="mt-1 text-xs text-zinc-500">
            Select or create a project first to manage inbound webhook tunnels.
          </p>
        </div>
      ) : loadingSources ? (
        <div className="space-y-2.5">
          <div className="h-10 w-full max-w-xs animate-pulse rounded-xl border border-zinc-800 bg-zinc-900/40" />
          <div className="h-24 animate-pulse rounded-xl border border-zinc-800 bg-zinc-900/40" />
        </div>
      ) : sources.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 px-5 py-10 text-center sm:p-12">
          <Globe className="mb-3 h-10 w-10 text-zinc-600" />
          <h3 className="text-sm font-semibold text-zinc-300">No Inbound Sources Yet</h3>
          <p className="mt-1 max-w-md text-xs text-zinc-500">
            Create your first source for <span className="text-zinc-300">{activeProject.name}</span> to generate a permanent public webhook URL.
          </p>
        </div>
      ) : (
        <>
          {/* Source Selector Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:flex-wrap sm:pb-0 [&::-webkit-scrollbar]:hidden">
            {sources.map((src) => {
              const active = selectedSource?.id === src.id;
              return (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => setSelectedSource(src)}
                  className={`flex shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition ${
                    active
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                      : "border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      active ? "bg-emerald-400" : "bg-zinc-600"
                    }`}
                  />
                  <span className="max-w-[140px] truncate font-semibold sm:max-w-none">
                    {src.name}
                  </span>
                  <span className="rounded border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 text-[10px] text-zinc-400">
                    {src.token}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Source Connection Strip */}
          {selectedSource && (
            <div className="grid min-w-0 gap-3.5 rounded-xl border border-zinc-800 bg-zinc-900/40 p-3.5 sm:gap-4 sm:p-4 lg:grid-cols-2">
              <div className="min-w-0 space-y-1.5">
                <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  <Radio className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  1. Permanent Public Ingress URL
                </span>
                <div className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-emerald-400">
                  <span className="min-w-0 truncate">{publicWebhookUrl}</span>
                  <button
                    type="button"
                    onClick={() => copyText("url", publicWebhookUrl)}
                    className="shrink-0 rounded p-1 text-zinc-400 hover:bg-zinc-900 hover:text-white"
                    title="Copy Public URL"
                  >
                    {copiedKey === "url" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="min-w-0 space-y-1.5">
                <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  <Terminal className="h-3.5 w-3.5 shrink-0 text-zinc-300" />
                  2. Stream to Localhost via CLI
                </span>
                <div className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-300">
                  <span className="min-w-0 truncate">{cliCommand}</span>
                  <button
                    type="button"
                    onClick={() => copyText("cli", cliCommand)}
                    className="shrink-0 rounded p-1 text-zinc-400 hover:bg-zinc-900 hover:text-white"
                    title="Copy CLI Command"
                  >
                    {copiedKey === "cli" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Split-Pane Log Stream & Deep Inspector */}
          <div className="grid min-w-0 gap-4 lg:grid-cols-12">
            {/* Left: Paginated Request Log Stream (9 per page) */}
            <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40 lg:col-span-5">
              <div className="space-y-3 border-b border-zinc-800 bg-zinc-950/60 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Ingress Logs ({totalEvents})
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={fetchEvents}
                    disabled={loadingEvents}
                    className="h-7 shrink-0 gap-1.5 border-zinc-800 bg-zinc-900/60 px-2.5 text-[11px] text-zinc-300 hover:bg-zinc-800"
                  >
                    <RefreshCw className={`h-3 w-3 ${loadingEvents ? "animate-spin" : ""}`} />
                    Refresh
                  </Button>
                </div>

                {/* Search Input */}
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                  <Input
                    type="text"
                    placeholder="Filter page by payload or ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-8 border-zinc-800 bg-zinc-950 pl-9 text-xs text-zinc-200"
                  />
                </div>

                {/* Status Filter Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] sm:flex-wrap sm:pb-0 [&::-webkit-scrollbar]:hidden">
                  {(["ALL", "SUCCESS", "FAILED", "PENDING"] as StatusFilter[]).map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setStatusFilter(filter)}
                      className={`shrink-0 rounded-md px-2.5 py-1 text-[10px] font-semibold transition ${
                        statusFilter === filter
                          ? "bg-emerald-500 text-black"
                          : "border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {filter === "ALL"
                        ? "ALL"
                        : filter === "SUCCESS"
                        ? "2XX OK"
                        : filter === "FAILED"
                        ? "ERR"
                        : "CAPTURED"}
                    </button>
                  ))}
                </div>
              </div>

              {loadingEvents ? (
                <div className="space-y-2 p-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="h-14 animate-pulse rounded-lg border border-zinc-800 bg-zinc-900/60"
                    />
                  ))}
                </div>
              ) : filteredEvents.length === 0 ? (
                <div className="flex flex-1 items-center justify-center p-8 text-center text-xs text-zinc-500">
                  {events.length === 0
                    ? "No requests captured yet. Send a POST request to your public URL above."
                    : "No logs on this page match your filter."}
                </div>
              ) : (
                <div className="divide-y divide-zinc-800/60">
                  {filteredEvents.map((ev) => {
                    const isSelected = selectedEvent?.id === ev.id;
                    const eventLabel = extractEventLabel(ev.rawBody);
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setSelectedEvent(ev)}
                        className={`flex w-full items-center justify-between gap-2 px-3.5 py-3 text-left transition sm:px-4 ${
                          isSelected
                            ? "border-l-2 border-l-emerald-400 bg-emerald-500/10"
                            : "hover:bg-zinc-900/80"
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded border border-zinc-700 bg-zinc-950 px-1.5 py-0.5 text-[10px] font-bold text-zinc-200">
                              {ev.method}
                            </span>

                            {ev.lastStatusCode ? (
                              <span
                                className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                                  ev.lastStatusCode >= 200 && ev.lastStatusCode < 300
                                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                                    : "border-red-500/30 bg-red-500/10 text-red-400"
                                }`}
                              >
                                Local {ev.lastStatusCode}
                              </span>
                            ) : (
                              <span className="rounded border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 text-[10px] text-zinc-400">
                                Captured
                              </span>
                            )}

                            {eventLabel && (
                              <span className="max-w-[160px] truncate rounded border border-emerald-500/20 bg-emerald-500/5 px-1.5 py-0.5 text-[10px] text-emerald-300">
                                {eventLabel}
                              </span>
                            )}

                            {ev.forwardedCount > 0 && (
                              <span className="text-[10px] text-zinc-500">
                                ({ev.forwardedCount}x)
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3 shrink-0" />
                              {formatRelativeTime(ev.createdAt)}
                            </span>
                            <span>•</span>
                            <span>{new Date(ev.createdAt).toLocaleTimeString()}</span>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-zinc-600" />
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Pagination Footer (9 per page) */}
              <div className="mt-auto flex items-center justify-between gap-2 border-t border-zinc-800 bg-zinc-950/60 px-3.5 py-2.5 text-[11px] text-zinc-400">
                <span className="truncate">
                  Page <strong className="text-zinc-200">{page}</strong> of{" "}
                  <strong className="text-zinc-200">{totalPages}</strong>{" "}
                  <span className="text-zinc-500">({totalEvents})</span>
                </span>

                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1 || loadingEvents}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="h-7 gap-1 border-zinc-800 bg-zinc-900/60 px-2 text-[11px] text-zinc-300 hover:bg-zinc-800 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages || loadingEvents}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="h-7 gap-1 border-zinc-800 bg-zinc-900/60 px-2 text-[11px] text-zinc-300 hover:bg-zinc-800 disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Right: Deep Event & Delivery Log Inspector */}
            <div className="min-w-0 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40 lg:col-span-7">
              {!selectedEvent ? (
                <div className="flex h-full min-h-[260px] items-center justify-center p-6 text-center text-xs text-zinc-500 sm:min-h-[420px] sm:p-8">
                  Select a captured webhook on the left to inspect its delivery timeline, payload, and headers
                </div>
              ) : (
                <div className="min-w-0 divide-y divide-zinc-800">
                  {/* Top Metadata Bar */}
                  <div className="flex flex-col justify-between gap-3 bg-zinc-950/40 p-3.5 sm:flex-row sm:flex-wrap sm:items-start sm:p-4">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-xs font-bold text-zinc-100">
                          {selectedEvent.id}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText("evId", selectedEvent.id)}
                          className="shrink-0 text-zinc-500 hover:text-zinc-200"
                          title="Copy Event ID"
                        >
                          {copiedKey === "evId" ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-400">
                        <span>
                          Received:{" "}
                          <strong className="font-medium text-zinc-200">
                            {new Date(selectedEvent.createdAt).toLocaleString()}
                          </strong>
                        </span>
                        {selectedEvent.lastForwardedAt && (
                          <span>
                            Last Forwarded:{" "}
                            <strong className="font-medium text-emerald-400">
                              {new Date(selectedEvent.lastForwardedAt).toLocaleString()}
                            </strong>
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-zinc-500">
                        <span>IP: {selectedEvent.sourceIp || "Unknown"}</span>
                        <span>•</span>
                        <span className="break-all">{selectedEvent.contentType || "text/plain"}</span>
                        <span>•</span>
                        <span>{new Blob([selectedEvent.rawBody]).size} bytes</span>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleReplay(selectedEvent.id)}
                      disabled={replayingId === selectedEvent.id}
                      className="h-8 w-full shrink-0 justify-center gap-1.5 border-amber-500/30 bg-amber-500/10 text-xs font-semibold text-amber-400 hover:bg-amber-500/20 sm:w-auto"
                    >
                      <RotateCcw
                        className={`h-3.5 w-3.5 ${
                          replayingId === selectedEvent.id ? "animate-spin" : ""
                        }`}
                      />
                      Replay to CLI
                    </Button>
                  </div>

                  {/* Local Delivery & Replay Log Timeline */}
                  <div className="min-w-0 space-y-2.5 p-3.5 sm:p-4">
                    <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      <Activity className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      Local Forwarding History (
                      {selectedEvent.attempts?.length ?? selectedEvent.forwardedCount})
                    </span>

                    {selectedEvent.attempts && selectedEvent.attempts.length > 0 ? (
                      <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                        {selectedEvent.attempts.map((att, idx) => {
                          const ok =
                            att.statusCode !== null &&
                            att.statusCode !== undefined &&
                            att.statusCode >= 200 &&
                            att.statusCode < 300;
                          return (
                            <div
                              key={att.id}
                              className="flex flex-col justify-between gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs sm:flex-row sm:flex-wrap sm:items-center sm:gap-2"
                            >
                              <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
                                {ok ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                                ) : (
                                  <XCircle className="h-3.5 w-3.5 shrink-0 text-red-400" />
                                )}

                                <span className="text-[11px] text-zinc-500">
                                  #{selectedEvent.attempts!.length - idx}
                                </span>

                                <span
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                    ok
                                      ? "bg-emerald-500/10 text-emerald-400"
                                      : "bg-red-500/10 text-red-400"
                                  }`}
                                >
                                  {att.statusCode ?? "ERR"}
                                </span>

                                <span
                                  className={`rounded border px-1.5 py-0.5 text-[10px] ${
                                    att.isReplay
                                      ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                                      : "border-zinc-800 bg-zinc-900 text-zinc-300"
                                  }`}
                                >
                                  {att.isReplay ? "Replay" : "Live"}
                                </span>

                                {att.targetUrl && (
                                  <span className="inline-flex min-w-0 max-w-full items-center gap-1 text-[11px] text-zinc-400">
                                    <ArrowUpRight className="h-3 w-3 shrink-0 text-zinc-500" />
                                    <span className="truncate">{att.targetUrl}</span>
                                  </span>
                                )}

                                {att.errorMessage && (
                                  <span className="break-all text-[11px] text-red-400">
                                    ({att.errorMessage})
                                  </span>
                                )}
                              </div>

                              <div className="flex shrink-0 items-center justify-between gap-2 text-[11px] text-zinc-500 sm:justify-end">
                                {att.durationMs !== null && att.durationMs !== undefined && (
                                  <span className="text-zinc-400">{att.durationMs}ms</span>
                                )}
                                <span>{new Date(att.createdAt).toLocaleTimeString()}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="rounded-lg border border-dashed border-zinc-800 px-3 py-2.5 text-[11px] leading-relaxed text-zinc-500">
                        {selectedEvent.forwardedCount > 0
                          ? `Forwarded ${selectedEvent.forwardedCount} time(s) • Latest status: ${
                              selectedEvent.lastStatusCode ?? "Unknown"
                            }`
                          : "Not forwarded to localhost yet. Start `relaydock listen` and click Replay to CLI."}
                      </div>
                    )}
                  </div>

                  {/* Tabbed Payload / Headers / Query Inspector */}
                  <div className="min-w-0 space-y-3 p-3.5 sm:p-4">
                    <div className="flex flex-col gap-2 border-b border-zinc-800 pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] sm:pb-0 [&::-webkit-scrollbar]:hidden">
                        {(["BODY", "HEADERS", "QUERY"] as InspectorTab[]).map((tab) => (
                          <button
                            key={tab}
                            type="button"
                            onClick={() => setActiveTab(tab)}
                            className={`shrink-0 rounded-md px-2.5 py-1 text-[10px] font-semibold transition ${
                              activeTab === tab
                                ? "bg-emerald-500 text-black"
                                : "border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                            }`}
                          >
                            {tab === "BODY"
                              ? "RAW PAYLOAD"
                              : tab === "HEADERS"
                              ? `HEADERS (${Object.keys(selectedEvent.headers || {}).length})`
                              : `QUERY (${Object.keys(selectedEvent.query || {}).length})`}
                          </button>
                        ))}
                      </div>

                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          copyText(
                            "tabContent",
                            activeTab === "BODY"
                              ? selectedEvent.rawBody
                              : activeTab === "HEADERS"
                              ? JSON.stringify(selectedEvent.headers, null, 2)
                              : JSON.stringify(selectedEvent.query || {}, null, 2)
                          )
                        }
                        className="h-7 shrink-0 self-end gap-1.5 text-[11px] text-zinc-400 hover:text-white sm:self-auto"
                      >
                        {copiedKey === "tabContent" ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy
                          </>
                        )}
                      </Button>
                    </div>

                    {activeTab === "BODY" && (
                      <pre className="max-h-72 max-w-full overflow-auto rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 text-[11px] leading-relaxed text-emerald-300">
                        {formatJsonIfPossible(selectedEvent.rawBody)}
                      </pre>
                    )}

                    {activeTab === "HEADERS" && (
                      <pre className="max-h-72 max-w-full overflow-auto rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 text-[11px] leading-relaxed text-zinc-300">
                        {JSON.stringify(selectedEvent.headers, null, 2)}
                      </pre>
                    )}

                    {activeTab === "QUERY" && (
                      <pre className="max-h-72 max-w-full overflow-auto rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 text-[11px] leading-relaxed text-zinc-300">
                        {selectedEvent.query && Object.keys(selectedEvent.query).length > 0
                          ? JSON.stringify(selectedEvent.query, null, 2)
                          : "(no query parameters)"}
                      </pre>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}