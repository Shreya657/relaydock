"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Send, Sparkles, CheckCircle2, AlertCircle } from "lucide-react";

export interface EndpointOption {
  id: string;
  name?: string | null;
  url: string;
  isDisabled: boolean;
}

interface SendTestEventModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  endpoints?: EndpointOption[];
  defaultEndpointId?: string;
  onSuccess?: () => void;
}

const SAMPLE_PRESETS: Record<string, object> = {
  "order.created": {
    orderId: "ord_982341",
    amount: 2499,
    currency: "INR",
    customer: {
      id: "cus_4412",
      email: "alex@example.com",
    },
    test: true,
  },
  "payment.succeeded": {
    paymentId: "pay_771290",
    invoiceId: "inv_3301",
    status: "captured",
    method: "upi",
    test: true,
  },
  "user.signup": {
    userId: "usr_10928",
    email: "dev@relaydock.io",
    plan: "pro",
    test: true,
  },
};

export function SendTestEventModal({
  open,
  onOpenChange,
  projectId,
  endpoints = [],
  defaultEndpointId,
  onSuccess,
}: SendTestEventModalProps) {
  const [eventType, setEventType] = useState("order.created");
  const [selectedEndpointId, setSelectedEndpointId] = useState<string>(
    defaultEndpointId || "ALL"
  );
  const [rawPayload, setRawPayload] = useState(
    JSON.stringify(SAMPLE_PRESETS["order.created"], null, 2)
  );
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [resultBanner, setResultBanner] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  // Sync defaultEndpointId whenever modal opens from a specific endpoint row
  useEffect(() => {
    if (open) {
      setSelectedEndpointId(defaultEndpointId || "ALL");
      setSubmitError(null);
      setResultBanner(null);
    }
  }, [open, defaultEndpointId]);

  const handleSelectPreset = (type: string) => {
    setEventType(type);
    setJsonError(null);
    if (SAMPLE_PRESETS[type]) {
      setRawPayload(JSON.stringify(SAMPLE_PRESETS[type], null, 2));
    }
  };

  const handleFormatJson = () => {
    try {
      const parsed = JSON.parse(rawPayload);
      setRawPayload(JSON.stringify(parsed, null, 2));
      setJsonError(null);
    } catch {
      setJsonError("Invalid JSON syntax — fix formatting before sending.");
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setResultBanner(null);

    let parsedPayload: Record<string, unknown>;
    try {
      const parsed = JSON.parse(rawPayload);
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
        setJsonError("Payload must be a JSON object (e.g. { \"key\": \"value\" }).");
        return;
      }
      parsedPayload = parsed;
      setJsonError(null);
    } catch {
      setJsonError("Invalid JSON syntax. Please check commas and quotes.");
      return;
    }

    setIsSending(true);
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
    try {
      const res = await fetch(
        `${apiBase}/v1/projects/${projectId}/test-event`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            eventType: eventType.trim(),
            payload: parsedPayload,
            ...(selectedEndpointId !== "ALL"
              ? { endpointId: selectedEndpointId }
              : {}),
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setSubmitError(data.message || data.error || "Failed to dispatch test event");
        return;
      }

      const count = data.data?.matchedEndpointsCount ?? 0;
      setResultBanner(
        count > 0
          ? `Dispatched event (${data.data.eventId}) to ${count} endpoint${count === 1 ? "" : "s"}.`
          : `Event saved (${data.data.eventId}), but 0 active endpoints matched "${eventType}".`
      );

      onSuccess?.();
    } catch {
      setSubmitError("Network error while reaching RelayDock API.");
    } finally {
      setIsSending(false);
    }
  };

  const activeEndpoints = endpoints.filter((ep) => !ep.isDisabled);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg border-zinc-800 bg-zinc-950 text-zinc-100">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-white">
            <Send className="h-4 w-4 text-emerald-400" />
            Send Test Event
          </DialogTitle>
          <DialogDescription className="text-zinc-400">
            Dispatch a signed sample webhook event to test your endpoints and worker pipeline.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSend} className="space-y-4">
          {/* Quick Presets */}
          <div className="space-y-1.5">
            <Label className="text-xs text-zinc-400">Sample Presets</Label>
            <div className="flex flex-wrap gap-1.5">
              {Object.keys(SAMPLE_PRESETS).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`rounded-md border px-2.5 py-1 font-mono text-xs transition ${
                    eventType === preset
                      ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300"
                      : "border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Event Type */}
          <div className="space-y-1.5">
            <Label htmlFor="test-event-type" className="text-xs text-zinc-300">
              Event Type
            </Label>
            <Input
              id="test-event-type"
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              placeholder="e.g. order.created"
              required
              className="border-zinc-800 bg-zinc-900 font-mono text-sm text-white"
            />
          </div>

          {/* Target Endpoint Selector */}
          <div className="space-y-1.5">
            <Label htmlFor="test-target-endpoint" className="text-xs text-zinc-300">
              Delivery Target
            </Label>
            <select
              id="test-target-endpoint"
              value={selectedEndpointId}
              onChange={(e) => setSelectedEndpointId(e.target.value)}
              className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 focus:border-zinc-700 focus:outline-none"
            >
              <option value="ALL">
                All matching active endpoints ({activeEndpoints.length} active)
              </option>
              {activeEndpoints.map((ep) => (
                <option key={ep.id} value={ep.id}>
                  {ep.name ? `${ep.name} — ` : ""}
                  {ep.url}
                </option>
              ))}
            </select>
          </div>

          {/* JSON Payload Editor */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="test-event-payload" className="text-xs text-zinc-300">
                JSON Payload
              </Label>
              <button
                type="button"
                onClick={handleFormatJson}
                className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-emerald-400"
              >
                <Sparkles className="h-3 w-3" />
                Format JSON
              </button>
            </div>
            <textarea
              id="test-event-payload"
              rows={8}
              value={rawPayload}
              onChange={(e) => {
                setRawPayload(e.target.value);
                if (jsonError) setJsonError(null);
              }}
              spellCheck={false}
              className="w-full rounded-md border border-zinc-800 bg-zinc-900/90 p-3 font-mono text-xs leading-relaxed text-emerald-300 focus:border-zinc-700 focus:outline-none"
            />
            {jsonError && (
              <p className="flex items-center gap-1.5 text-xs text-red-400">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {jsonError}
              </p>
            )}
          </div>

          {/* Feedback Banners */}
          {submitError && (
            <div className="flex items-start gap-2 rounded-md border border-red-900/60 bg-red-950/40 p-2.5 text-xs text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{submitError}</span>
            </div>
          )}

          {resultBanner && (
            <div className="flex items-start gap-2 rounded-md border border-emerald-900/60 bg-emerald-950/40 p-2.5 text-xs text-emerald-300">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>{resultBanner}</span>
            </div>
          )}

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="text-zinc-400 hover:bg-zinc-900 hover:text-white"
            >
              Close
            </Button>
            <Button
              type="submit"
              disabled={isSending || !eventType.trim()}
              className="bg-emerald-600 text-white hover:bg-emerald-500"
            >
              {isSending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Send Event
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}