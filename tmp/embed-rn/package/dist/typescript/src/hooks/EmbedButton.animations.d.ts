/**
 * @file EmbedButton.animations.ts
 * @description Animation logic and hooks for the EmbedButton component
 */
declare const useSharedValue: any, useAnimatedReaction: any, runOnJS: any, Animated: any;
export { Animated, useSharedValue, useAnimatedReaction, runOnJS };
/**
 * Hook to initialize and manage all animation shared values
 */
export declare const useAnimationValues: () => {
    isPressed: any;
    offset: any;
    start: any;
    menuAnimation: any;
    buttonWidth: any;
    buttonScale: any;
    buttonHeight: any;
    inputSectionProgress: any;
};
/**
 * Hook to handle button expand/collapse animations.
 * When expandDirection is 'left', animates offset.x so the left edge stays
 * fixed and the button expands right-to-left (left to right growth).
 * When expandDirection is 'right', keeps offset.x at 0 (right edge fixed,
 * expands right-to-left from user perspective).
 */
export declare const useButtonAnimations: (isOpen: boolean, menuAnimation: any, buttonWidth: any, offset: any, start: any, expandDirection: "left" | "right") => void;
/**
 * When showInputSection is true (agent connected), animates button height to
 * vertical expanded size and input section progress to 1 for vertical expansion.
 */
export declare const useInputSectionAnimations: (showInputSection: boolean, inputSectionProgress: any, buttonHeight: any) => void;
/**
 * Hook to handle breathing animation when auto-popup is shown
 */
export declare const useBreathingAnimation: (isOpen: boolean, isAutoOpen: boolean, buttonScale: any) => void;
/**
 * Hook to create animated styles for the button
 */
export declare const useButtonAnimatedStyles: (isOpen: boolean, offset: any, buttonWidth: any, isPressed: any, buttonScale: any, buttonHeight: any) => any;
/**
 * Hook to create animated styles for the expanded content (agent info, waveform,
 * action buttons). Fades in as the expansion progresses.
 */
export declare const useExpandedContentAnimatedStyles: (menuAnimation: any) => any;
/**
 * Animated style for the input section: expands vertically (maxHeight + opacity)
 * when showInputSection becomes true.
 */
export declare const useInputSectionAnimatedStyles: (inputSectionProgress: any) => any;
/**
 * Hook to create animated styles for the popup tooltip.
 *
 * Position is derived entirely from the actual button position (offset.value.x)
 * — no dependency on expandDirection state.
 *
 * The container fills the screen and the button's natural (untransformed)
 * position is at the bottom-right corner (offset.x = 0 means right edge).
 *
 *  Button on RIGHT half (offset.x > midX):
 *    - Popup uses `right: 0` anchor (static style).
 *    - translateX = offset.x  →  popup follows button as it moves left.
 *
 *  Button on LEFT half (offset.x ≤ midX):
 *    - Popup uses `left: 0` anchor (static style).
 *    - translateX = SCREEN_WIDTH - BUTTON_WIDTH + offset.x
 *      = button's left edge  →  popup appears directly ABOVE the button,
 *      left-aligned with the button and extending rightward.
 *      When fully snapped left  (offset.x = -maxX):
 *        translateX = SCREEN_WIDTH - BUTTON_WIDTH - maxX = 35  ≈ button left edge
 *      When dragged toward right: translateX grows, popup follows.
 */
export declare const usePopupAnimatedStyles: (offset: any, _isPressed: any) => any;
/**
 * Create pan gesture for drag functionality
 */
export declare const createPanGesture: (isPressed: any, offset: any, start: any, isOpen: any, setIsAutoOpen: (value: boolean) => void, setExpandDirection: (dir: "left" | "right") => void) => import("react-native-gesture-handler/lib/typescript/handlers/gestures/panGesture").PanGesture;
//# sourceMappingURL=EmbedButton.animations.d.ts.map