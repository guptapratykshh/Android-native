export declare const setAgentData: (data: Record<string, any>, key?: string) => Promise<void>;
export declare const getAgentData: (key?: string) => Promise<any>;
export declare const deleteFromDetail: (key: string) => Promise<void>;
/** Clears the in-memory cache (e.g. on logout or user change). Does not touch AsyncStorage. */
export declare const clearStorageCache: () => void;
//# sourceMappingURL=store.key.d.ts.map