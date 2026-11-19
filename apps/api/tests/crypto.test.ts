import { describe, it, expect } from "vitest";
import {
  generateApiKey,
  hashApiKey,
  generateEndpointSecret,
} from "../src/utils/crypto.js";

describe("crypto utilities", () => {
  it("generates a prefixed API key with matching SHA-256 hash", () => {
    const { rawKey, keyPrefix, keyHash } = generateApiKey();

    expect(rawKey.startsWith("rd_live_")).toBe(true);
    expect(rawKey).toHaveLength(8 + 48); 
    expect(keyPrefix).toBe(rawKey.slice(0, 15));
    expect(keyHash).toBe(hashApiKey(rawKey));
  });

  it("produces deterministic SHA-256 hashes for identical inputs", () => {
    const hash1 = hashApiKey("rd_live_test123");
    const hash2 = hashApiKey("rd_live_test123");
    const hash3 = hashApiKey("rd_live_other");

    expect(hash1).toBe(hash2);
    expect(hash1).not.toBe(hash3);
  });

  it("generates whsec_ prefixed endpoint signing secrets", () => {
    const secret = generateEndpointSecret();

    expect(secret.startsWith("whsec_")).toBe(true);
    expect(secret).toHaveLength(6 + 48);
  });
});