import crypto from "crypto";

export interface DispatchOptions {
  url: string;
  payload: Record<string, any>;
  secret: string;
  previousSecret?: string | null;
  previousSecretExpiresAt?: Date | null;
  eventId: string;
  deliveryId: string;
  timeoutMs?: number;
}

export interface DispatchResult {
  statusCode: number | null;
  headers: Record<string, string>;
  responseBody: string | null;
  latencyMs: number;
  error: string | null;
}


export function buildSignatureHeader(
  timestamp: number,
  rawBody: string,
  endpoint: {
    secret: string;
    previousSecret?: string | null | undefined;
    previousSecretExpiresAt?: Date | null | undefined;
  }
): string {
  const signedPayload = `${timestamp}.${rawBody}`;

  const primarySig = crypto
    .createHmac("sha256", endpoint.secret)
    .update(signedPayload)
    .digest("hex");

  const signatures = [`v1=${primarySig}`];

  const hasValidGraceSecret =
    endpoint.previousSecret &&
    endpoint.previousSecretExpiresAt &&
    new Date(endpoint.previousSecretExpiresAt) > new Date();

  if (hasValidGraceSecret) {
    const previousSig = crypto
      .createHmac("sha256", endpoint.previousSecret!)
      .update(signedPayload)
      .digest("hex");
    signatures.push(`v1=${previousSig}`);
  }

  return `t=${timestamp},${signatures.join(",")}`;
}

export function generateHmacSignature(
  payloadString: string,
  secret: string,
  timestamp: number
): string {
  const signaturePayload = `${timestamp}.${payloadString}`;
  const hmac = crypto.createHmac("sha256", secret).update(signaturePayload).digest("hex");
  return `t=${timestamp},v1=${hmac}`;
}

export async function dispatchWebhook(options: DispatchOptions): Promise<DispatchResult> {
  const { url, payload, secret,previousSecret, previousSecretExpiresAt, eventId, deliveryId, timeoutMs = 10000 } = options;

  const payloadString = JSON.stringify(payload);
  const timestamp = Math.floor(Date.now() / 1000);
const signature = buildSignatureHeader(timestamp, payloadString, {
    secret,
    previousSecret,
    previousSecretExpiresAt,
  });
  const reqHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": "RelayDock-Worker/1.0",
    "X-RelayDock-Event-Id": eventId,
    "X-RelayDock-Delivery-Id": deliveryId,
    "X-RelayDock-Signature": signature,
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs); // Set up a timeout to abort the request if it takes too long

  const startTime = performance.now();

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: reqHeaders,
      body: payloadString,
      signal: controller.signal, // Pass the AbortController's signal to the fetch request
    });
    
//Calculate execution time in milliseconds
    const endTime = performance.now();
    const latencyMs = Math.round(endTime - startTime);
    clearTimeout(timeoutId);

    // Truncate response body to 2KB max for database safety
    const rawBody = await response.text();
    const truncatedBody = rawBody.slice(0, 2048);

    return {
      statusCode: response.status,
      headers: reqHeaders,
      responseBody: truncatedBody || null,
      latencyMs,
      error: response.ok ? null : `HTTP Error ${response.status}`,
    };
  } catch (err: any) {
    const endTime = performance.now();
    const latencyMs = Math.round(endTime - startTime);
    clearTimeout(timeoutId);

    let errorMsg = err.message || "Network request failed";
    if (err.name === "AbortError") {
      errorMsg = `Request timed out after ${timeoutMs}ms`;
    }

    return {
      statusCode: null,
      headers: reqHeaders,
      responseBody: null,
      latencyMs,
      error: errorMsg,
    };
  }
}