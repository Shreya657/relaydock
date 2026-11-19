export interface BackoffConfig {
    baseDelayMs?: number;
    maxDelayMs?: number;
}
export declare function calculateNextAttemptAt(attemptNo: number, config?: BackoffConfig): Date;
//# sourceMappingURL=backoff.d.ts.map