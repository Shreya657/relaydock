"use client";

import { useState } from "react";

type ApprovalPayload = {
  deliveryId: string;
  endpointId?: string;
  proposedAction: "replay_delivery" | "bulk_replay_dlq" | "no_action";
  dlqCount: number;
  summary: string;
};

type Props = {
  deliveryId: string;
  status: string;
  apiBaseUrl?: string;
  onActionComplete?: () => void;
};

function DiagnosisSummary({ raw }: { raw: string }) {
  try {
    const parsed = JSON.parse(raw) as {
      rootCause?: string;
      nextSteps?: string[];
    };
    if (parsed.rootCause) {
      return (
        <div className="space-y-2.5 text-xs leading-relaxed text-zinc-300">
          <p>{parsed.rootCause}</p>
          {parsed.nextSteps && parsed.nextSteps.length > 0 && (
            <ul className="list-disc space-y-1 pl-4 text-zinc-400">
              {parsed.nextSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ul>
          )}
        </div>
      );
    }
  } catch {
    // Plain text fallback (e.g. "Re-queued delivery ... for immediate retry.")
  }

  return (
    <p className="whitespace-pre-wrap text-xs leading-relaxed text-zinc-300">
      {raw}
    </p>
  );
}

export function CopilotDiagnoseCard({
  deliveryId,
  status,
  apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001",
  onActionComplete,
}: Props) {
  const [phase, setPhase] = useState<
    "idle" | "diagnosing" | "paused" | "resuming" | "completed" | "error"
  >("idle");
  const [threadId, setThreadId] = useState<string | null>(null);
  const [approval, setApproval] = useState<ApprovalPayload | null>(null);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (status !== "FAILED") {
    return null;
  }

  async function handleDiagnose() {
    setPhase("diagnosing");
    setErrorMessage(null);

    try {
      const res = await fetch(`${apiBaseUrl}/v1/copilot/diagnose`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ deliveryId }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || data.error || "Diagnosis failed");
      }

      setThreadId(data.threadId);

      if (data.status === "paused") {
        setApproval(data.approval);
        setPhase("paused");
      } else {
        setResultMessage(
          data.summary || data.executionResult || "Diagnosis complete."
        );
        setPhase("completed");
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Something went wrong"
      );
      setPhase("error");
    }
  }

  async function handleDecision(decision: "yes" | "no") {
    if (!threadId) return;
    setPhase("resuming");
    setErrorMessage(null);

    try {
      const res = await fetch(`${apiBaseUrl}/v1/copilot/resume`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ threadId, decision }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || data.error || "Failed to resume");
      }

      setResultMessage(data.executionResult);
      setPhase("completed");
      if (decision === "yes") {
        onActionComplete?.();
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Something went wrong"
      );
      setPhase("error");
    }
  }

  return (
    <div className="space-y-3">
      {phase === "idle" && (
        <button
          onClick={handleDiagnose}
          className="inline-flex items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-400 transition hover:bg-emerald-500/20"
        >
          <span>Diagnose with AI</span>
        </button>
      )}

      {phase === "diagnosing" && (
        <div className="rounded-md border border-zinc-800 bg-zinc-900/60 p-3 text-xs text-zinc-400">
          Analyzing failure logs and endpoint state...
        </div>
      )}

      {phase === "paused" && approval && (
        <div className="space-y-3 rounded-md border border-zinc-700 bg-zinc-950 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              AI Incident Diagnosis
            </span>
            <span className="rounded bg-zinc-800 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
              {approval.proposedAction === "bulk_replay_dlq"
                ? `bulk_replay (${approval.dlqCount} failed)`
                : "replay_delivery"}
            </span>
          </div>

          <DiagnosisSummary raw={approval.summary} />

          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={() => handleDecision("yes")}
              className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-500"
            >
              Approve &amp; Replay
            </button>
            <button
              onClick={() => handleDecision("no")}
              className="rounded-md border border-zinc-700 bg-transparent px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {phase === "resuming" && (
        <div className="rounded-md border border-zinc-800 bg-zinc-900/60 p-3 text-xs text-zinc-400">
          Applying decision...
        </div>
      )}

      {phase === "completed" && resultMessage && (
        <div className="space-y-2 rounded-md border border-zinc-700 bg-zinc-950 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              AI Incident Diagnosis
            </span>
            <span className="rounded bg-zinc-800 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
              {approval ? "completed" : "no_action"}
            </span>
          </div>
          <DiagnosisSummary raw={resultMessage} />
        </div>
      )}

      {phase === "error" && (
        <div className="flex items-center justify-between rounded-md border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
          <span>{errorMessage}</span>
          <button
            onClick={handleDiagnose}
            className="underline hover:text-red-200"
          >
            Retry
          </button>
        </div>
      )}
    </div>
  );
}