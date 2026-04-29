/**
 * Validation helpers for Embed events
 */
import type { EventPayload } from '../utils/constant';
/**
 * Validates event key is valid
 * @param eventKey - The event key to validate
 * @throws Error if event key is invalid
 */
export declare function validateEventKey(eventKey: string): void;
/**
 * Validates analytics events have required event_name
 * @param paramsData - The event payload to validate
 * @throws Error if analytics event is missing event_name
 */
export declare function validateAnalyticsEvent(paramsData: EventPayload): void;
//# sourceMappingURL=embed.validators.d.ts.map