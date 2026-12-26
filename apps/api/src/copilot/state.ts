import { Annotation } from "@langchain/langgraph";

export type IncidentDelivery = {
  id: string;
  endpointId: string;
  endpointUrl: string;
  eventType: string;
  status: string;
  statusCode: number | null;
  error: string | null;
  latencyMs: number | null;
  isDisabled: boolean;
  disabledReason: string | null;
  consecutiveFailures: number;
  previousSecretExpiresAt: string | null;
  dlqCount: number;
};

export type ProposedAction = "replay_delivery" | "bulk_replay_dlq" | "no_action";

export const CopilotState = Annotation.Root({
  deliveryId: Annotation<string>({
    reducer: (_curr, update) => update,
    default: () => "",
  }),
  delivery: Annotation<IncidentDelivery | null>({
    reducer: (_curr, update) => update,
    default: () => null,
  }),
  diagnostics: Annotation<string[]>({
    reducer: (curr, update) => curr.concat(update),
    default: () => [],
  }),
  summary: Annotation<string>({
    reducer: (_curr, update) => update,
    default: () => "",
  }),
  proposedAction: Annotation<ProposedAction>({
    reducer: (_curr, update) => update,
    default: () => "no_action",
  }),
  approved: Annotation<boolean>({
    reducer: (_curr, update) => update,
    default: () => false,
  }),
  executionResult: Annotation<string>({
    reducer: (_curr, update) => update,
    default: () => "",
  }),
});