import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { calculateNextAttemptAt } from "../src/retry/backoff.js";
describe("calculateNextAttemptAt", () => {
    const fixedNow = new Date("2026-11-20T00:00:00.000Z").getTime();
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(fixedNow);
    });
    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });
    it("computes exponential delays with 0% to 25% jitter", () => {
        // Attempt 1: 5000ms base + 0..1250ms jitter
        vi.spyOn(Math, "random").mockReturnValue(0);
        expect(calculateNextAttemptAt(1).getTime() - fixedNow).toBe(5000);
        // Attempt 3: 5000 * 2^2 = 20000ms, max jitter (1.0 -> +25% = 25000ms)
        vi.spyOn(Math, "random").mockReturnValue(1);
        expect(calculateNextAttemptAt(3).getTime() - fixedNow).toBe(25000);
    });
    it("caps delay at maxDelayMs before applying jitter", () => {
        vi.spyOn(Math, "random").mockReturnValue(0);
        const next = calculateNextAttemptAt(20, { baseDelayMs: 5000, maxDelayMs: 60_000 });
        expect(next.getTime() - fixedNow).toBe(60_000);
    });
});
//# sourceMappingURL=backoff.test.js.map