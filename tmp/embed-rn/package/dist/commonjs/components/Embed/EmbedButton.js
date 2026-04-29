"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.EmbedButton = EmbedButton;
exports.default = void 0;
var _livekitClient = require("livekit-client");
var _lottieReactNative = _interopRequireDefault(require("lottie-react-native"));
var _react = require("react");
var _reactNative = require("react-native");
var _reactNativeGestureHandler = require("react-native-gesture-handler");
var _reactNativeLinearGradient = _interopRequireDefault(require("react-native-linear-gradient"));
var _embedEvent = _interopRequireWildcard(require("../../events/embed.event.js"));
var _voiceagent = require("../../hooks/voiceagent.js");
var _EmbedButtonStyle = require("../styles/EmbedButton.style.js");
var _EmbedAudioWave = require("./EmbedAudioWave.js");
var _EmbedVoice = _interopRequireDefault(require("./EmbedVoice.js"));
var _EmbedButtonHelpers = require("../../hooks/EmbedButton.helpers.js");
var _Typewriter = _interopRequireDefault(require("../DynamicComponent/Typewriter.js"));
var _EmbedButtonHooks = require("../../hooks/EmbedButton.hooks.js");
var _EmbedButtonAnimations = require("../../hooks/EmbedButton.animations.js");
var _jsxRuntime = require("react/jsx-runtime");
function _interopRequireWildcard(e, t) { if ("function" == typeof WeakMap) var r = new WeakMap(), n = new WeakMap(); return (_interopRequireWildcard = function (e, t) { if (!t && e && e.__esModule) return e; var o, i, f = { __proto__: null, default: e }; if (null === e || "object" != typeof e && "function" != typeof e) return f; if (o = t ? n : r) { if (o.has(e)) return o.get(e); o.set(e, f); } for (const t in e) "default" !== t && {}.hasOwnProperty.call(e, t) && ((i = (o = Object.defineProperty) && Object.getOwnPropertyDescriptor(e, t)) && (i.get || i.set) ? o(f, t, i) : f[t] = e[t]); return f; })(e, t); }
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
/**
 * @file EmbedButton.tsx
 * @description A customizable floating action button component for voice agent interactions.
 * Features: draggable, expandable, animated, with call controls and auto-trigger support.
 */

// Helpers and constants

// Custom hooks

// Animation hooks

// Module-level constants to avoid new objects on every render
const GRADIENT_START = {
  x: 0,
  y: 0
};
const GRADIENT_END = {
  x: 1,
  y: 0
};
const GRADIENT_ANGLE_CENTER = {
  x: 0.5,
  y: 0.5
};
const END_CALL_SOURCE = {
  uri: _EmbedButtonHelpers.ICON_URLS.END_CALL
};
const CLOSE_ICON_SOURCE = {
  uri: _EmbedButtonHelpers.ICON_URLS.CLOSE_ICON
};

// ==================== STYLES CONFIG ====================
const defaultStyles = {
  buttonWidth: _EmbedButtonHelpers.BUTTON_DIMENSIONS.WIDTH,
  buttonHeight: _EmbedButtonHelpers.BUTTON_DIMENSIONS.HEIGHT,
  borderRadius: 100,
  marginBottom: 20,
  spacing: {
    SMALL: 10,
    MEDIUM: 15,
    LARGE: 25,
    EXTRA_SMALL: 5,
    EXTRA_LARGE: 35,
    EXTRA_EXTRA_LARGE: 45
  }
};

// ==================== MAIN COMPONENT ====================

/**
 * EmbedButton - Main voice agent floating action button
 *
 * @example
 * ```tsx
 * <EmbedButton />
 * <EmbedButton containerInset={{ right: 16, bottom: 24 }} />
 * ```
 */
