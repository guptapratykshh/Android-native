/**
 * @file EmbedButton.helpers.ts
 * @description Helper functions and utilities for the EmbedButton component
 */
export declare const SCREEN_WIDTH: number, SCREEN_HEIGHT: number;
/** Bottom inset when expanded so host app footer remains visible */
export declare const FOOTER_SAFE_INSET = 80;
/**
 * Darkens a hex or rgba color by the given factor (0–1).
 * Returns a darker shade suitable for use as a gradient end color.
 */
export declare const darkenColor: (color: string, factor?: number) => string;
export declare const BUTTON_DIMENSIONS: {
    readonly WIDTH: 60;
    readonly HEIGHT: 60;
    readonly EXPANDED_WIDTH: number;
    /** Height of the card when input section is expanded (connected state) */
    readonly EXPANDED_VERTICAL_HEIGHT: 520;
    /** Height of the input area when expanded */
    readonly INPUT_SECTION_HEIGHT: 280;
};
export declare const ICON_URLS: {
    readonly MIC_ON: "https://revrag-dev.s3.ap-south-1.amazonaws.com/Avatars/Mute+button.png";
    readonly MIC_OFF: "https://revrag-dev.s3.ap-south-1.amazonaws.com/Avatars/unmute.png";
    readonly END_CALL: "https://revrag-dev.s3.ap-south-1.amazonaws.com/Avatars/end+button.png";
    readonly AMPLIFY_ANIMATION: "https://revrag-dev.s3.ap-south-1.amazonaws.com/Avatars/amplify.json";
    readonly CLOSE_ICON: "https://revrag-dev.s3.ap-south-1.amazonaws.com/Avatars/close.png";
};
export declare const DEFAULT_GRADIENT_COLORS: string[];
export declare const DEFAULT_POPUP_DELAY_MS = 15000;
export interface AgentTextContentConfig {
    agentName: string;
    agentType: string;
    buttonText: string;
}
export interface CollapsedViewConfig {
    isCollapsed: boolean;
    inactivityBehavior: 'show_popup' | 'auto_trigger' | 'none';
    tooltipMessage: string;
    nudgeDelay: number;
}
export interface ColorPaletteConfig {
    backgroundColor: string;
    borderColor: string;
    borderRadius: number;
    buttonColor: string;
    buttonTextColor: string;
    fillType: string;
    grad1: string;
    grad2: string;
    textColor: string;
    tooltipBackgroundColor: string;
    tooltipTextColor: string;
}
export interface FieldError {
    hasError: boolean;
    message: string;
}
export interface ErrorsConfig {
    agentName: FieldError;
    agentType: FieldError;
    borderRadius: FieldError;
    buttonText: FieldError;
}
export interface PositionConfig {
    bottomPadding: number;
    rightPadding: number;
    widgetPosition: string;
}
export interface AgentAvatarConfig {
    avatarUrl: string;
    avatarType: string;
}
export interface ConfigData {
    agentAvatar?: AgentAvatarConfig;
    agentTextContent?: AgentTextContentConfig;
    collapsedView?: CollapsedViewConfig;
    colorPalette?: ColorPaletteConfig;
    errors?: ErrorsConfig;
    position?: PositionConfig;
}
/**
 * Safely parse delay value to ensure it's a valid number
 */
export declare const parseDelayMs: (delay: number | string | undefined) => number;
/**
 * Format seconds to MM:SS format
 */
export declare const formatDuration: (seconds: number) => string;
/**
 * Calculate the max X position for button drag constraints
 */
export declare const calculateMaxX: (isOpen: boolean) => number;
/**
 * Calculate the max Y position for button drag constraints
 */
export declare const calculateMaxY: () => number;
/**
 * Clamp a value between a min and max
 */
export declare const clamp: (value: number, min: number, max: number) => number;
//# sourceMappingURL=EmbedButton.helpers.d.ts.map