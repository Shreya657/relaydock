import { EventsResource } from "./events";
import type { RelayDockOptions } from "./types";

export class RelayDock {
  public events: EventsResource;

  constructor(options: RelayDockOptions) {
    if (!options.apiKey) {
      throw new Error("RelayDock SDK error: 'apiKey' is required");
    }

    this.events = new EventsResource(options);
  }
}