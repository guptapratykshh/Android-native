/**
 * API Error handling system
 * Centralizes all error handling logic with status codes and definitions
 */
export interface ApiError {
    code: string;
    message: string;
    statusCode?: number;
    details?: string;
    type: 'NETWORK' | 'AUTH' | 'VALIDATION' | 'SERVER' | 'TIMEOUT' | 'ATS' | 'UNKNOWN';
}
export interface ApiErrorResponse {
    success: false;
    error: string;
    errorCode?: string;
    statusCode?: number;
    type?: string;
}
/**
 * HTTP Status Code definitions
 */
export declare const HTTP_STATUS_CODES: {
    readonly 200: "OK";
    readonly 201: "Created";
    readonly 204: "No Content";
    readonly 400: "Bad Request";
    readonly 401: "Unauthorized";
    readonly 403: "Forbidden";
    readonly 404: "Not Found";
    readonly 408: "Request Timeout";
    readonly 422: "Unprocessable Entity";
    readonly 429: "Too Many Requests";
    readonly 500: "Internal Server Error";
    readonly 502: "Bad Gateway";
    readonly 503: "Service Unavailable";
    readonly 504: "Gateway Timeout";
};
/**
 * Predefined error types and their definitions
 */
export declare const ERROR_TYPES: {
    readonly NETWORK: {
        readonly code: "NETWORK_ERROR";
        readonly message: "Network request failed. Please check your internet connection and try again.";
        readonly type: "NETWORK";
    };
    readonly ATS: {
        readonly code: "ATS_ERROR";
        readonly message: "Network request blocked by iOS App Transport Security. Please configure ATS exceptions in Info.plist for HTTP endpoints, or use HTTPS instead.";
        readonly type: "ATS";
    };
    readonly TIMEOUT: {
        readonly code: "TIMEOUT_ERROR";
        readonly message: "Request timeout. The API server may be slow to respond or unreachable.";
        readonly type: "TIMEOUT";
    };
    readonly AUTH: {
        readonly code: "AUTH_ERROR";
        readonly message: "Authentication failed. Please check your API credentials.";
        readonly type: "AUTH";
    };
    readonly SERVER: {
        readonly code: "SERVER_ERROR";
        readonly message: "Server error occurred. Please try again later.";
        readonly type: "SERVER";
    };
    readonly VALIDATION: {
        readonly code: "VALIDATION_ERROR";
        readonly message: "Invalid request data. Please check your input.";
        readonly type: "VALIDATION";
    };
    readonly UNKNOWN: {
        readonly code: "UNKNOWN_ERROR";
        readonly message: "An unknown error occurred. Please try again.";
        readonly type: "UNKNOWN";
    };
};
/**
 * Enhanced error handler that categorizes and formats errors
 */
export declare class ApiErrorHandler {
    /**
     * Handle HTTP response errors
     */
    static handleHttpError(response: Response, responseData?: any): ApiError;
    /**
     * Handle network and other runtime errors
     */
    static handleRuntimeError(error: Error, apiBaseUrl?: string): ApiError;
    /**
     * Format error for API response
     */
    static formatErrorResponse(apiError: ApiError): ApiErrorResponse;
    /**
     * Main error processing method
     */
    static processApiError(error: any, response?: Response, apiBaseUrl?: string): Promise<ApiErrorResponse>;
}
/**
 * Convenience function for processing API errors
 */
export declare const processApiError: (error: any, response?: Response, apiBaseUrl?: string) => Promise<ApiErrorResponse>;
/**
 * Type guard to check if a response is an error response
 */
export declare const isApiErrorResponse: (response: any) => response is ApiErrorResponse;
//# sourceMappingURL=api.error.d.ts.map