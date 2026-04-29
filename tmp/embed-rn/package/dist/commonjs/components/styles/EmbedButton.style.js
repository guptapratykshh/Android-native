"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.createEmbedButtonStyles = exports.EXPANDED_WIDTH = exports.BUTTON_WIDTH = exports.BUTTON_HEIGHT = void 0;
var _reactNative = require("react-native");
const {
  width: SCREEN_WIDTH
} = _reactNative.Dimensions.get('window');

// Enhanced responsive breakpoints
const getScreenCategory = () => {
  if (SCREEN_WIDTH < 320) return 'extraSmall';
  if (SCREEN_WIDTH < 375) return 'small';
  if (SCREEN_WIDTH < 414) return 'medium';
  if (SCREEN_WIDTH < 768) return 'large';
  if (SCREEN_WIDTH < 1024) return 'tablet';
  return 'desktop';
};
// Responsive scaling functions
const scaleSize = (size, factor = 1) => {
  const baseWidth = 375; // iPhone X base width
  const scale = SCREEN_WIDTH / baseWidth;
  return Math.round(size * scale * factor);
};
const scaleFontSize = size => {
  const scale = SCREEN_WIDTH / 375;
  const scaledSize = size * scale;
  // Ensure font sizes don't get too small or too large
  return Math.max(10, Math.min(scaledSize, size * 1.3));
};

