"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Webhook,
  Plus,
  Trash2,
  Edit2,
  Copy,
  FolderKanban,
  X,
  Check,
  Eye,
  EyeOff,
  Power,
  Activity,
  Filter,
  Send,
  RefreshCw,
} from "lucide-react";
import { useProject } from "@/context/proj-context";
import { SendTestEventModal } from "@/app/component/modal/sendTest";

interface EndpointItem {
  id: string;
  name: string;
  url: string;
  secret: string;
  previousSecret?: string | null;
  previousSecretExpiresAt?: string | null;
  description?: string | null;
  eventsFilter: string[];
  isDisabled: boolean;
  createdAt: string;
  _count?: {
    deliveries: number;
  };
}

export default function EndpointsPage() {
  const { activeProject, loading: projectLoading } = useProject();
  const [endpoints, setEndpoints] = useState<EndpointItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal States
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingEndpoint, setEditingEndpoint] = useState<EndpointItem | null>(null);
  const [visibleSecrets, setVisibleSecrets] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Form Input States
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [eventsFilterInput, setEventsFilterInput] = useState("*");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [testEndpointId, setTestEndpointId] = useState<string | null>(null);

  //roll secret
  const [rotatingEndpoint, setRotatingEndpoint] = useState<EndpointItem | null>(null);
const [gracePeriodHours, setGracePeriodHours] = useState<number>(24);
const [isRotating, setIsRotating] = useState(false);

