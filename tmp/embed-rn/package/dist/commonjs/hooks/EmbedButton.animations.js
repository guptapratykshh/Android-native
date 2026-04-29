"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.useSharedValue = exports.usePopupAnimatedStyles = exports.useInputSectionAnimations = exports.useInputSectionAnimatedStyles = exports.useExpandedContentAnimatedStyles = exports.useButtonAnimations = exports.useButtonAnimatedStyles = exports.useBreathingAnimation = exports.useAnimationValues = exports.useAnimatedReaction = exports.runOnJS = exports.createPanGesture = exports.Animated = void 0;
var _react = require("react");
var _reactNativeGestureHandler = require("react-native-gesture-handler");
var _reanimatedHelper = require("../utils/reanimated.helper.js");
var _EmbedButtonHelpers = require("./EmbedButton.helpers.js");
/**
 * @file EmbedButton.animations.ts
 * @description Animation logic and hooks for the EmbedButton component
 */

const {
  EXPANDED_VERTICAL_HEIGHT,
  INPUT_SECTION_HEIGHT
} = _EmbedButtonHelpers.BUTTON_DIMENSIONS;

// Get reanimated API with fallbacks
const {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedReaction,
  withTiming,
  withSpring,
  withRepeat,
  withSequence,
  runOnJS,
  Easing,
  Animated,
  interpolate,
  isAvailable: isReanimatedAvailable
} = (0, _reanimatedHelper.getReanimatedAPI)();

// Show warning if reanimated is not available
exports.Animated = Animated;
exports.runOnJS = runOnJS;
exports.useAnimatedReaction = useAnimatedReaction;
exports.useSharedValue = useSharedValue;
if (!isReanimatedAvailable) {
  (0, _reanimatedHelper.showReanimatedSetupError)();
}

// Export the Animated component and useSharedValue for use in the main component

// ==================== ANIMATION VALUES HOOK ====================
/**
 * Hook to initialize and manage all animation shared values
 */
const useAnimationValues = () => {
  const isPressed = useSharedValue(false);
  const offset = useSharedValue({
    x: 0,
    y: 0
  });
  const start = useSharedValue({
    x: 0,
    y: 0
  });
  const menuAnimation = useSharedValue(0);
  const buttonWidth = useSharedValue(_EmbedButtonHelpers.BUTTON_DIMENSIONS.WIDTH);
  const buttonScale = useSharedValue(1);
  const buttonHeight = useSharedValue(_EmbedButtonHelpers.BUTTON_DIMENSIONS.HEIGHT);
  const inputSectionProgress = useSharedValue(0);
  return {
    isPressed,
    offset,
    start,
    menuAnimation,
    buttonWidth,
    buttonScale,
    buttonHeight,
    inputSectionProgress
  };
};

// ==================== BUTTON ANIMATIONS ====================
/**
 * Hook to handle button expand/collapse animations.
 * When expandDirection is 'left', animates offset.x so the left edge stays
 * fixed and the button expands right-to-left (left to right growth).
 * When expandDirection is 'right', keeps offset.x at 0 (right edge fixed,
 * expands right-to-left from user perspective).
 */
exports.useAnimationValues = useAnimationValues;
const useButtonAnimations = (isOpen, menuAnimation, buttonWidth, offset, start, expandDirection) => {
  (0, _react.useEffect)(() => {
    menuAnimation.value = withTiming(isOpen ? 0.8 : 0, {
      duration: 300
    });
    buttonWidth.value = withTiming(isOpen ? _EmbedButtonHelpers.BUTTON_DIMENSIONS.EXPANDED_WIDTH : _EmbedButtonHelpers.BUTTON_DIMENSIONS.WIDTH);
    const width = isOpen ? _EmbedButtonHelpers.BUTTON_DIMENSIONS.EXPANDED_WIDTH : _EmbedButtonHelpers.BUTTON_DIMENSIONS.WIDTH;
    const maxX = _EmbedButtonHelpers.SCREEN_WIDTH - width - 35;
    const targetX = expandDirection === 'right' ? 0 : -maxX;
    const currentY = offset.value.y;
    offset.value = withTiming({
      x: targetX,
      y: currentY
    }, {
      duration: 300
    }, finished => {
      if (finished) {
        start.value = {
          x: targetX,
          y: currentY
        };
      }
    });
  }, [isOpen, menuAnimation, buttonWidth, offset, start, expandDirection]);
};

/**
 * When showInputSection is true (agent connected), animates button height to
 * vertical expanded size and input section progress to 1 for vertical expansion.
 */
exports.useButtonAnimations = useButtonAnimations;
const useInputSectionAnimations = (showInputSection, inputSectionProgress, buttonHeight) => {
  (0, _react.useEffect)(() => {
    inputSectionProgress.value = withTiming(showInputSection ? 1 : 0, {
      duration: 320,
      easing: Easing.out(Easing.cubic)
    });
    buttonHeight.value = withTiming(showInputSection ? EXPANDED_VERTICAL_HEIGHT : _EmbedButtonHelpers.BUTTON_DIMENSIONS.HEIGHT, {
      duration: 320,
      easing: Easing.out(Easing.cubic)
    });
  }, [showInputSection, inputSectionProgress, buttonHeight]);
};

// ==================== BREATHING ANIMATION ====================
/**
 * Hook to handle breathing animation when auto-popup is shown
 */
