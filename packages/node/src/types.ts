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
}

export interface VerifySignatureOptions {
  payload: string | Record<string, any>;
  signatureHeader: string;
  secret: string;
  toleranceSeconds?: number; // Maximum allowed age of request to prevent replay attacks (default 300s)
}