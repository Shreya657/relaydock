"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  Radio,
  Plus,
  Copy,
  Check,
  RefreshCw,
  RotateCcw,
  Terminal,
  ChevronRight,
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

  // 1. Fetch Inbound Sources whenever activeProject changes
  const fetchSources = useCallback(async () => {
    if (!activeProject) {
      setSources([]);
      setSelectedSource(null);
      setEvents([]);
      setSelectedEvent(null);
      setLoadingSources(false);
      return;
    }

    setLoadingSources(true);
    setSelectedSource(null);
    setEvents([]);
    setSelectedEvent(null);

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

  // 2. Fetch Captured Events for the selected source
  const fetchEvents = useCallback(async () => {
    if (!selectedSource) {
      setEvents([]);
      setSelectedEvent(null);
      return;
    }

    setLoadingEvents(true);
    try {
      const res = await fetch(`${API_URL}/v1/inbound-sources/${selectedSource.id}/events`, {
        credentials: "include",
      });
      const json = await res.json();
      if (json.success) {
        const list: InboundEvent[] = json.data || [];
        setEvents(list);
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
  }, [selectedSource]);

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
        showToast("success", "Permanent inbound webhook URL created!");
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
        showToast("success", json.message || "Replayed to connected CLI!");
        setTimeout(fetchEvents, 650);
      } else {
        showToast("error", json.message || json.error || "Replay failed");
      }
    } finally {
      setReplayingId(null);
    }
  };

  // Filtered log list
  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (statusFilter === "SUCCESS" && (!ev.lastStatusCode || ev.lastStatusCode < 200 || ev.lastStatusCode >= 300)) {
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
    ? `relaydock listen --source ${selectedSource.token} --forward http://localhost:3000/api/webhooks --api-key <YOUR_API_KEY>`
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

  if (!projectLoading && !activeProject) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center p-6 text-center text-zinc-400">
        <FolderKanban className="h-8 w-8 text-zinc-500" />
        <p className="mt-2 text-sm font-medium text-zinc-200">No Project Selected</p>
        <p className="mt-1 text-xs text-zinc-500">
          Select or create a project from the navigation bar to manage inbound tunnels.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 text-zinc-100">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border px-4 py-3 text-xs font-medium shadow-xl ${
            toast.type === "success"
              ? "border-emerald-500/30 bg-emerald-950/90 text-emerald-200"
              : "border-red-500/30 bg-red-950/90 text-red-200"
          }`}
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{toast.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="h-5 w-5 text-emerald-400" />
            <h1 className="text-xl font-semibold tracking-tight">Inbound Tunnel & Request Logs</h1>
            {activeProject && (
              <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[11px] font-medium text-zinc-400">
                {activeProject.name}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Capture incoming third-party webhooks permanently in Postgres, inspect every header & byte, stream to localhost, and replay on demand.
          </p>
        </div>

        <button
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" />
          New Inbound Source
        </button>
      </div>

      {/* Create Source Form */}
      {showCreate && (
        <form
          onSubmit={handleCreateSource}
          className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/70 p-4"
        >
          <h2 className="text-sm font-semibold text-zinc-200">Create Permanent Inbound URL</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                Source Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Razorpay Local Dev"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                Description (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Payment callbacks for checkout testing"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 outline-none focus:border-emerald-500"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-lg border border-zinc-800 px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50"
            >
              {creating ? "Creating..." : "Generate URL"}
            </button>
          </div>
        </form>
      )}

      {/* Source Selector Pills */}
      {loadingSources || projectLoading ? (
        <div className="text-xs text-zinc-500">Loading inbound sources...</div>
      ) : sources.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 p-8 text-center">
          <Globe className="mx-auto h-7 w-7 text-zinc-500" />
          <p className="mt-2 text-sm font-medium text-zinc-300">No Inbound Sources Yet</p>
          <p className="mt-1 text-xs text-zinc-500">
            Create your first source for <span className="text-zinc-300">{activeProject?.name}</span> to get a permanent public URL.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {sources.map((src) => {
              const active = selectedSource?.id === src.id;
              return (
                <button
                  key={src.id}
                  onClick={() => setSelectedSource(src)}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                    active
                      ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300"
                      : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                  }`}
                >
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span>{src.name}</span>
                  <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                    {src.token}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Source Connection Banner */}
          {selectedSource && (
            <div className="grid gap-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 lg:grid-cols-2">
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  1. Permanent Public Webhook URL (Paste in Stripe / Razorpay / GitHub)
                </span>
                <div className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-xs text-emerald-400">
                  <span className="truncate">{publicWebhookUrl}</span>
                  <button
                    onClick={() => copyText("url", publicWebhookUrl)}
                    className="shrink-0 rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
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

              <div className="space-y-1.5">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  <Terminal className="h-3.5 w-3.5 text-cyan-400" />
                  2. Stream to Localhost via CLI
                </span>
                <div className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-xs text-cyan-300">
                  <span className="truncate">{cliCommand}</span>
                  <button
                    onClick={() => copyText("cli", cliCommand)}
                    className="shrink-0 rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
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
          <div className="grid gap-4 lg:grid-cols-12">
            {/* Left: Filterable Request Log Stream */}
            <div className="flex flex-col rounded-xl border border-zinc-800 bg-zinc-900/50 lg:col-span-5">
              <div className="space-y-2.5 border-b border-zinc-800 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-200">
                    Ingress Logs ({filteredEvents.length}/{events.length})
                  </span>
                  <button
                    onClick={fetchEvents}
                    disabled={loadingEvents}
                    className="inline-flex items-center gap-1 rounded-md border border-zinc-800 px-2 py-1 text-[11px] text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                  >
                    <RefreshCw className={`h-3 w-3 ${loadingEvents ? "animate-spin" : ""}`} />
                    Refresh
                  </button>
                </div>

                {/* Search & Status Filter Pills */}
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-zinc-500" />
                  <input
                    type="text"
                    placeholder="Filter by event type, payload, or ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-1.5 pl-8 pr-3 text-xs text-zinc-200 placeholder:text-zinc-600 focus:border-emerald-500/60 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(["ALL", "SUCCESS", "FAILED", "PENDING"] as StatusFilter[]).map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setStatusFilter(filter)}
                      className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition ${
                        statusFilter === filter
                          ? "bg-zinc-200 text-zinc-950"
                          : "bg-zinc-800/80 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {filter === "ALL"
                        ? "All"
                        : filter === "SUCCESS"
                        ? "2xx OK"
                        : filter === "FAILED"
                        ? "4xx/5xx Err"
                        : "Unforwarded"}
                    </button>
                  ))}
                </div>
              </div>

              {filteredEvents.length === 0 ? (
                <div className="p-8 text-center text-xs text-zinc-500">
                  {events.length === 0
                    ? "No requests captured yet. Send a POST request to your public URL above!"
                    : "No logs match your current search or filter."}
                </div>
              ) : (
                <div className="max-h-[640px] divide-y divide-zinc-800/80 overflow-y-auto">
                  {filteredEvents.map((ev) => {
                    const isSelected = selectedEvent?.id === ev.id;
                    const eventLabel = extractEventLabel(ev.rawBody);
                    return (
                      <button
                        key={ev.id}
                        onClick={() => setSelectedEvent(ev)}
                        className={`flex w-full items-center justify-between px-4 py-3 text-left transition ${
                          isSelected
                            ? "border-l-2 border-l-emerald-400 bg-zinc-800/80"
                            : "hover:bg-zinc-800/40"
                        }`}
                      >
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-cyan-400">
                              {ev.method}
                            </span>

                            {ev.lastStatusCode ? (
                              <span
                                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                                  ev.lastStatusCode >= 200 && ev.lastStatusCode < 300
                                    ? "bg-emerald-500/10 text-emerald-400"
                                    : "bg-red-500/10 text-red-400"
                                }`}
                              >
                                Local {ev.lastStatusCode}
                              </span>
                            ) : (
                              <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">
                                Captured Only
                              </span>
                            )}

                            {eventLabel && (
                              <span className="truncate rounded bg-zinc-800/90 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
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
                              <Clock className="h-3 w-3" />
                              {formatRelativeTime(ev.createdAt)}
                            </span>
                            <span>•</span>
                            <span>{new Date(ev.createdAt).toLocaleTimeString()}</span>
                            {ev.lastForwardedAt && (
                              <>
                                <span>•</span>
                                <span className="text-zinc-400">
                                  Fwd {new Date(ev.lastForwardedAt).toLocaleTimeString()}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-zinc-600" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Deep Event & Delivery Log Inspector */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 lg:col-span-7">
              {!selectedEvent ? (
                <div className="flex h-full min-h-[360px] items-center justify-center p-8 text-xs text-zinc-500">
                  Select a captured webhook on the left to inspect its delivery timeline, payload, and headers
                </div>
              ) : (
                <div className="divide-y divide-zinc-800">
                  {/* Top Metadata Bar */}
                  <div className="flex flex-wrap items-start justify-between gap-3 p-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-zinc-100">
                          {selectedEvent.id}
                        </span>
                        <button
                          onClick={() => copyText("evId", selectedEvent.id)}
                          className="text-zinc-500 hover:text-zinc-300"
                          title="Copy Event ID"
                        >
                          {copiedKey === "evId" ? (
                            <Check className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <Copy className="h-3 w-3" />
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
                            <strong className="font-medium text-emerald-300">
                              {new Date(selectedEvent.lastForwardedAt).toLocaleString()}
                            </strong>
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-500">
                        <span>IP: {selectedEvent.sourceIp || "Unknown"}</span>
                        <span>•</span>
                        <span>{selectedEvent.contentType || "text/plain"}</span>
                        <span>•</span>
                        <span>{new Blob([selectedEvent.rawBody]).size} bytes</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleReplay(selectedEvent.id)}
                      disabled={replayingId === selectedEvent.id}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-cyan-400 disabled:opacity-50"
                    >
                      <RotateCcw
                        className={`h-3.5 w-3.5 ${
                          replayingId === selectedEvent.id ? "animate-spin" : ""
                        }`}
                      />
                      Replay to CLI
                    </button>
                  </div>

                  {/* Local Delivery & Replay Log Timeline */}
                  <div className="space-y-2.5 bg-zinc-950/40 p-4">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                        <Activity className="h-3.5 w-3.5 text-emerald-400" />
                        Local Forwarding History ({selectedEvent.attempts?.length ?? selectedEvent.forwardedCount})
                      </span>
                    </div>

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
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800/90 bg-zinc-900/80 px-3 py-2 text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {ok ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                                ) : (
                                  <XCircle className="h-3.5 w-3.5 shrink-0 text-red-400" />
                                )}

                                <span className="font-mono text-[11px] text-zinc-500">
                                  #{selectedEvent.attempts!.length - idx}
                                </span>

                                <span
                                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                                    ok
                                      ? "bg-emerald-500/10 text-emerald-400"
                                      : "bg-red-500/10 text-red-400"
                                  }`}
                                >
                                  {att.statusCode ?? "ERR"}
                                </span>

                                <span
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                                    att.isReplay
                                      ? "bg-amber-500/10 text-amber-300"
                                      : "bg-cyan-500/10 text-cyan-300"
                                  }`}
                                >
                                  {att.isReplay ? "Replay" : "Live"}
                                </span>

                                {att.targetUrl && (
                                  <span className="inline-flex items-center gap-1 truncate font-mono text-[11px] text-zinc-400">
                                    <ArrowUpRight className="h-3 w-3 shrink-0 text-zinc-500" />
                                    <span className="truncate">{att.targetUrl}</span>
                                  </span>
                                )}

                                {att.errorMessage && (
                                  <span className="truncate font-mono text-[11px] text-red-400">
                                    ({att.errorMessage})
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-2 shrink-0 font-mono text-[11px] text-zinc-500">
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
                      <div className="rounded-lg border border-dashed border-zinc-800 px-3 py-2.5 text-[11px] text-zinc-500">
                        {selectedEvent.forwardedCount > 0
                          ? `Forwarded ${selectedEvent.forwardedCount} time(s) • Latest status: ${selectedEvent.lastStatusCode ?? "Unknown"}`
                          : "Not forwarded to localhost yet. Start `relaydock listen` and click Replay to CLI."}
                      </div>
                    )}
                  </div>

                  {/* Tabbed Payload / Headers / Query Inspector */}
                  <div className="p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                      <div className="flex gap-1.5">
                        {(["BODY", "HEADERS", "QUERY"] as InspectorTab[]).map((tab) => (
                          <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                              activeTab === tab
                                ? "bg-zinc-800 text-zinc-100"
                                : "text-zinc-500 hover:text-zinc-300"
                            }`}
                          >
                            {tab === "BODY"
                              ? "Raw Payload"
                              : tab === "HEADERS"
                              ? `Headers (${Object.keys(selectedEvent.headers || {}).length})`
                              : `Query (${Object.keys(selectedEvent.query || {}).length})`}
                          </button>
                        ))}
                      </div>

                      <button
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
                        className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-200"
                      >
                        {copiedKey === "tabContent" ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>

                    {activeTab === "BODY" && (
                      <pre className="max-h-72 overflow-auto rounded-lg border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-emerald-300">
                        {formatJsonIfPossible(selectedEvent.rawBody)}
                      </pre>
                    )}

                    {activeTab === "HEADERS" && (
                      <pre className="max-h-72 overflow-auto rounded-lg border border-zinc-800 bg-zinc-950 p-3 font-mono text-[11px] text-zinc-300">
                        {JSON.stringify(selectedEvent.headers, null, 2)}
                      </pre>
                    )}

                    {activeTab === "QUERY" && (
                      <pre className="max-h-72 overflow-auto rounded-lg border border-zinc-800 bg-zinc-950 p-3 font-mono text-[11px] text-cyan-300">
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