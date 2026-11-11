"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  KeyRound,
  Plus,
  Trash2,
  Copy,
  AlertTriangle,
  X,
  Clock,
  ShieldCheck,
  FolderKanban,
} from "lucide-react";
import { useProject } from "@/context/proj-context";

interface ApiKeyItem {
  id: string;
  name: string;
  keyPrefix: string;
  lastUsedAt: string | null;
  createdAt: string;
}

export default function ApiKeysPage() {
  const { activeProject, loading: projectLoading } = useProject();
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Create Key Modal State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [keyName, setKeyName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Raw Key Reveal Modal State
  const [createdSecret, setCreatedSecret] = useState<{
    name: string;
    rawKey: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  // Fetch API keys for active project
  const fetchKeys = useCallback(async () => {
    if (!activeProject) {
      setKeys([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/v1/projects/${activeProject.id}/keys`,
        {
          headers: { "Content-Type": "application/json" },
          credentials: "include",
        }
      );

      if (res.ok) {
        const body = await res.json();
        setKeys(body.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch API keys", err);
    } finally {
      setLoading(false);
    }
  }, [activeProject]);

  useEffect(() => {
    fetchKeys();
  }, [fetchKeys]);

  // Create Key Handler
  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;

    setIsSubmitting(true);
    setCreateError(null);

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/v1/projects/${activeProject.id}/keys`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            name: keyName || "Secret Key",
          }),
        }
      );

      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.message || body.error || "Failed to generate API key");
      }

      setKeyName("");
      setIsCreateOpen(false);
      await fetchKeys();

      // Store raw key to show in reveal modal
      if (body.data?.apiKey) {
        setCreatedSecret({
          name: body.data.name,
          rawKey: body.data.apiKey,
        });
      }
    } catch (err: any) {
      setCreateError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Revoke Key Handler
  const handleRevokeKey = async (keyId: string, name: string) => {
    if (!activeProject) return;

    if (
      !confirm(
        `Are you sure you want to revoke key "${name}"? Applications relying on this key will instantly lose access.`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/v1/projects/${activeProject.id}/keys/${keyId}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      if (res.ok) {
        await fetchKeys();
      }
    } catch (err) {
      console.error("Failed to revoke API key", err);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (projectLoading) {
    return (
      <div className="flex h-64 items-center justify-center font-mono text-xs text-zinc-500">
        Loading project environment...
      </div>
    );
  }

  return (
    <div className="space-y-6 font-mono">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">API Keys</h1>
          <p className="text-xs text-zinc-400">
            Manage live authentication secrets for {activeProject ? activeProject.name : "your workspace"}
          </p>
        </div>
        <Button
          onClick={() => setIsCreateOpen(true)}
          disabled={!activeProject}
          className="gap-2 bg-emerald-500 text-black hover:bg-emerald-400 text-xs font-semibold"
        >
          <Plus className="h-4 w-4" />
          Create New API Key
        </Button>
      </div>

      {!activeProject ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 p-12 text-center">
          <FolderKanban className="h-10 w-10 text-zinc-600 mb-3" />
          <h3 className="text-sm font-semibold text-zinc-300">No Active Project</h3>
          <p className="mt-1 text-xs text-zinc-500">
            Select or create a project first to manage API keys.
          </p>
        </div>
      ) : loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-xl border border-zinc-800 bg-zinc-900/40"
            />
          ))}
        </div>
      ) : keys.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 p-12 text-center">
          <KeyRound className="h-10 w-10 text-zinc-600 mb-3" />
          <h3 className="text-sm font-semibold text-zinc-300">No API Keys Found</h3>
          <p className="mt-1 text-xs text-zinc-500 max-w-sm">
            Generate an API key to allow your application backend to publish webhook events to RelayDock.
          </p>
          <Button
            onClick={() => setIsCreateOpen(true)}
            className="mt-4 gap-2 text-xs bg-emerald-500 text-black hover:bg-emerald-400 font-semibold"
          >
            <Plus className="h-4 w-4" />
            Generate API Key
          </Button>
        </div>
      ) : (
        /* Keys Table / List */
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 overflow-hidden">
          <div className="grid grid-cols-12 border-b border-zinc-800 bg-zinc-950/60 px-4 py-3 text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
            <div className="col-span-4">Name</div>
            <div className="col-span-3">Key Prefix</div>
            <div className="col-span-3">Created / Last Used</div>
            <div className="col-span-2 text-right">Actions</div>
          </div>

          <div className="divide-y divide-zinc-800/60">
            {keys.map((k) => (
              <div
                key={k.id}
                className="grid grid-cols-12 items-center px-4 py-3.5 text-xs transition hover:bg-zinc-900/80"
              >
                {/* Name */}
                <div className="col-span-4 flex items-center gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
                    <KeyRound className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <span className="font-semibold text-white">{k.name}</span>
                    <div className="text-[10px] text-zinc-500">ID: {k.id}</div>
                  </div>
                </div>

                {/* Key Prefix */}
                <div className="col-span-3">
                  <code className="rounded border border-zinc-800 bg-zinc-950 px-2 py-1 text-[11px] text-emerald-400 font-mono">
                    {k.keyPrefix}...
                  </code>
                </div>

                {/* Date & Activity */}
                <div className="col-span-3 space-y-0.5 text-[11px] text-zinc-400">
                  <div className="flex items-center gap-1">
                    <Clock className="h-3 w-3 text-zinc-500" />
                    <span>
                      {new Date(k.createdAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <div className="text-[10px] text-zinc-500">
                    {k.lastUsedAt
                      ? `Last used: ${new Date(k.lastUsedAt).toLocaleDateString()}`
                      : "Never used"}
                  </div>
                </div>

                {/* Revoke Action */}
                <div className="col-span-2 flex justify-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRevokeKey(k.id, k.name)}
                    className="h-8 gap-1 text-[11px] text-zinc-400 hover:bg-red-950/40 hover:text-red-400 border border-transparent hover:border-red-900/50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Revoke
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 1. Create Key Modal Dialog */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-950 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Create New API Key</h2>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="text-zinc-500 hover:text-zinc-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {createError && (
              <div className="rounded border border-red-900/50 bg-red-950/30 p-3 text-xs text-red-400">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateKey} className="space-y-4">
              <div>
                <label className="text-xs text-zinc-400">Key Identifier / Name</label>
                <Input
                  type="text"
                  placeholder="e.g., Production API Service"
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  required
                  className="mt-1"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsCreateOpen(false)}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-emerald-500 text-black hover:bg-emerald-400 text-xs font-semibold"
                >
                  {isSubmitting ? "Generating..." : "Generate Secret Key"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. One-Time Raw Key Secret Reveal Modal */}
      {createdSecret && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-xl border border-emerald-500/40 bg-zinc-950 p-6 space-y-4">
            <div className="flex items-center gap-2 text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
              <h2 className="text-base font-bold text-white">
                API Secret Key Generated
              </h2>
            </div>

            <p className="text-xs text-zinc-300">
              API key <span className="font-bold text-white">"{createdSecret.name}"</span> has been created. Copy this key now as it will <span className="text-amber-400 font-bold">never be shown again</span>.
            </p>

            <div className="relative rounded-lg border border-zinc-800 bg-zinc-900 p-3">
              <code className="text-xs text-emerald-400 break-all select-all font-mono">
                {createdSecret.rawKey}
              </code>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => copyToClipboard(createdSecret.rawKey)}
                className="mt-2 w-full gap-2 text-xs border border-zinc-700 bg-zinc-800 hover:bg-zinc-700"
              >
                <Copy className="h-3.5 w-3.5 text-zinc-400" />
                {copied ? "Copied to Clipboard!" : "Copy Secret Key"}
              </Button>
            </div>

            <div className="flex items-start gap-2 rounded border border-amber-500/20 bg-amber-500/10 p-3 text-[11px] text-amber-400">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Keep this secret private. Do not expose it in public browser code or GitHub repositories.
              </span>
            </div>

            <Button
              onClick={() => setCreatedSecret(null)}
              className="w-full text-xs font-semibold bg-zinc-100 text-black hover:bg-zinc-200"
            >
              I Have Saved My Secret Key
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}