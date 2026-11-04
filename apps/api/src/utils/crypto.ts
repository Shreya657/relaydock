import crypto from "crypto"

export function generateApiKey() {
  const randomBytes = crypto.randomBytes(24).toString("hex");
  const rawKey = `rd_live_${randomBytes}`;
  const keyPrefix = rawKey.slice(0, 15)


  const keyHash = hashApiKey(rawKey);

  return { rawKey, keyPrefix, keyHash };
}

export function hashApiKey(key: string): string {
  return crypto.createHash("sha256").update(key).digest("hex");
}

export function generateEndpointSecret(): string {
  const randomBytes = crypto.randomBytes(24).toString("hex");
  return `whsec_${randomBytes}`;
}