function EmbedButton({
  containerInset
} = {}) {
  // ==================== VOICE AGENT STATE ====================
  const {
    tokenDetails,
    isLoading,
    isMicMuted,
    connectionState,
    roomRef,
    muteMic,
    endCall,
    unmuteMic,
    clearDataReceived,
    dataTranscription: livekitData,
    initializeVoiceAgent
  } = (0, _voiceagent.useVoiceAgent)();

  // ==================== LOCAL STATE ====================
  const [isOpen, setIsOpen] = (0, _react.useState)(false);
  // Tracks whether the button is currently on the left half of the screen.
  // Derived from offset.x on the UI thread so it reacts to every position
  // change (drag + snap) without depending on expandDirection state.
  const [buttonIsOnLeft, setButtonIsOnLeft] = (0, _react.useState)(false);
  // SharedValue mirror of isOpen so pan-gesture worklets always read the
  // current value without re-creating the gesture on every open/close toggle.
  const isOpenShared = (0, _EmbedButtonAnimations.useSharedValue)(false);
  const [isStarting, setIsStarting] = (0, _react.useState)(false);
  const [expandDirection, setExpandDirection] = (0, _react.useState)('right');
  const lottieRef = (0, _react.useRef)(null);
  const calculationScrollRef = (0, _react.useRef)(null);
  const userScrolledUpRef = (0, _react.useRef)(false);
  const SCROLL_END_THRESHOLD = 20;
  // Ref to always have latest callDuration without adding it to effect deps
  const callDurationRef = (0, _react.useRef)(0);

  // Reset "user scrolled up" when calculation content changes so new content auto-scrolls to bottom
  (0, _react.useEffect)(() => {
    if (livekitData?.type === 'calculation') {
      userScrolledUpRef.current = false;
    }
  }, [livekitData?.list, livekitData?.type]);

  // ==================== CUSTOM HOOKS ====================
  const configData = (0, _EmbedButtonHooks.useConfigData)();
  const styles = (0, _react.useMemo)(() => (0, _EmbedButtonStyle.createEmbedButtonStyles)({
    ...defaultStyles,
    ...(containerInset != null && {
      containerInset
    })
  }, configData), [configData, containerInset]);
  const {
    callDuration,
    resetDuration
  } = (0, _EmbedButtonHooks.useCallDuration)(connectionState);

  // Keep ref in sync so connection-state effect always reads latest duration
  (0, _react.useEffect)(() => {
    callDurationRef.current = callDuration;
  }, [callDuration]);

  // Keep SharedValue in sync so pan-gesture worklets always use the current
  // open state without the gesture needing to be recreated.
  (0, _react.useEffect)(() => {
    isOpenShared.value = isOpen;
  }, [isOpen, isOpenShared]);
  const {
    handleStartCall: _handleStartCall,
    handleEndCall,
    handleMicToggle
  } = (0, _EmbedButtonHooks.useCallManagement)({
    isOpen,
    isMicMuted,
    endCall,
    muteMic,
    setIsOpen,
    unmuteMic,
    resetDuration,
    initializeVoiceAgent
  });

  // Wrap handleStartCall to give immediate "Connecting..." feedback on tap
  const handleStartCall = (0, _react.useCallback)(async () => {
    setIsStarting(true);
    try {
      await _handleStartCall();
    } finally {
      setIsStarting(false);
    }
  }, [_handleStartCall]);
  const {
    isAutoOpen,
    setIsAutoOpen
  } = (0, _EmbedButtonHooks.useInactivityBehavior)({
    configData,
    isOpen,
    isLoading,
    hasActiveToken: !!tokenDetails?.token,
    onStartCall: handleStartCall
  });

  // ==================== ANIMATIONS ====================
  const animationValues = (0, _EmbedButtonAnimations.useAnimationValues)();
  const {
    isPressed,
    offset,
    start,
    menuAnimation,
    buttonWidth,
    buttonScale,
    buttonHeight,
    inputSectionProgress
  } = animationValues;

  // Computed once per render and reused everywhere (avoids 4x Object.keys() allocations)
  const hasLivekitData = !!(livekitData && Object.keys(livekitData).length > 0);
  (0, _EmbedButtonAnimations.useButtonAnimations)(isOpen || hasLivekitData, menuAnimation, buttonWidth, offset, start, expandDirection);
  (0, _EmbedButtonAnimations.useInputSectionAnimations)(hasLivekitData, inputSectionProgress, buttonHeight);
  (0, _EmbedButtonAnimations.useBreathingAnimation)(isOpen, isAutoOpen, buttonScale);
  const buttonAnimatedStyles = (0, _EmbedButtonAnimations.useButtonAnimatedStyles)(isOpen, offset, buttonWidth, isPressed, buttonScale, buttonHeight);
  const expandedContentAnimatedStyles = (0, _EmbedButtonAnimations.useExpandedContentAnimatedStyles)(menuAnimation);
  const popupAnimatedStyles = (0, _EmbedButtonAnimations.usePopupAnimatedStyles)(offset, isPressed);
  const panGesture = (0, _react.useMemo)(() => (0, _EmbedButtonAnimations.createPanGesture)(isPressed, offset, start, isOpenShared, setIsAutoOpen, setExpandDirection),
  // isOpenShared is a stable ref whose .value is kept in sync via useEffect,
  // so isOpen does not need to be in deps — the gesture is not recreated on
  // every open/close toggle.
  [isPressed, offset, start, isOpenShared, setIsAutoOpen]);

  // Derive buttonIsOnLeft from the actual button position on the UI thread.
  // Matches the same midX threshold used inside usePopupAnimatedStyles.
  const LEFT_MID_X = -(_EmbedButtonHelpers.SCREEN_WIDTH - _EmbedButtonHelpers.BUTTON_DIMENSIONS.WIDTH - 35) / 2;
  (0, _EmbedButtonAnimations.useAnimatedReaction)(() => offset.value.x <= LEFT_MID_X, (isLeft, wasLeft) => {
    if (isLeft !== wasLeft) {
      (0, _EmbedButtonAnimations.runOnJS)(setButtonIsOnLeft)(isLeft);
    }
  });

  // ==================== AGENT EVENT EMISSIONS ====================
  // Emit agent connected/disconnected events based on connection state
  // Track previous connection state to properly detect disconnection
  const prevConnectionStateRef = (0, _react.useRef)(connectionState);
  const lastEmittedEventRef = (0, _react.useRef)(null);
  (0, _react.useEffect)(() => {
    const prevState = prevConnectionStateRef.current;

    // Check if we should emit connected event
    if (connectionState === _livekitClient.ConnectionState.Connected && prevState !== _livekitClient.ConnectionState.Connected) {
      // Prevent duplicate connected events
      if (lastEmittedEventRef.current?.type === 'connected' && lastEmittedEventRef.current?.state === connectionState) {
        return;
      }

      // Update refs IMMEDIATELY (synchronously) before async emit
      prevConnectionStateRef.current = connectionState;
      lastEmittedEventRef.current = {
        type: 'connected',
        state: connectionState
      };

      // Emit connected when entering Connected state
      _embedEvent.default.event.emit(_embedEvent.AgentEvent.AGENT_CONNECTED, {
        timestamp: new Date().toISOString(),
        metadata: {
          callDuration: 0
        }
      }).catch(error => {
        console.error('Error emitting connected event:', error);
      });

      // Send analytics to backend when agent conversation has started (connected)
      _embedEvent.default.Event(_embedEvent.EventKeys.ANALYTICS_DATA, {
        event_name: 'agent_conversation_started'
      }).catch(error => {
        console.error('Error sending agent_conversation_started analytics:', error);
      });
    } else if (prevState === _livekitClient.ConnectionState.Connected && connectionState !== _livekitClient.ConnectionState.Connected) {
      // Prevent duplicate disconnected events
      if (lastEmittedEventRef.current?.type === 'disconnected') {
        return;
      }

      // Update refs IMMEDIATELY (synchronously) before async emit
      prevConnectionStateRef.current = connectionState;
      lastEmittedEventRef.current = {
        type: 'disconnected',
        state: connectionState
      };

      // Emit disconnected when LEAVING Connected state (to Connecting or Disconnected)
      // This catches the transition: Connected -> Connecting -> Disconnected
      _embedEvent.default.event.emit(_embedEvent.AgentEvent.AGENT_DISCONNECTED, {
        timestamp: new Date().toISOString(),
        metadata: {
          // Use ref so this effect doesn't re-run every second due to callDuration changing
          callDuration: callDurationRef.current
        }
      }).catch(error => {
        console.error('Error emitting disconnected event:', error);
      });
    } else {
      // Update previous state for other transitions
      prevConnectionStateRef.current = connectionState;
    }
  }, [connectionState]); // callDuration removed — read from ref instead to avoid re-running every second

  // Emit popup_message_visible when the popup is actually shown (isAutoOpen && !isOpen)
  (0, _react.useEffect)(() => {
    const popupVisible = isAutoOpen && !isOpen;
    if (!popupVisible) return;
    const emitPopupEvent = async () => {
      await _embedEvent.default.Event(_embedEvent.EventKeys.ANALYTICS_DATA, {
        event_name: 'popup_message_visible',
        metadata: {
          value: true,
          trigger: 'auto_inactivity'
        }
      });
    };
    emitPopupEvent().catch(error => {
      console.error('Error emitting popup visibility event:', error);
    });
  }, [isAutoOpen, isOpen]);

  // Emit gen_tool_triggered analytics when livekit data is first received
  const prevLivekitDataRef = (0, _react.useRef)(false);
  (0, _react.useEffect)(() => {
    const isLivekitData = hasLivekitData;
    if (isLivekitData && !prevLivekitDataRef.current) {
      prevLivekitDataRef.current = true;
      _embedEvent.default.Event(_embedEvent.EventKeys.ANALYTICS_DATA, {
        event_name: 'gen_tool_triggered',
        metadata: {
          source: 'livekit_data'
        }
      }).catch(error => {
        console.error('Error sending gen_tool_triggered analytics:', error);
      });
    }
    if (!isLivekitData) {
      prevLivekitDataRef.current = false;
    }
  }, [livekitData, hasLivekitData]);

  // ==================== HANDLERS ====================
  const handleButtonPress = (0, _react.useCallback)(() => {
    const eventName = isOpen ? 'agent_tap_to_close' : 'agent_tap_to_open';
    // Fire-and-forget: analytics must never block the UI animation
    _embedEvent.default.Event(_embedEvent.EventKeys.ANALYTICS_DATA, {
      event_name: eventName,
      metadata: {
        button_pressed: 'button_pressed'
      }
    }).catch(error => {
      console.error('Error sending button_pressed analytics:', error);
    });
    setIsOpen(prev => !prev);
    setIsAutoOpen(false);
  }, [isOpen, setIsAutoOpen]);
  const handleConnected = (0, _react.useCallback)(() => {
    // Reserved for connection success side effects (e.g. analytics)
  }, []);

  // ==================== COMPUTED VALUES ====================
  const lottieSource = (0, _react.useMemo)(() => ({
    uri: configData?.agentAvatar?.avatarUrl || _EmbedButtonHelpers.ICON_URLS.AMPLIFY_ANIMATION
  }), [configData?.agentAvatar?.avatarUrl]);
  const micIconSource = (0, _react.useMemo)(() => ({
    uri: isMicMuted ? _EmbedButtonHelpers.ICON_URLS.MIC_OFF : _EmbedButtonHelpers.ICON_URLS.MIC_ON
  }), [isMicMuted]);
  const statusText = (0, _react.useMemo)(() => {
    // isStarting gives immediate "Connecting..." before isLoading becomes true
    if (isStarting || isLoading) return 'Connecting...';
    if (tokenDetails?.token) return (0, _EmbedButtonHelpers.formatDuration)(callDuration);
    return configData?.agentTextContent?.agentType ?? 'Onboarding Agent';
  }, [isStarting, isLoading, tokenDetails?.token, callDuration, configData?.agentTextContent?.agentType]);
  const gradientColors = (0, _react.useMemo)(() => configData?.colorPalette?.grad1 != null && configData?.colorPalette?.grad2 != null ? [configData.colorPalette.grad1, configData.colorPalette.grad2] : _EmbedButtonHelpers.DEFAULT_GRADIENT_COLORS, [configData?.colorPalette?.grad1, configData?.colorPalette?.grad2]);
  const agentName = configData?.agentTextContent?.agentName ?? 'Your AI Agent';
  const popupText = configData?.collapsedView?.tooltipMessage ?? 'Any doubts? Ask agent now';
  const connectButtonText = configData?.agentTextContent?.buttonText ?? 'Start Call';
  const tooltipBaseColor = configData?.colorPalette?.tooltipBackgroundColor ?? 'rgba(0, 0, 0, 0.75)';
  const tooltipGradientColors = [tooltipBaseColor, (0, _EmbedButtonHelpers.darkenColor)(tooltipBaseColor)];
  const isLivekitData = hasLivekitData;
  const gradientStyle = (0, _react.useMemo)(() => [styles.linearGradient, isLivekitData ? styles.linearGradientColumn : isOpen ? styles.expandedLinearGradient : styles.collapsedLinearGradient], [isOpen, isLivekitData, styles]);
  const isConnected = !!tokenDetails?.token;

  // ==================== EARLY RETURNS ====================
  if (!configData) return null;

  // ==================== RENDER ====================
  return /*#__PURE__*/(0, _jsxRuntime.jsxs)(_reactNative.View, {
    style: [styles.container, isLivekitData && {
      bottom: _EmbedButtonHelpers.FOOTER_SAFE_INSET
    }],
    children: [isAutoOpen && !isOpen && /*#__PURE__*/(0, _jsxRuntime.jsx)(_EmbedButtonAnimations.Animated.View, {
      style: [popupAnimatedStyles, buttonIsOnLeft ? styles.popupContainerLeft : styles.popupContainer],
      accessibilityLabel: popupText,
      accessibilityLiveRegion: "polite",
      children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNativeLinearGradient.default, {
        colors: tooltipGradientColors,
        start: GRADIENT_START,
        end: GRADIENT_END,
        style: styles.popupGradient,
        children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.View, {
          style: styles.popupPadding,
          children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
            style: styles.popupText,
            children: popupText
          })
        })
      })
    }), /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNativeGestureHandler.GestureDetector, {
      gesture: panGesture,
      children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_EmbedButtonAnimations.Animated.View, {
        pointerEvents: "auto",
        style: [styles.button, buttonAnimatedStyles, isLivekitData ? styles.expandedButtonWhite : styles.buttonContent],
        children: /*#__PURE__*/(0, _jsxRuntime.jsxs)(_reactNativeLinearGradient.default, {
          colors: gradientColors,
          start: GRADIENT_START,
          end: GRADIENT_END,
          style: gradientStyle,
          angle: 0,
          angleCenter: GRADIENT_ANGLE_CENTER,
          children: [tokenDetails?.token && /*#__PURE__*/(0, _jsxRuntime.jsx)(_EmbedVoice.default, {
            url: tokenDetails.server_url,
            token: tokenDetails.token,
            onDisconnected: handleEndCall,
            roomRef: roomRef,
            onConnected: handleConnected
          }), isLivekitData ? /*#__PURE__*/(0, _jsxRuntime.jsxs)(_reactNative.View, {
            style: styles.expandedCallViewWrapper,
            children: [/*#__PURE__*/(0, _jsxRuntime.jsxs)(_reactNative.View, {
              style: styles.callContentArea,
              children: [/*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNativeGestureHandler.Pressable, {
                id: "close_button_id",
                onPress: clearDataReceived,
                style: ({
                  pressed
                }) => [styles.closeButton, pressed && {
                  opacity: 0.7
                }],
                accessibilityLabel: "Close",
                accessibilityRole: "button",
                children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Image, {
                  source: CLOSE_ICON_SOURCE,
                  style: styles.popupCloseIcon
                })
              }), livekitData.type === 'calculation' && /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.View, {
                style: styles.callContentTextContainer,
                children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNativeGestureHandler.ScrollView, {
                  ref: calculationScrollRef,
                  style: styles.callContentScrollView,
                  contentContainerStyle: styles.callContentScrollViewContent,
                  showsVerticalScrollIndicator: true,
                  bounces: false,
                  nestedScrollEnabled: true,
                  scrollEventThrottle: 16,
                  onScroll: e => {
                    const {
                      contentOffset,
                      contentSize,
                      layoutMeasurement
                    } = e.nativeEvent;
                    const isAtBottom = contentOffset.y + layoutMeasurement.height >= contentSize.height - SCROLL_END_THRESHOLD;
                    userScrolledUpRef.current = !isAtBottom;
                  },
                  onContentSizeChange: () => {
                    if (!userScrolledUpRef.current) {
                      calculationScrollRef.current?.scrollToEnd({
                        animated: true
                      });
                    }
                  },
                  children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_Typewriter.default, {
                    lines: Array.isArray(livekitData.list) ? livekitData.list : [],
                    typingSpeed: 50,
                    textStyle: styles.callContentText,
                    showCursor: false,
                    onViewClose: flag => {
                      if (flag) {
                        clearDataReceived();
                      }
                    },
                    viewCloseDelay: livekitData.delay || 15000
                  })
                })
              })]
            }), /*#__PURE__*/(0, _jsxRuntime.jsxs)(_reactNative.View, {
              style: styles.expandedContentContainer,
              children: [/*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNativeGestureHandler.Pressable, {
                id: "open_button_id",
                onPress: handleButtonPress,
                style: ({
                  pressed
                }) => [styles.pressable, pressed && {
                  opacity: 0.7
                }],
                children: configData?.agentAvatar?.avatarType === 'image' ? /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Image, {
                  source: {
                    uri: configData?.agentAvatar?.avatarUrl
                  },
                  style: styles.iconImage
                }) : /*#__PURE__*/(0, _jsxRuntime.jsx)(_lottieReactNative.default, {
                  ref: lottieRef,
                  source: lottieSource,
                  autoPlay: true,
                  loop: true,
                  style: styles.iconImage,
                  enableMergePathsAndroidForKitKatAndAbove: true,
                  enableSafeModeAndroid: true
                })
              }), /*#__PURE__*/(0, _jsxRuntime.jsxs)(_reactNative.View, {
                style: styles.leftContentSection,
                children: [/*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
                  style: [styles.agentNameText, styles.leftAlignedText],
                  numberOfLines: 1,
                  ellipsizeMode: "tail",
                  children: agentName
                }), /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
                  style: [styles.leftAlignedText, styles.statusText],
                  numberOfLines: 1,
                  ellipsizeMode: "tail",
                  children: statusText
                })]
              }), /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.View, {
                style: styles.middleContentSection,
                children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_EmbedAudioWave.WaveformVisualizer, {
                  roomRef: roomRef
                })
              }), /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.View, {
                style: [styles.rightContentSection, styles.rightContentSectionPadded],
                children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.View, {
                  style: styles.buttonContainer,
                  children: !isConnected ? /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNativeGestureHandler.Pressable, {
                    id: "start_call_button_id",
                    onPress: handleStartCall,
                    disabled: isStarting || isLoading,
                    style: ({
                      pressed
                    }) => [styles.startCallButton, (isStarting || isLoading) && {
                      opacity: 0.5
                    }, pressed && !(isStarting || isLoading) && {
                      opacity: 0.7
                    }],
                    accessibilityLabel: `Start call - ${connectButtonText}`,
                    accessibilityRole: "button",
                    children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
                      style: styles.startCallText,
                      children: connectButtonText
                    })
                  }) : /*#__PURE__*/(0, _jsxRuntime.jsxs)(_jsxRuntime.Fragment, {
                    children: [/*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNativeGestureHandler.Pressable, {
                      id: "mute_button_id",
                      style: ({
                        pressed
                      }) => [styles.muteButton, pressed && {
                        opacity: 0.7
                      }],
                      onPress: handleMicToggle,
                      accessibilityLabel: isMicMuted ? 'Unmute microphone' : 'Mute microphone',
                      accessibilityRole: "button",
                      children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Image, {
                        source: micIconSource,
                        style: styles.buttonImage
                      })
                    }), /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNativeGestureHandler.Pressable, {
                      id: "end_call_button_id",
                      onPress: handleEndCall,
                      style: ({
                        pressed
                      }) => [styles.endCallButton, pressed && {
                        opacity: 0.7
                      }],
                      accessibilityLabel: "End call",
                      accessibilityRole: "button",
                      children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Image, {
                        source: END_CALL_SOURCE,
                        style: styles.buttonImage
                      })
                    })]
                  })
                })
              })]
            })]
          }) : /*#__PURE__*/(0, _jsxRuntime.jsxs)(_jsxRuntime.Fragment, {
            children: [/*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNativeGestureHandler.Pressable, {
              id: "open_button_id",
              onPress: handleButtonPress,
              style: ({
                pressed
              }) => [styles.pressable,
              // Collapsed: use explicit pixel dimensions so the pressable
              // is exactly the same size as the gradient circle. This
              // prevents any flex-rounding gap on the right.
              // Expanded: keep the pressable in normal flow (ring padding).
              !isOpen && {
                padding: 0,
                width: _EmbedButtonHelpers.BUTTON_DIMENSIONS.WIDTH,
                height: _EmbedButtonHelpers.BUTTON_DIMENSIONS.HEIGHT
              }, pressed && {
                opacity: 0.7
              }],
              children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_lottieReactNative.default, {
                ref: lottieRef,
                source: lottieSource,
                autoPlay: true,
                loop: true,
                style: [styles.iconImage, !isOpen && {
                  width: _EmbedButtonHelpers.BUTTON_DIMENSIONS.WIDTH,
                  height: _EmbedButtonHelpers.BUTTON_DIMENSIONS.HEIGHT
                }],
                enableMergePathsAndroidForKitKatAndAbove: true,
                enableSafeModeAndroid: true
              })
            }), isOpen && /*#__PURE__*/(0, _jsxRuntime.jsxs)(_EmbedButtonAnimations.Animated.View, {
              style: [styles.expandedContentContainer, expandedContentAnimatedStyles],
              children: [/*#__PURE__*/(0, _jsxRuntime.jsxs)(_reactNative.View, {
                style: styles.leftContentSection,
                children: [/*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
                  style: [styles.agentNameText, styles.leftAlignedText],
                  children: agentName
                }), /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
                  style: [styles.leftAlignedText, styles.statusText],
                  children: statusText
                })]
              }), /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.View, {
                style: styles.middleContentSection,
                children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_EmbedAudioWave.WaveformVisualizer, {
                  roomRef: roomRef
                })
              }), /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.View, {
                style: styles.rightContentSection,
                children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.View, {
                  style: styles.buttonContainer,
                  children: !isConnected ? /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNativeGestureHandler.Pressable, {
                    id: "start_call_button_id",
                    onPress: handleStartCall,
                    disabled: isStarting || isLoading,
                    style: ({
                      pressed
                    }) => [styles.startCallButton, (isStarting || isLoading) && {
                      opacity: 0.5
                    }, pressed && !(isStarting || isLoading) && {
                      opacity: 0.7
                    }],
                    accessibilityLabel: `Start call - ${connectButtonText}`,
                    accessibilityRole: "button",
                    children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
                      style: styles.startCallText,
                      children: connectButtonText
                    })
                  }) : /*#__PURE__*/(0, _jsxRuntime.jsxs)(_jsxRuntime.Fragment, {
                    children: [/*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNativeGestureHandler.Pressable, {
                      id: "mute_button_id",
                      style: ({
                        pressed
                      }) => [styles.muteButton, pressed && {
                        opacity: 0.7
                      }],
                      onPress: handleMicToggle,
                      accessibilityLabel: isMicMuted ? 'Unmute microphone' : 'Mute microphone',
                      accessibilityRole: "button",
                      children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Image, {
                        source: micIconSource,
                        style: styles.buttonImage
                      })
                    }), /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNativeGestureHandler.Pressable, {
                      id: "end_call_button_id",
                      onPress: handleEndCall,
                      style: ({
                        pressed
                      }) => [styles.endCallButton, pressed && {
                        opacity: 0.7
                      }],
                      accessibilityLabel: "End call",
                      accessibilityRole: "button",
                      children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Image, {
                        source: END_CALL_SOURCE,
                        style: styles.buttonImage
                      })
                    })]
                  })
                })
              })]
            })]
          })]
        })
      })
    })]
  });
}
var _default = exports.default = EmbedButton;
//# sourceMappingURL=EmbedButton.js.map