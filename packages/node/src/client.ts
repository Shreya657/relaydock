import { EventsResource } from "./events";
import { WebhooksResource } from "./security";
import type { RelayDockOptions } from "./types";

export class RelayDock {
  public events: EventsResource;
  public webhooks: WebhooksResource;
  public static webhooks = new WebhooksResource();

  constructor(options: RelayDockOptions) {
    if (!options.apiKey) {
      throw new Error("RelayDock SDK error: 'apiKey' is required");
    }

    this.events = new EventsResource(options);
    this.webhooks = new WebhooksResource();
  }
}