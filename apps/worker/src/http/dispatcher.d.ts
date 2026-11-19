export interface DispatchOptions {
    url: string;
    payload: Record<string, any>;
    secret: string;
    previousSecret?: string | null;
    previousSecretExpiresAt?: Date | null;
    eventId: string;
    deliveryId: string;
    timeoutMs?: number;
}
export interface DispatchResult {
    statusCode: number | null;
    headers: Record<string, string>;
    responseBody: string | null;
    latencyMs: number;
    error: string | null;
}
export declare function buildSignatureHeader(timestamp: number, rawBody: string, endpoint: {
    secret: string;
    previousSecret?: string | null | undefined;
    previousSecretExpiresAt?: Date | null | undefined;
}): string;
export declare function generateHmacSignature(payloadString: string, secret: string, timestamp: number): string;
export declare function dispatchWebhook(options: DispatchOptions): Promise<DispatchResult>;
//# sourceMappingURL=dispatcher.d.ts.map