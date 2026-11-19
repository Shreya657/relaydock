import { describe, it, expect } from "vitest";
import { isEventSubscribed } from "../src/utils/eventMatcher.js";

describe("isEventSubscribed", () => {
  it("matches everything when wildcard '*' is present", () => {
    expect(isEventSubscribed(["*"], "payment.succeeded")).toBe(true);
    expect(isEventSubscribed(["user.created", "*"], "order.shipped")).toBe(true);
  });

  it("matches exact event names", () => {
    expect(isEventSubscribed(["payment.succeeded", "payment.failed"], "payment.succeeded")).toBe(true);
    expect(isEventSubscribed(["payment.succeeded"], "payment.failed")).toBe(false);
  });

  it("matches namespace wildcards like 'payment.*'", () => {
    expect(isEventSubscribed(["payment.*"], "payment.succeeded")).toBe(true);
    expect(isEventSubscribed(["payment.*"], "payment.refund.created")).toBe(true);
    expect(isEventSubscribed(["payment.*"], "payment_intent.created")).toBe(false);
    expect(isEventSubscribed(["payment.*"], "user.created")).toBe(false);
  });

  it("returns false for empty filter arrays", () => {
    expect(isEventSubscribed([], "payment.succeeded")).toBe(false);
  });
});