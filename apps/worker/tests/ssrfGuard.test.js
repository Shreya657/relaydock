import { describe, it, expect } from "vitest";
import { isIpBlocked, validateDestinationUrl } from "../src/security/ssrfGuard.js";
describe("ssrfGuard", () => {
    describe("isIpBlocked", () => {
        it("blocks loopback, RFC-1918 private, link-local, and cloud metadata IPs", () => {
            expect(isIpBlocked("127.0.0.1")).toBe(true);
            expect(isIpBlocked("10.0.0.5")).toBe(true);
            expect(isIpBlocked("172.16.0.1")).toBe(true);
            expect(isIpBlocked("172.31.255.255")).toBe(true);
            expect(isIpBlocked("192.168.1.1")).toBe(true);
            expect(isIpBlocked("169.254.169.254")).toBe(true);
            expect(isIpBlocked("0.0.0.0")).toBe(true);
            expect(isIpBlocked("::1")).toBe(true);
            expect(isIpBlocked("fc00::1")).toBe(true);
            expect(isIpBlocked("fe80::1")).toBe(true);
        });
        it("allows public IPv4 addresses and non-private 172.x ranges", () => {
            expect(isIpBlocked("8.8.8.8")).toBe(false);
            expect(isIpBlocked("1.1.1.1")).toBe(false);
            expect(isIpBlocked("172.15.255.255")).toBe(false);
            expect(isIpBlocked("172.32.0.1")).toBe(false);
        });
    });
    describe("validateDestinationUrl", () => {
        it("rejects malformed URLs and non-HTTP(S) protocols", async () => {
            await expect(validateDestinationUrl("not-a-url")).rejects.toThrow("INVALID_URL");
            await expect(validateDestinationUrl("file:///etc/passwd")).rejects.toThrow("UNSUPPORTED_PROTOCOL");
            await expect(validateDestinationUrl("ftp://example.com/file")).rejects.toThrow("UNSUPPORTED_PROTOCOL");
        });
        it("blocks direct private IP destinations", async () => {
            await expect(validateDestinationUrl("http://127.0.0.1:3000/webhook")).rejects.toThrow("SSRF_BLOCKED");
            await expect(validateDestinationUrl("http://169.254.169.254/latest/meta-data")).rejects.toThrow("SSRF_BLOCKED");
        });
        it("accepts valid public IP destinations", async () => {
            const result = await validateDestinationUrl("https://8.8.8.8/webhook");
            expect(result).toEqual({ safeIp: "8.8.8.8" });
        });
    });
});
//# sourceMappingURL=ssrfGuard.test.js.map