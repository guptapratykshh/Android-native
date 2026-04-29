/**
 * Click Event Tracker
 * Patches click/press events when the widget is visible. Only handles (logs/sends) events
 * on screens where the Embed widget is visible. Triggered internally from EmbedProvider.
 */
import React from 'react';
export interface ClickEventData {
    /** Stable element id (testID, id, name, accessibilityLabel or generated) */
    elementId: string;
    /** When the click occurred (ISO string) */
    timestamp: string;
    /** Event type identifier */
    type: 'press';
    /** Component that received the press */
    component: string;
    /** Sequential click count for this session */
    clickSequence: number;
}
export declare let clickCounter: number;
/**
 * Called by EmbedProvider when the widget is shown or hidden on the current screen.
 * Only click events on screens where the widget is visible are handled (logged/sent).
 */
export declare function setWidgetVisible(visible: boolean): void;
/**
 * Test-only: invokes handleTrackedClick with given data. Used by tests to assert
 * widget visibility and elementId gating without rendering touchables.
 */
export declare function __testHandleTrackedClick(data: ClickEventData): void;
/**
 * Installs the click event tracker by patching React Native touchable components.
 * Call once early in the application (e.g. in your root component or index).
 * Safe to call multiple times; skips components already patched.
 */
export declare function install(): void;
/**
 * Returns whether the click event tracker is currently installed.
 */
export declare function isClickTrackerInstalled(): boolean;
/**
 * Returns the element registry (for tests or downstream use).
 */
export declare function getElementRegistry(): {
    _map: Map<string, {
        id: string;
        ref: React.RefObject<unknown>;
        type: string;
        props: any;
    }>;
    register(id: string, data: {
        id: string;
        ref: React.RefObject<unknown>;
        type: string;
        props: any;
    }): void;
    unregister(id: string): void;
    update(id: string, updates: {
        props?: any;
        label?: string;
        testID?: string;
        name?: string;
    }): void;
    get(id: string): {
        id: string;
        ref: React.RefObject<unknown>;
        type: string;
        props: any;
    } | undefined;
};
//# sourceMappingURL=clickEventTracker.d.ts.map