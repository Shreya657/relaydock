"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { RotateCcw, X, AlertTriangle, CheckCircle2 } from "lucide-react";

interface EndpointOption {
  id: string;
  name?: string|null;
  isDisabled?: boolean;
}

interface BulkReplayModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  endpoints: EndpointOption[];
  onSuccess?: () => void;
}

export function BulkReplayModal({
  open,
  onOpenChange,
  projectId,
  endpoints,
  onSuccess,
}: BulkReplayModalProps) {
  const [endpointId, setEndpointId] = useState<string>("all");
  const [sinceHours, setSinceHours] = useState<string>("24");
  const [limit, setLimit] = useState<number>(250);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultMessage, setResultMessage] = useState<string | null>(null);

  if (!open) return null;

  const handleBulkReplay = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setResultMessage(null);
  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"; 
    try {
      const res = await fetch(
        `${apiBase}/v1/projects/${projectId}/deliveries/bulk-replay`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            ...(endpointId !== "all" ? { endpointId } : {}),
            ...(sinceHours !== "all" ? { sinceHours: Number(sinceHours) } : {}),
            limit,
          }),
        }
      );

      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.message || body.error || "Bulk replay failed");
      }

      setResultMessage(body.message);
      onSuccess?.();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm font-mono">
      <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-950 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <RotateCcw className="h-4 w-4 text-amber-400" />
            <h2 className="text-lg font-bold text-white">Replay Failed Deliveries</h2>
          </div>
          <button
            onClick={() => {
              setResultMessage(null);
              setError(null);
              onOpenChange(false);
            }}
            className="text-zinc-500 hover:text-zinc-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs text-zinc-400">
          Requeue <span className="text-red-400 font-semibold">FAILED</span> deliveries for active
          endpoints. Dispatches are automatically staggered to prevent traffic spikes on your
          server.
        </p>

        {error && (
          <div className="flex items-center gap-2 rounded border border-red-900/50 bg-red-950/30 p-3 text-xs text-red-400">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {resultMessage && (
          <div className="flex items-center gap-2 rounded border border-emerald-900/50 bg-emerald-950/30 p-3 text-xs text-emerald-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{resultMessage}</span>
          </div>
        )}

        <form onSubmit={handleBulkReplay} className="space-y-4">
          <div>
            <label className="text-xs text-zinc-400">Target Endpoint</label>
            <select
              value={endpointId}
              onChange={(e) => setEndpointId(e.target.value)}
              className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-zinc-700 focus:outline-none"
            >
              <option value="all">All Active Endpoints</option>
              {endpoints
                .filter((ep) => !ep.isDisabled)
                .map((ep) => (
                  <option key={ep.id} value={ep.id}>
                    {ep.name}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-zinc-400">Outage Time Window</label>
            <select
              value={sinceHours}
              onChange={(e) => setSinceHours(e.target.value)}
              className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-zinc-700 focus:outline-none"
            >
              <option value="1">Last 1 hour</option>
              <option value="6">Last 6 hours</option>
              <option value="24">Last 24 hours</option>
              <option value="168">Last 7 days</option>
              <option value="all">All time</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-zinc-400">Max Batch Size</label>
            <select
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-zinc-700 focus:outline-none"
            >
              <option value={50}>Up to 50 deliveries</option>
              <option value={250}>Up to 250 deliveries (Recommended)</option>
              <option value={500}>Up to 500 deliveries (Max)</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setResultMessage(null);
                setError(null);
                onOpenChange(false);
              }}
              className="text-xs"
            >
              Close
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-amber-500 text-black hover:bg-amber-400 text-xs font-semibold"
            >
              {isSubmitting ? "Requeueing..." : "Replay Failed Deliveries"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}