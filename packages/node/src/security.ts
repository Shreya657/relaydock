import crypto from "node:crypto";
import type { VerifyOptions, VerifySignatureOptions } from "./types";

export class WebhookVerificationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WebhookVerificationError";
  }
}

export function verifySignature(options: VerifySignatureOptions): boolean {
  const { payload, signatureHeader, secret, toleranceSeconds = 300 } = options;

  if (!signatureHeader || typeof signatureHeader !== "string" || !secret) {
    return false;
  }

  // Parse header format: "t=1700000000,v1=new_sig,v1=old_sig"
  const parts = signatureHeader.split(",");
  let timestampStr: string | null = null;
  const receivedHmacs: string[] = [];

  for (const part of parts) {
    const [key, value] = part.trim().split("=");
    if (key === "t" && value) timestampStr = value;
    if (key === "v1" && value) receivedHmacs.push(value);
  }

  if (!timestampStr || receivedHmacs.length === 0) {
    return false;
  }

  const timestamp = parseInt(timestampStr, 10);
  if (Number.isNaN(timestamp)) {
    return false;
  }

  // Prevent replay attacks by checking timestamp drift
  const now = Math.floor(Date.now() / 1000);
  if (toleranceSeconds > 0 && Math.abs(now - timestamp) > toleranceSeconds) {
    return false;
  }

  // Safely normalize rawBody (Buffer, string, or parsed JSON object)
  let payloadString: string;
  if (Buffer.isBuffer(payload)) {
    payloadString = payload.toString("utf8");
  } else if (typeof payload === "string") {
    payloadString = payload;
  } else {
    payloadString = JSON.stringify(payload);
  }

  const signaturePayload = `${timestamp}.${payloadString}`;
  const expectedHmac = crypto
    .createHmac("sha256", secret)
    .update(signaturePayload)
    .digest("hex");

  const expectedBuffer = Buffer.from(expectedHmac, "hex");

  // Timing-safe comparison across ALL v1 signatures (supports secret rotation grace periods)
  return receivedHmacs.some((receivedHmac) => {
    try {
      const receivedBuffer = Buffer.from(receivedHmac, "hex");
      if (expectedBuffer.length !== receivedBuffer.length) {
        return false;
      }
      return crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
    } catch {
      return false;
    }
  });
}

export class WebhooksResource {
  
  //   Verifies the HMAC-SHA256 webhook signature and parses the JSON payload.
  //  Throws `WebhookVerificationError` if invalid or expired.
   
  verify<T = Record<string, any>>(
    rawBody: string | Buffer,
    signatureHeader: string | undefined | null,
    endpointSecret: string,
    options?: VerifyOptions
  ): T {
    const isValid = verifySignature({
      payload: rawBody,
      signatureHeader,
      secret: endpointSecret,
      toleranceSeconds: options?.toleranceSeconds,
    });

    if (!isValid) {
      throw new WebhookVerificationError(
        "Invalid or expired RelayDock webhook signature"
      );
    }

    const bodyString = Buffer.isBuffer(rawBody)
      ? rawBody.toString("utf8")
      : rawBody;

    return JSON.parse(bodyString) as T;
  }
}