const handleRotateSecret = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!activeProject || !rotatingEndpoint) return;

  setIsRotating(true);
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/v1/projects/${activeProject.id}/endpoints/${rotatingEndpoint.id}/rotate-secret`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ gracePeriodHours }),
      }
    );

    if (res.ok) {
      // Automatically reveal the newly generated secret so the user can copy it
      setVisibleSecrets((prev) => ({ ...prev, [rotatingEndpoint.id]: true }));
      setRotatingEndpoint(null);
      await fetchEndpoints();
    }
  } catch (err) {
    console.error("Failed to rotate secret", err);
  } finally {
    setIsRotating(false);
  }
};

  // Fetch Endpoints
  const fetchEndpoints = useCallback(async () => {
    if (!activeProject) {
      setEndpoints([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/v1/projects/${activeProject.id}/endpoints`,
        {
          headers: { "Content-Type": "application/json" },
          credentials: "include",
        }
      );

      if (res.ok) {
        const body = await res.json();
        setEndpoints(body.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch endpoints", err);
    } finally {
      setLoading(false);
    }
  }, [activeProject]);

  useEffect(() => {
    fetchEndpoints();
  }, [fetchEndpoints]);

  // Parse comma-separated events into an array
  const parseEventsFilter = (input: string): string[] => {
    const list = input
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    return list.length > 0 ? list : ["*"];
  };

  // 1. Create Endpoint Handler
  const handleCreateEndpoint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/v1/projects/${activeProject.id}/endpoints`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            name,
            url,
            ...(description.trim() ? { description } : {}),
            eventsFilter: parseEventsFilter(eventsFilterInput),
          }),
        }
      );

      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.message || body.error || "Failed to create endpoint");
      }

      setName("");
      setUrl("");
      setDescription("");
      setEventsFilterInput("*");
      setIsCreateOpen(false);
      await fetchEndpoints();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 2. Edit Endpoint Handler (PATCH)
  const handleUpdateEndpoint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !editingEndpoint) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/v1/projects/${activeProject.id}/endpoints/${editingEndpoint.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            name,
            url,
            description,
            eventsFilter: parseEventsFilter(eventsFilterInput),
          }),
        }
      );

      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.message || body.error || "Failed to update endpoint");
      }

      setEditingEndpoint(null);
      await fetchEndpoints();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 3. Toggle Disabled State Handler (PATCH)
  const handleToggleDisabled = async (ep: EndpointItem) => {
    if (!activeProject) return;

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/v1/projects/${activeProject.id}/endpoints/${ep.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            isDisabled: !ep.isDisabled,
          }),
        }
      );

      if (res.ok) {
        await fetchEndpoints();
      }
    } catch (err) {
      console.error("Failed to toggle endpoint state", err);
    }
  };

  // 4. Delete Endpoint Handler
  const handleDeleteEndpoint = async (id: string, name: string) => {
    if (!activeProject) return;

    if (!confirm(`Are you sure you want to delete endpoint "${name}"? Webhook dispatches to this URL will immediately stop.`)) {
      return;
    }

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/v1/projects/${activeProject.id}/endpoints/${id}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      if (res.ok) {
        await fetchEndpoints();
      }
    } catch (err) {
      console.error("Failed to delete endpoint", err);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleSecretVisibility = (id: string) => {
    setVisibleSecrets((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (projectLoading) {
    return (
      <div className="flex h-64 items-center justify-center font-mono text-xs text-zinc-500">
        Loading project workspace...
      </div>
    );
  }

  return (
    <div className="space-y-6 font-mono">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Endpoints</h1>
          <p className="text-xs text-zinc-400">
            Configure destination URLs and HMAC signing secrets for {activeProject ? activeProject.name : "your workspace"}
          </p>
        </div>
        <Button
          onClick={() => {
            setName("");
            setUrl("");
            setDescription("");
            setEventsFilterInput("*");
            setError(null);
            setIsCreateOpen(true);
          }}
          disabled={!activeProject}
          className="gap-2 bg-emerald-500 text-black hover:bg-emerald-400 text-xs font-semibold"
        >
          <Plus className="h-4 w-4" />
          Add Endpoint
        </Button>
      </div>

      {!activeProject ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 p-12 text-center">
          <FolderKanban className="h-10 w-10 text-zinc-600 mb-3" />
          <h3 className="text-sm font-semibold text-zinc-300">No Active Project</h3>
          <p className="mt-1 text-xs text-zinc-500">
            Select or create a project first to configure webhook endpoints.
          </p>
        </div>
      ) : loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-xl border border-zinc-800 bg-zinc-900/40"
            />
          ))}
        </div>
      ) : endpoints.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 p-12 text-center">
          <Webhook className="h-10 w-10 text-zinc-600 mb-3" />
          <h3 className="text-sm font-semibold text-zinc-300">No Webhook Endpoints</h3>
          <p className="mt-1 text-xs text-zinc-500 max-w-sm">
            Register your target server URL to receive real-time HTTP POST event payloads.
          </p>
          <Button
            onClick={() => setIsCreateOpen(true)}
            className="mt-4 gap-2 text-xs bg-emerald-500 text-black hover:bg-emerald-400 font-semibold"
          >
            <Plus className="h-4 w-4" />
            Add Endpoint
          </Button>
        </div>
      ) : (
        /* Endpoints Cards List */
        <div className="space-y-4">
          {endpoints.map((ep) => {
            const isSecretVisible = visibleSecrets[ep.id] || false;
            return (
              <div
                key={ep.id}
                className={`rounded-xl border p-5 transition ${
                  ep.isDisabled
                    ? "border-zinc-800/80 bg-zinc-950/40 opacity-75"
                    : "border-zinc-800 bg-zinc-900/40 hover:border-zinc-700"
                }`}
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  {/* Left Metadata Info */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-500/20 bg-teal-500/10 text-teal-400">
                        <Webhook className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-white">{ep.name}</h3>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium border ${
                              ep.isDisabled
                                ? "border-amber-500/30 bg-amber-500/10 text-amber-400"
                                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                ep.isDisabled ? "bg-amber-400" : "bg-emerald-400"
                              }`}
                            />
                            {ep.isDisabled ? "Disabled" : "Active"}
                          </span>
                        </div>
                        <code className="text-xs text-teal-400 font-mono break-all">
                          {ep.url}
                        </code>
                      </div>
                    </div>

                    {ep.description && (
                      <p className="text-xs text-zinc-400">{ep.description}</p>
                    )}

                    {/* Filters & Delivery Count */}
                    <div className="flex flex-wrap items-center gap-3 border-t border-zinc-800/60 pt-3 text-[11px] text-zinc-400">
                      <div className="flex items-center gap-1.5">
                        <Filter className="h-3 w-3 text-zinc-500" />
                        <span>Events:</span>
                        <div className="flex items-center gap-1">
                          {ep.eventsFilter.map((evt, idx) => (
                            <span
                              key={idx}
                              className="rounded border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 text-[10px] text-zinc-300 font-mono"
                            >
                              {evt}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Activity className="h-3 w-3 text-cyan-400" />
                        <span>{ep._count?.deliveries ?? 0} deliveries</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions & Secrets */}
                  <div className="flex items-center gap-2">
                    <Button
  variant="outline"
  size="sm"
  onClick={() => setTestEndpointId(ep.id)}
  disabled={ep.isDisabled}
  className="h-8 gap-1.5 border-zinc-800 text-xs text-cyan-400 hover:border-cyan-500/40 hover:bg-cyan-500/10 hover:text-cyan-300"
  title={ep.isDisabled ? "Enable endpoint to send test event" : "Send test event"}
>
  <Send className="h-3.5 w-3.5" />
  Test
</Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleDisabled(ep)}
                      className={`h-8 gap-1.5 text-xs ${
                        ep.isDisabled
                          ? "border-emerald-900/50 text-emerald-400 hover:bg-emerald-950/40"
                          : "border-zinc-800 text-zinc-400 hover:text-white"
                      }`}
                      title={ep.isDisabled ? "Enable endpoint" : "Disable endpoint"}
                    >
                      <Power className="h-3.5 w-3.5" />
                      {ep.isDisabled ? "Enable" : "Disable"}
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setEditingEndpoint(ep);
                        setName(ep.name);
                        setUrl(ep.url);
                        setDescription(ep.description || "");
                        setEventsFilterInput(ep.eventsFilter.join(", "));
                        setError(null);
                      }}
                      className="h-8 w-8 text-zinc-400 hover:text-white"
                      title="Edit endpoint"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteEndpoint(ep.id, ep.name)}
                      className="h-8 w-8 text-zinc-500 hover:text-red-400"
                      title="Delete endpoint"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Secret Key Bar */}
               {/* Secret Key Bar */}
                <div className="mt-4 space-y-2 rounded-lg border border-zinc-800/80 bg-zinc-950 px-3 py-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">
                        Signing Secret:
                      </span>
                      <code className="text-xs text-zinc-300 font-mono">
                        {isSecretVisible ? ep.secret : `${ep.secret.slice(0, 8)}••••••••••••••••`}
                      </code>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleSecretVisibility(ep.id)}
                        className="p-1 text-zinc-400 hover:text-zinc-200"
                        title={isSecretVisible ? "Hide Secret" : "Show Secret"}
                      >
                        {isSecretVisible ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(ep.secret, ep.id)}
                        className="p-1 text-zinc-400 hover:text-emerald-400"
                        title="Copy Secret"
                      >
                        {copiedId === ep.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setGracePeriodHours(24);
                          setRotatingEndpoint(ep);
                        }}
                        className="ml-1 inline-flex items-center gap-1 rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-400 hover:bg-amber-500/20"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Roll Secret
                      </button>
                    </div>
                  </div>

                  {ep.previousSecret &&
                    ep.previousSecretExpiresAt &&
                    new Date(ep.previousSecretExpiresAt) > new Date() && (
                      <div className="flex items-center justify-between border-t border-zinc-800/70 pt-1.5 text-[10px] text-amber-400/90">
                        <span>
                          Dual-signing active: previous secret valid until{" "}
                          {new Date(ep.previousSecretExpiresAt).toLocaleString()}
                        </span>
                      </div>
                    )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Endpoint Modal Dialog */}
      {(isCreateOpen || editingEndpoint) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-950 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">
                {editingEndpoint ? "Edit Endpoint" : "Add Webhook Endpoint"}
              </h2>
              <button
                onClick={() => {
                  setIsCreateOpen(false);
                  setEditingEndpoint(null);
                }}
                className="text-zinc-500 hover:text-zinc-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="rounded border border-red-900/50 bg-red-950/30 p-3 text-xs text-red-400">
                {error}
              </div>
            )}

            <form
              onSubmit={editingEndpoint ? handleUpdateEndpoint : handleCreateEndpoint}
              className="space-y-4"
            >
              <div>
                <label className="text-xs text-zinc-400">Endpoint Name</label>
                <Input
                  type="text"
                  placeholder="e.g., Primary Payment Worker"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400">Target Webhook URL</label>
                <Input
                  type="url"
                  placeholder="https://api.yourdomain.com/webhooks"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400">
                  Subscribed Event Filters (Comma-separated)
                </label>
                <Input
                  type="text"
                  placeholder="*, user.created, invoice.paid"
                  value={eventsFilterInput}
                  onChange={(e) => setEventsFilterInput(e.target.value)}
                  className="mt-1 font-mono text-xs"
                />
                <p className="mt-1 text-[10px] text-zinc-500">
                  Use <code className="text-emerald-400">*</code> to receive all events, or separate specific topics with commas.
                </p>
              </div>

              <div>
                <label className="text-xs text-zinc-400">Description (Optional)</label>
                <Input
                  type="text"
                  placeholder="Production webhook handler for billing events"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setIsCreateOpen(false);
                    setEditingEndpoint(null);
                  }}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-emerald-500 text-black hover:bg-emerald-400 text-xs font-semibold"
                >
                  {isSubmitting
                    ? "Saving..."
                    : editingEndpoint
                    ? "Update Endpoint"
                    : "Create Endpoint"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {rotatingEndpoint && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
    <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-950 p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">Roll Signing Secret</h2>
        <button
          onClick={() => setRotatingEndpoint(null)}
          className="text-zinc-500 hover:text-zinc-300"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="text-xs text-zinc-400">
        Generate a new <code className="text-emerald-400">whsec_</code> secret for{" "}
        <span className="font-semibold text-white">{rotatingEndpoint.name}</span>. Choose a grace
        period to keep the old secret valid while you deploy the update.
      </p>

      <form onSubmit={handleRotateSecret} className="space-y-4">
        <div>
          <label className="text-xs text-zinc-400">Grace Period for Old Secret</label>
          <select
            value={gracePeriodHours}
            onChange={(e) => setGracePeriodHours(Number(e.target.value))}
            className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-zinc-700 focus:outline-none"
          >
            <option value={0}>Expire immediately (0 hours — emergency revocation)</option>
            <option value={1}>1 hour</option>
            <option value={24}>24 hours (Recommended)</option>
            <option value={168}>7 days</option>
          </select>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setRotatingEndpoint(null)}
            className="text-xs"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isRotating}
            className="bg-amber-500 text-black hover:bg-amber-400 text-xs font-semibold"
          >
            {isRotating ? "Rolling..." : "Roll Secret"}
          </Button>
        </div>
      </form>
    </div>
  </div>
)}

      {activeProject && (
  <SendTestEventModal
    open={!!testEndpointId}
    onOpenChange={(open) => {
      if (!open) setTestEndpointId(null);
    }}
    projectId={activeProject.id}
    endpoints={endpoints}
    defaultEndpointId={testEndpointId || undefined}
    onSuccess={fetchEndpoints}
  />
)}
    </div>
  );
}