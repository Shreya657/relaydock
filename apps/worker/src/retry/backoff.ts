export interface BackoffConfig {
  baseDelayMs?: number; // Initial wait time (default: 5 seconds)
  maxDelayMs?: number;  // Maximum wait cap (default: 1 hour)
}

export function calculateNextAttemptAt(
  attemptNo: number,
  config: BackoffConfig = {}
): Date {
  const baseDelay = config.baseDelayMs ?? 5000; // Default to 5 seconds
  const maxDelay = config.maxDelayMs ?? 3600000; // Default to 1 hour

  // Exponential backoff: baseDelay * 2^(attemptNo - 1)
  const exponentialDelay = baseDelay * Math.pow(2, attemptNo - 1);
  const cappedDelay = Math.min(exponentialDelay, maxDelay);

  // Add random jitter (0% to 25% of capped delay)
  const jitter = Math.random() * 0.25 * cappedDelay;
  const totalDelayMs = Math.floor(cappedDelay + jitter);

  return new Date(Date.now() + totalDelayMs);
}