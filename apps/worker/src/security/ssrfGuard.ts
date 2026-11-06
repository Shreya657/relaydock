import dns from "node:dns/promises";
import net from "net";

// Block loopback, private RFC-1918, link-local, and cloud metadata ranges
const BLOCKED_IP_REGEXES = [
  /^127\./,                         // Loopback IPv4 (127.0.0.0/8)
  /^10\./,                          // Private class A (10.0.0.0/8)
  /^172\.(1[6-9]|2[0-9]|3[0-1])\./, // Private class B (172.16.0.0/12)
  /^192\.168\./,                    // Private class C (192.168.0.0/16)
  /^169\.254\./,                    // Link-local / AWS/GCP Metadata (169.254.0.0/16)
  /^0\./,                           // Current network (0.0.0.0/8)
  /^::1$/,                          // IPv6 Loopback
  /^fc00:/,                         // IPv6 Unique Local Address
  /^fe80:/,                         // IPv6 Link-Local Address
];

export function isIpBlocked(ip: string): boolean {
  return BLOCKED_IP_REGEXES.some((regex) => regex.test(ip));
}

export async function validateDestinationUrl(targetUrl: string): Promise<{ safeIp: string }> {
  let parsedUrl: URL;

  try {
    parsedUrl = new URL(targetUrl);
  }catch {
    throw new Error("INVALID_URL: Target destination is not a valid URL");
  }

  // enforce http and https
  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new Error(`UNSUPPORTED_PROTOCOL: Only http and https protocols are supported (${parsedUrl.protocol})`);
  }

  const hostname = parsedUrl.hostname;

  // IP address validation
  if (net.isIP(hostname)) {
    if (isIpBlocked(hostname)) {
      throw new Error(`SSRF_BLOCKED: Outbound request to blocked IP range (${hostname}) is forbidden`);
    }
    return { safeIp: hostname };
  }

  // resolve hostname via DNS
  try {
    const addresses = await dns.lookup(hostname, { all: true });

    if (!addresses || addresses.length === 0) {
      throw new Error(`DNS_RESOLUTION_FAILED: Could not resolve hostname (${hostname})`);
    }

    // Verify no resolved IPs match blocked ranges
    for (const record of addresses) {
      if (isIpBlocked(record.address)) {
        throw new Error(
          `SSRF_BLOCKED: Hostname (${hostname}) resolved to blocked IP (${record.address})`
        );
      }
    }

    return { safeIp: addresses[0]!.address };
  } catch (error: any) {
    if (error.message.startsWith("SSRF_BLOCKED")) {
      throw error;
    }
    throw new Error(`DNS_RESOLUTION_FAILED: Failed to resolve ${hostname} - ${error.message}`);
  }
}