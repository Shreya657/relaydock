export interface ClaimedJob {
    deliveryId: string;
    eventId: string;
    endpointId: string;
    eventType: string;
    payload: Record<string, any>;
    targetUrl: string;
    secret: string;
    previousSecret?: string | null;
    previousSecretExpiresAt?: Date | null;
    attemptsCount: number;
    maxAttempts: number;
}
export declare function claimDueDeliveries(batchSize?: number): Promise<ClaimedJob[]>;
//# sourceMappingURL=poller.d.ts.map