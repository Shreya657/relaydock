import { EventEmitter } from "node:events";

export interface InboundStreamPayload {
  id: string;
  sourceId: string;
  sourceToken: string;
  method: string;
  headers: Record<string, string | string[] | undefined>;
  query: Record<string, unknown> | null;
  rawBody: string;
  contentType: string | null;
  createdAt: string;
  isReplay?: boolean;
}

class InboundEventBus extends EventEmitter {
  publish(sourceToken: string, event: InboundStreamPayload) {
    this.emit(`source:${sourceToken}`, event);
  }

  subscribe(
    sourceToken: string,
    listener: (event: InboundStreamPayload) => void
  ): () => void {
    const channel = `source:${sourceToken}`;
    this.on(channel, listener);
    return () => {
        // Unsubscribe the listener when the returned function is called(clean up to prevent leaked ram)
      this.off(channel, listener);
    };
  }
}

export const inboundBus = new InboundEventBus();
// Prevent MaxListenersExceededWarning if many CLI terminals listen simultaneously
inboundBus.setMaxListeners(100);