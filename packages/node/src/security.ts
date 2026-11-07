import crypto from "node:crypto";
import type { VerifySignatureOptions } from "./types";

export function verifySignature(options: VerifySignatureOptions): boolean {
  const { payload, signatureHeader, secret, toleranceSeconds = 300 } = options;

  if (!signatureHeader || typeof signatureHeader !== "string") {
    return false;
  }

  // Parse header format: "t=1700000000,v1=a1b2c3d4..."
  const parts = signatureHeader.split(",");
  let timestampStr: string | null = null;
  let receivedHmac: string | null = null;

  for (const part of parts) {
    const [key, value] = part.split("=");
    if (key === "t") timestampStr = value;
    if (key === "v1") receivedHmac = value;
  }

  if (!timestampStr || !receivedHmac) {
    return false;
  }

  const timestamp = parseInt(timestampStr, 10);
  if (isNaN(timestamp)) {
    return false;
  }

  // Prevent replay attacks by checking timestamp age
  const now = Math.floor(Date.now() / 1000);
  if (toleranceSeconds > 0 && Math.abs(now - timestamp) > toleranceSeconds) {
    return false;
  }

  // Convert object payload back to string if needed
  const payloadString =
    typeof payload === "string" ? payload : JSON.stringify(payload);

  const signaturePayload = `${timestamp}.${payloadString}`;
  const expectedHmac = crypto
    .createHmac("sha256", secret)
    .update(signaturePayload)
    .digest("hex");

  // Timing-safe buffer comparison to prevent timing side-channel attacks
  try {
    const expectedBuffer = Buffer.from(expectedHmac, "hex");
    const receivedBuffer = Buffer.from(receivedHmac, "hex");

    if (expectedBuffer.length !== receivedBuffer.length) {
      return false;
    }

    return crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
  } catch {
    return false;
  }
}