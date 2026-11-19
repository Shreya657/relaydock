import { describe, it, expect, vi, afterEach } from "vitest";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { forwardToLocalhost } from "../src/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cliEntry = path.resolve(__dirname, "../src/index.ts");

function runCli(args: string[]) {
  return execFileSync(process.execPath, ["--import", "tsx", cliEntry, ...args], {
    env: { ...process.env, VITEST: "false" },
    encoding: "utf-8",
  });
}

describe("relaydock CLI", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("prints help output and quickstart examples via --help", () => {
    const output = runCli(["--help"]);

    expect(output).toContain("RelayDock CLI");
    expect(output).toContain("listen");
    expect(output).toContain("guide");
  });

  it("prints onboarding steps via `relaydock guide`", () => {
    const output = runCli(["guide"]);

    expect(output).toContain("Local Webhook Tunnel Guide");
    expect(output).toContain("Inbound Sources");
  });

  it("forwards webhook payload to localhost (stripping hop-by-hop headers) and posts /ack", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("ok", { status: 200 }))
      .mockResolvedValueOnce(new Response('{"ok":true}', { status: 200 }));

    await forwardToLocalhost(
      {
        id: "in_evt_1",
        sourceId: "src_id_1",
        sourceToken: "src_abc",
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-stripe-signature": "t=123,v1=sig",
          host: "api.relaydock.dev",
          "content-length": "42",
          connection: "keep-alive",
        },
        query: null,
        rawBody: '{"type":"charge.succeeded"}',
        contentType: "application/json",
        createdAt: new Date().toISOString(),
        isReplay: true,
      },
      "http://localhost:3000/api/webhooks",
      "http://localhost:4000",
      "rk_live_test123"
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);

    // 1st call: local target URL with hop-by-hop headers stripped
    const [targetUrl, targetInit] = fetchMock.mock.calls[0]!;
    expect(targetUrl).toBe("http://localhost:3000/api/webhooks");
    const forwardedHeaders = targetInit?.headers as Record<string, string>;
    expect(forwardedHeaders["x-stripe-signature"]).toBe("t=123,v1=sig");
    expect(forwardedHeaders["host"]).toBeUndefined();
    expect(forwardedHeaders["content-length"]).toBeUndefined();
    expect(forwardedHeaders["connection"]).toBeUndefined();

    // 2nd call: /ack callback to RelayDock API
    const [ackUrl, ackInit] = fetchMock.mock.calls[1]!;
    expect(ackUrl).toBe("http://localhost:4000/v1/inbound/events/in_evt_1/ack");
    const ackBody = JSON.parse(ackInit?.body as string);
    expect(ackBody.statusCode).toBe(200);
    expect(ackBody.isReplay).toBe(true);
  });
});