// Calculate dynamic dimensions based on screen size
const calculateDimensions = () => {
  const screenCategory = getScreenCategory();
  const screenScale = SCREEN_WIDTH / 375;

  // Base dimensions that scale with screen size
  const baseButtonSize = 60;
  const buttonSize = scaleSize(baseButtonSize, 0.9);

  // Responsive spacing system
  const baseSpacing = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24
  };
  const spacing = Object.entries(baseSpacing).reduce((acc, [key, value]) => {
    acc[key] = scaleSize(value);
    return acc;
  }, {});

  // Responsive border radius
  const baseBorderRadius = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    round: 100
  };
  const borderRadius = Object.entries(baseBorderRadius).reduce((acc, [key, value]) => {
    acc[key] = key === 'round' ? 100 : scaleSize(value);
    return acc;
  }, {});

  // Responsive font sizes
  const baseFontSizes = {
    xs: 10,
    sm: 12,
    md: 14,
    lg: 16,
    xl: 18,
    xxl: 20
  };
  const fontSizes = Object.entries(baseFontSizes).reduce((acc, [key, value]) => {
    acc[key] = scaleFontSize(value);
    return acc;
  }, {});
  return {
    BUTTON_WIDTH: buttonSize,
    BUTTON_HEIGHT: buttonSize,
    EXPANDED_WIDTH: SCREEN_WIDTH * (screenCategory === 'extraSmall' ? 0.95 : screenCategory === 'small' ? 0.9 : screenCategory === 'tablet' ? 0.7 : 0.8),
    SPACING: {
      SMALL: spacing.sm,
      MEDIUM: spacing.md,
      LARGE: spacing.lg,
      EXTRA_SMALL: spacing.xs,
      EXTRA_LARGE: spacing.xl,
      EXTRA_EXTRA_LARGE: spacing.xxl
    },
    BORDER_RADIUS: {
      SMALL: borderRadius.sm,
      MEDIUM: borderRadius.md,
      LARGE: borderRadius.lg,
      EXTRA_SMALL: borderRadius.xs,
      EXTRA_LARGE: borderRadius.xl,
      ROUND: borderRadius.round
    },
    FONT_SIZES: fontSizes,
    SCREEN_CATEGORY: screenCategory,
    SCALE_FACTOR: screenScale
  };
};
const dimensions = calculateDimensions();
const BUTTON_WIDTH = exports.BUTTON_WIDTH = dimensions.BUTTON_WIDTH;
const EXPANDED_WIDTH = exports.EXPANDED_WIDTH = dimensions.EXPANDED_WIDTH;
const BUTTON_HEIGHT = exports.BUTTON_HEIGHT = dimensions.BUTTON_HEIGHT;
const createEmbedButtonStyles = (customStyles, configData) => {
  const {
    buttonWidth = BUTTON_WIDTH,
    buttonHeight = BUTTON_HEIGHT,
    backgroundColor = 'transparent',
    borderRadius = dimensions.BORDER_RADIUS.MEDIUM,
    marginBottom = dimensions.SPACING.LARGE,
    spacing = dimensions.SPACING,
    fontSizes = dimensions.FONT_SIZES,
    containerInset
  } = customStyles || {};
  const spacingFallback = dimensions?.SPACING ?? {
    MEDIUM: 0,
    LARGE: 0
  };
  const resolvedSpacingMedium = spacing?.MEDIUM ?? spacingFallback.MEDIUM;
  const resolvedInsets = {
    top: containerInset?.top ?? 0,
    right: containerInset?.right ?? 0,
    bottom: containerInset?.bottom ?? 0,
    left: containerInset?.left ?? 0
  };

  // Dynamic button sizes for different elements
  const actionButtonSize = scaleSize(44);
  const startCallButtonHeight = scaleSize(36);
  const startCallButtonMinWidth = scaleSize(80);

  // Dynamic gaps and paddings
  const pressablePadding = scaleSize(5);
  return _reactNative.StyleSheet.create({
    container: {
      position: 'absolute',
      top: resolvedInsets.top,
      right: resolvedInsets.right,
      bottom: resolvedInsets.bottom,
      left: resolvedInsets.left,
      flexDirection: 'row',
      justifyContent: 'flex-end',
      alignItems: 'flex-end',
      padding: resolvedSpacingMedium,
      backgroundColor: 'transparent',
      pointerEvents: 'box-none',
      zIndex: 9999,
      elevation: 9999
    },
    button: {
      width: buttonWidth,
      height: buttonHeight,
      borderRadius: borderRadius,
      marginBottom: marginBottom,
      backgroundColor: backgroundColor
    },
    pressable: {
      borderRadius: dimensions.BORDER_RADIUS.ROUND,
      padding: pressablePadding,
      margin: 0,
      justifyContent: 'center',
      alignItems: 'center'
    },
    buttonContent: {
      flexDirection: 'row',
      alignItems: 'center'
    },
    iconImage: {
      width: buttonWidth - scaleSize(10),
      height: buttonHeight - scaleSize(10),
      resizeMode: 'contain',
      justifyContent: 'center',
      alignItems: 'center',
      alignSelf: 'center',
      margin: 0,
      padding: 0
    },
    startCallButton: {
      height: startCallButtonHeight,
      borderRadius: dimensions.BORDER_RADIUS.EXTRA_LARGE,
      backgroundColor: '#000',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: (spacing?.SMALL ?? dimensions.SPACING?.SMALL ?? 8) + scaleSize(1),
      minWidth: startCallButtonMinWidth,
      maxWidth: '100%'
    },
    startCallText: {
      color: 'white',
      fontSize: fontSizes.sm,
      fontWeight: '500'
    },
    linearGradient: {
      flex: 1,
      borderRadius: dimensions.BORDER_RADIUS.ROUND,
      flexDirection: 'row',
      width: BUTTON_WIDTH
    },
    buttonContainer: {
      flexDirection: 'row',
      alignItems: 'center'
    },
    endCallButton: {
      justifyContent: 'center',
      alignItems: 'center',
      width: actionButtonSize,
      height: actionButtonSize
    },
    muteButton: {
      borderRadius: dimensions.BORDER_RADIUS.ROUND,
      justifyContent: 'center',
      alignItems: 'center',
      width: actionButtonSize,
      height: actionButtonSize
    },
    buttonImage: {
      width: '100%',
      height: '100%',
      resizeMode: 'contain'
    },
    agentNameText: {
      fontFamily: 'Inter-Medium',
      fontSize: fontSizes.lg,
      fontWeight: '500',
      color: 'white'
    },
    statusText: {
      fontFamily: 'Inter-Regular',
      fontSize: 9,
      fontWeight: '300',
      color: 'white'
    },
    popupText: {
      color: configData?.colorPalette?.tooltipTextColor ?? 'white',
      fontSize: fontSizes.sm,
      fontWeight: '500',
      lineHeight: fontSizes.sm * 1.4
    },
    // Used when the button is on the RIGHT half: popup extends leftward
    popupContainer: {
      position: 'absolute',
      bottom: BUTTON_HEIGHT + scaleSize(40),
      right: 0
    },
    // Used when the button is on the LEFT half: popup extends rightward
    popupContainerLeft: {
      position: 'absolute',
      bottom: BUTTON_HEIGHT + scaleSize(40),
      left: 0
    },
    popupGradient: {
      borderRadius: scaleSize(10),
      overflow: 'hidden',
      maxWidth: SCREEN_WIDTH * 0.75
    },
    popupPadding: {
      paddingVertical: scaleSize(5),
      paddingHorizontal: scaleSize(14),
      maxWidth: SCREEN_WIDTH * 0.75
    },
    popupCloseIcon: {
      width: scaleSize(14),
      height: scaleSize(14),
      resizeMode: 'contain'
    },
    expandedLinearGradient: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      paddingRight: spacing.EXTRA_SMALL,
      borderRadius: dimensions.BORDER_RADIUS.ROUND,
      overflow: 'hidden'
    },
    collapsedLinearGradient: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: dimensions.BORDER_RADIUS.ROUND,
      overflow: 'hidden'
    },
    linearGradientColumn: {
      width: '100%',
      flex: 1,
      flexDirection: 'column',
      alignItems: 'stretch',
      borderRadius: scaleSize(10),
      overflow: 'hidden'
    },
    expandedButtonWhite: {
      backgroundColor: '#FFFFFF',
      borderRadius: scaleSize(10),
      overflow: 'hidden',
      flexDirection: 'column',
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 2
      },
      shadowOpacity: 0.08,
      shadowRadius: 8,
      elevation: 4
    },
    expandedContentContainer: {
      flex: 1,
      flexDirection: 'row',
      height: BUTTON_HEIGHT - scaleSize(10)
    },
    leftContentSection: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'flex-start',
      paddingRight: spacing.EXTRA_SMALL
    },
    middleContentSection: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: spacing.EXTRA_SMALL
    },
    rightContentSection: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'flex-end',
      paddingLeft: spacing.EXTRA_SMALL,
      paddingRight: spacing.EXTRA_SMALL
    },
    rightContentSectionPadded: {
      paddingRight: spacing.SMALL
    },
    expandedCallViewWrapper: {
      flex: 1,
      flexDirection: 'column',
      width: '100%',
      height: '100%'
    },
    closeButton: {
      alignSelf: 'flex-end',
      padding: spacing.EXTRA_SMALL,
      marginBottom: spacing.EXTRA_SMALL,
      minWidth: scaleSize(36),
      minHeight: scaleSize(36),
      justifyContent: 'center',
      alignItems: 'center'
    },
    closeButtonText: {
      fontSize: fontSizes.lg,
      color: '#1a1a1a',
      fontWeight: '500'
    },
    callContentArea: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'stretch',
      padding: spacing.SMALL,
      minHeight: scaleSize(360)
    },
    callContentTextContainer: {
      backgroundColor: 'white',
      flex: 1,
      padding: spacing.SMALL,
      borderRadius: dimensions.BORDER_RADIUS.SMALL,
      maxHeight: scaleSize(360)
    },
    callContentScrollView: {
      flex: 1
    },
    callContentScrollViewContent: {
      flexGrow: 1
    },
    callContentText: {
      fontSize: fontSizes.md,
      color: '#1a1a1a',
      lineHeight: scaleSize(22)
    },
    callContentPlaceholderText: {
      fontSize: fontSizes.md,
      color: 'rgba(0, 0, 0, 0.4)'
    },
    leftAlignedText: {
      flexShrink: 1,
      textAlign: 'left'
    }
  });
};
exports.createEmbedButtonStyles = createEmbedButtonStyles;
//# sourceMappingURL=EmbedButton.style.js.map