import type { RelayDockOptions, SendEventOptions, SendEventResponse } from "./types";

export class EventsResource {
  private options: RelayDockOptions;

  constructor(options: RelayDockOptions) {
    this.options = options;
  }

  async send(params: SendEventOptions): Promise<SendEventResponse> {
    const baseUrl = this.options.baseUrl || "http://localhost:3001";
    const url = `${baseUrl.replace(/\/$/, "")}/v1/events`;
    const timeoutMs = this.options.timeoutMs ?? 10000;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${this.options.apiKey}`,
      "User-Agent": "@relaydock/node-sdk/1.0.0",
    };

    if (params.idempotencyKey) {
      headers["X-Idempotency-Key"] = params.idempotencyKey;
    }

    try {
      const response = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          eventType: params.eventType,
          payload: params.payload,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = await response.json() as any;

      if (!response.ok) {
        throw new Error(
          `RelayDock API Error (${response.status}): ${data.message || data.error || "Unknown error"}`
        );
      }

      return {
        success: true,
        eventId: data.data.eventId,
        deliveriesCount: data.data?.deliveriesCount ??
    data.data?.deliveriesCreated ??
    data.deliveriesCount ??
    0,
      };
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (err.name === "AbortError") {
        throw new Error(`RelayDock API request timed out after ${timeoutMs}ms`);
      }
      throw err;
    }
  }
}