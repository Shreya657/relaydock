export interface RelayDockOptions {
  apiKey: string;
  baseUrl?: string;
  timeoutMs?: number;
}

export interface SendEventOptions {
  eventType: string;
  payload: Record<string, any>;
  idempotencyKey?: string;
}

export interface SendEventResponse {
  success: boolean;
  eventId: string;
  deliveriesCount: number;
  idempotentReplay?: boolean;
}

export interface VerifySignatureOptions {
  payload: string | Buffer | Record<string, any>;
  signatureHeader: string | undefined | null;
  secret: string;
  toleranceSeconds?: number; // Default: 300s (5 minutes)
}

export interface VerifyOptions {
  toleranceSeconds?: number;
}