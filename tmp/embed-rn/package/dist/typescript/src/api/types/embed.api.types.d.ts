export type RegisterRequest = {
    apiKey: string;
    embedUrl?: string;
};
export type UpdateDataRequest = {
    eventKey: string;
    data: Record<string, any>;
};
export type TokenDetails = {
    token: string;
    expiresAt: number;
    apiKey: string;
    config: Record<string, any>;
    server_url: string;
};
export type ApiResponse<T> = {
    success: boolean;
    data?: T;
    error?: string;
};
//# sourceMappingURL=embed.api.types.d.ts.map