exports.useInputSectionAnimations = useInputSectionAnimations;
const useBreathingAnimation = (isOpen, isAutoOpen, buttonScale) => {
  (0, _react.useEffect)(() => {
    if (!isOpen && isAutoOpen) {
      // Start breathing animation
      buttonScale.value = withRepeat(withSequence(withTiming(1.1, {
        duration: 1500,
        easing: Easing.inOut(Easing.ease)
      }), withTiming(1, {
        duration: 1500,
        easing: Easing.inOut(Easing.ease)
      })), -1,
      // Infinite repeat
      false);
    } else {
      // Reset animation
      buttonScale.value = withTiming(1, {
        duration: 300
      });
    }
  }, [buttonScale, isAutoOpen, isOpen]);
};

// ==================== ANIMATED STYLES ====================
/**
 * Hook to create animated styles for the button
 */
exports.useBreathingAnimation = useBreathingAnimation;
const useButtonAnimatedStyles = (isOpen, offset, buttonWidth, isPressed, buttonScale, buttonHeight) => {
  return useAnimatedStyle(() => {
    // Use buttonWidth (not isOpen) so clamp evolves during expand/collapse
    // animation - prevents instant jump when opening from left corner
    const maxX = _EmbedButtonHelpers.SCREEN_WIDTH - buttonWidth.value - 35;
    const clampedX = (0, _EmbedButtonHelpers.clamp)(offset.value.x, -maxX, 0);
    return {
      width: buttonWidth.value,
      height: buttonHeight.value,
      transform: [{
        translateX: clampedX
      }, {
        translateY: offset.value.y
      }, {
        scale: withSpring(isPressed.value ? 0.95 : buttonScale.value)
      }],
      justifyContent: isOpen ? 'space-between' : 'flex-start'
    };
  });
};

/**
 * Hook to create animated styles for the expanded content (agent info, waveform,
 * action buttons). Fades in as the expansion progresses.
 */
exports.useButtonAnimatedStyles = useButtonAnimatedStyles;
const useExpandedContentAnimatedStyles = menuAnimation => {
  return useAnimatedStyle(() => {
    const opacity = interpolate(menuAnimation.value, [0, 0.4, 0.8], [0, 0, 1]);
    return {
      opacity
    };
  });
};

/**
 * Animated style for the input section: expands vertically (maxHeight + opacity)
 * when showInputSection becomes true.
 */
exports.useExpandedContentAnimatedStyles = useExpandedContentAnimatedStyles;
const useInputSectionAnimatedStyles = inputSectionProgress => {
  return useAnimatedStyle(() => {
    const maxHeight = interpolate(inputSectionProgress.value, [0, 1], [0, INPUT_SECTION_HEIGHT]);
    const opacity = interpolate(inputSectionProgress.value, [0, 0.2], [0, 1]);
    return {
      maxHeight,
      opacity,
      overflow: 'hidden'
    };
  });
};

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
exports.useInputSectionAnimatedStyles = useInputSectionAnimatedStyles;
const usePopupAnimatedStyles = (offset, _isPressed) => {
  const maxX = _EmbedButtonHelpers.SCREEN_WIDTH - _EmbedButtonHelpers.BUTTON_DIMENSIONS.WIDTH - 35;
  const midX = -maxX / 2;
  return useAnimatedStyle(() => {
    const isOnLeft = offset.value.x <= midX;
    if (isOnLeft) {
      // Left-anchored: popup left edge = button's left edge → extends rightward
      const translateX = _EmbedButtonHelpers.SCREEN_WIDTH - _EmbedButtonHelpers.BUTTON_DIMENSIONS.WIDTH + offset.value.x;
      return {
        transform: [{
          translateX
        }, {
          translateY: offset.value.y
        }]
      };
    }

    // Right-anchored: popup right edge = button's right edge → extends leftward
    return {
      transform: [{
        translateX: offset.value.x
      }, {
        translateY: offset.value.y
      }]
    };
  });
};

// ==================== GESTURE HANDLER ====================
/**
 * Create pan gesture for drag functionality
 */
exports.usePopupAnimatedStyles = usePopupAnimatedStyles;
const createPanGesture = (isPressed, offset, start, isOpen, setIsAutoOpen, setExpandDirection) => {
  return _reactNativeGestureHandler.Gesture.Pan().onBegin(() => {
    isPressed.value = true;
    if (setIsAutoOpen) {
      runOnJS(setIsAutoOpen)(false);
    }
  }).onUpdate(e => {
    const maxX = (0, _EmbedButtonHelpers.calculateMaxX)(isOpen.value);
    const maxY = (0, _EmbedButtonHelpers.calculateMaxY)();
    const newX = (0, _EmbedButtonHelpers.clamp)(e.translationX + start.value.x, -maxX, 0);
    const newY = (0, _EmbedButtonHelpers.clamp)(e.translationY + start.value.y, -maxY, 0);
    offset.value = {
      x: newX,
      y: newY
    };
  }).onEnd(() => {
    const maxX = (0, _EmbedButtonHelpers.calculateMaxX)(isOpen.value);
    const midX = -maxX / 2;
    const currentY = offset.value.y;
    // Snap to left (-maxX) or right (0) based on which is closer
    const targetX = offset.value.x > midX ? 0 : -maxX;
    if (setExpandDirection) {
      runOnJS(setExpandDirection)(targetX === 0 ? 'right' : 'left');
    }
    start.value = {
      x: targetX,
      y: currentY
    };
    offset.value = withTiming({
      x: targetX,
      y: currentY
    }, {
      duration: 200
    });
  }).onFinalize(() => {
    isPressed.value = false;
  });
};
exports.createPanGesture = createPanGesture;
//# sourceMappingURL=EmbedButton.animations.js.map