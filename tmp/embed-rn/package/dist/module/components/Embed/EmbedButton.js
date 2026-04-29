"use strict";

/**
 * @file EmbedButton.tsx
 * @description A customizable floating action button component for voice agent interactions.
 * Features: draggable, expandable, animated, with call controls and auto-trigger support.
 */

import { ConnectionState } from 'livekit-client';
import LottieView from 'lottie-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { GestureDetector, Pressable as GHPressable, ScrollView } from 'react-native-gesture-handler';
import LinearGradient from 'react-native-linear-gradient';
import Embed, { AgentEvent, EventKeys } from "../../events/embed.event.js";
import { useVoiceAgent } from "../../hooks/voiceagent.js";
import { createEmbedButtonStyles } from "../styles/EmbedButton.style.js";
import { WaveformVisualizer } from "./EmbedAudioWave.js";
import Voice from "./EmbedVoice.js";

// Helpers and constants
import { BUTTON_DIMENSIONS, darkenColor, DEFAULT_GRADIENT_COLORS, FOOTER_SAFE_INSET, formatDuration, ICON_URLS, SCREEN_WIDTH } from "../../hooks/EmbedButton.helpers.js";
import Typewriter from "../DynamicComponent/Typewriter.js";

// Custom hooks
import { useCallDuration, useCallManagement, useConfigData, useInactivityBehavior } from "../../hooks/EmbedButton.hooks.js";

// Animation hooks
import { Animated, createPanGesture, runOnJS, useAnimatedReaction, useAnimationValues, useBreathingAnimation, useButtonAnimatedStyles, useButtonAnimations, useExpandedContentAnimatedStyles, useInputSectionAnimations, usePopupAnimatedStyles, useSharedValue } from "../../hooks/EmbedButton.animations.js";

// Module-level constants to avoid new objects on every render
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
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
  uri: ICON_URLS.END_CALL
};
const CLOSE_ICON_SOURCE = {
  uri: ICON_URLS.CLOSE_ICON
};

// ==================== STYLES CONFIG ====================
const defaultStyles = {
  buttonWidth: BUTTON_DIMENSIONS.WIDTH,
  buttonHeight: BUTTON_DIMENSIONS.HEIGHT,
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
export function EmbedButton({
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
  } = useVoiceAgent();

  // ==================== LOCAL STATE ====================
  const [isOpen, setIsOpen] = useState(false);
  // Tracks whether the button is currently on the left half of the screen.
  // Derived from offset.x on the UI thread so it reacts to every position
  // change (drag + snap) without depending on expandDirection state.
  const [buttonIsOnLeft, setButtonIsOnLeft] = useState(false);
  // SharedValue mirror of isOpen so pan-gesture worklets always read the
  // current value without re-creating the gesture on every open/close toggle.
  const isOpenShared = useSharedValue(false);
  const [isStarting, setIsStarting] = useState(false);
  const [expandDirection, setExpandDirection] = useState('right');
  const lottieRef = useRef(null);
  const calculationScrollRef = useRef(null);
  const userScrolledUpRef = useRef(false);
  const SCROLL_END_THRESHOLD = 20;
  // Ref to always have latest callDuration without adding it to effect deps
  const callDurationRef = useRef(0);

  // Reset "user scrolled up" when calculation content changes so new content auto-scrolls to bottom
  useEffect(() => {
    if (livekitData?.type === 'calculation') {
      userScrolledUpRef.current = false;
    }
  }, [livekitData?.list, livekitData?.type]);

  // ==================== CUSTOM HOOKS ====================
  const configData = useConfigData();
  const styles = useMemo(() => createEmbedButtonStyles({
    ...defaultStyles,
    ...(containerInset != null && {
      containerInset
    })
  }, configData), [configData, containerInset]);
  const {
    callDuration,
    resetDuration
  } = useCallDuration(connectionState);

  // Keep ref in sync so connection-state effect always reads latest duration
  useEffect(() => {
    callDurationRef.current = callDuration;
  }, [callDuration]);

  // Keep SharedValue in sync so pan-gesture worklets always use the current
  // open state without the gesture needing to be recreated.
  useEffect(() => {
    isOpenShared.value = isOpen;
  }, [isOpen, isOpenShared]);
  const {
    handleStartCall: _handleStartCall,
    handleEndCall,
    handleMicToggle
  } = useCallManagement({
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
  const handleStartCall = useCallback(async () => {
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
  } = useInactivityBehavior({
    configData,
    isOpen,
    isLoading,
    hasActiveToken: !!tokenDetails?.token,
    onStartCall: handleStartCall
  });

  // ==================== ANIMATIONS ====================
  const animationValues = useAnimationValues();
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
  useButtonAnimations(isOpen || hasLivekitData, menuAnimation, buttonWidth, offset, start, expandDirection);
  useInputSectionAnimations(hasLivekitData, inputSectionProgress, buttonHeight);
  useBreathingAnimation(isOpen, isAutoOpen, buttonScale);
  const buttonAnimatedStyles = useButtonAnimatedStyles(isOpen, offset, buttonWidth, isPressed, buttonScale, buttonHeight);
  const expandedContentAnimatedStyles = useExpandedContentAnimatedStyles(menuAnimation);
  const popupAnimatedStyles = usePopupAnimatedStyles(offset, isPressed);
  const panGesture = useMemo(() => createPanGesture(isPressed, offset, start, isOpenShared, setIsAutoOpen, setExpandDirection),
  // isOpenShared is a stable ref whose .value is kept in sync via useEffect,
  // so isOpen does not need to be in deps — the gesture is not recreated on
  // every open/close toggle.
  [isPressed, offset, start, isOpenShared, setIsAutoOpen]);

  // Derive buttonIsOnLeft from the actual button position on the UI thread.
  // Matches the same midX threshold used inside usePopupAnimatedStyles.
  const LEFT_MID_X = -(SCREEN_WIDTH - BUTTON_DIMENSIONS.WIDTH - 35) / 2;
  useAnimatedReaction(() => offset.value.x <= LEFT_MID_X, (isLeft, wasLeft) => {
    if (isLeft !== wasLeft) {
      runOnJS(setButtonIsOnLeft)(isLeft);
    }
  });

  // ==================== AGENT EVENT EMISSIONS ====================
  // Emit agent connected/disconnected events based on connection state
  // Track previous connection state to properly detect disconnection
  const prevConnectionStateRef = useRef(connectionState);
  const lastEmittedEventRef = useRef(null);
  useEffect(() => {
    const prevState = prevConnectionStateRef.current;

    // Check if we should emit connected event
    if (connectionState === ConnectionState.Connected && prevState !== ConnectionState.Connected) {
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
      Embed.event.emit(AgentEvent.AGENT_CONNECTED, {
        timestamp: new Date().toISOString(),
        metadata: {
          callDuration: 0
        }
      }).catch(error => {
        console.error('Error emitting connected event:', error);
      });

      // Send analytics to backend when agent conversation has started (connected)
      Embed.Event(EventKeys.ANALYTICS_DATA, {
        event_name: 'agent_conversation_started'
      }).catch(error => {
        console.error('Error sending agent_conversation_started analytics:', error);
      });
    } else if (prevState === ConnectionState.Connected && connectionState !== ConnectionState.Connected) {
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
      Embed.event.emit(AgentEvent.AGENT_DISCONNECTED, {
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
  useEffect(() => {
    const popupVisible = isAutoOpen && !isOpen;
    if (!popupVisible) return;
    const emitPopupEvent = async () => {
      await Embed.Event(EventKeys.ANALYTICS_DATA, {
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
  const prevLivekitDataRef = useRef(false);
  useEffect(() => {
    const isLivekitData = hasLivekitData;
    if (isLivekitData && !prevLivekitDataRef.current) {
      prevLivekitDataRef.current = true;
      Embed.Event(EventKeys.ANALYTICS_DATA, {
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
  const handleButtonPress = useCallback(() => {
    const eventName = isOpen ? 'agent_tap_to_close' : 'agent_tap_to_open';
    // Fire-and-forget: analytics must never block the UI animation
    Embed.Event(EventKeys.ANALYTICS_DATA, {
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
  const handleConnected = useCallback(() => {
    // Reserved for connection success side effects (e.g. analytics)
  }, []);

  // ==================== COMPUTED VALUES ====================
  const lottieSource = useMemo(() => ({
    uri: configData?.agentAvatar?.avatarUrl || ICON_URLS.AMPLIFY_ANIMATION
  }), [configData?.agentAvatar?.avatarUrl]);
  const micIconSource = useMemo(() => ({
    uri: isMicMuted ? ICON_URLS.MIC_OFF : ICON_URLS.MIC_ON
  }), [isMicMuted]);
  const statusText = useMemo(() => {
    // isStarting gives immediate "Connecting..." before isLoading becomes true
    if (isStarting || isLoading) return 'Connecting...';
    if (tokenDetails?.token) return formatDuration(callDuration);
    return configData?.agentTextContent?.agentType ?? 'Onboarding Agent';
  }, [isStarting, isLoading, tokenDetails?.token, callDuration, configData?.agentTextContent?.agentType]);
  const gradientColors = useMemo(() => configData?.colorPalette?.grad1 != null && configData?.colorPalette?.grad2 != null ? [configData.colorPalette.grad1, configData.colorPalette.grad2] : DEFAULT_GRADIENT_COLORS, [configData?.colorPalette?.grad1, configData?.colorPalette?.grad2]);
  const agentName = configData?.agentTextContent?.agentName ?? 'Your AI Agent';
  const popupText = configData?.collapsedView?.tooltipMessage ?? 'Any doubts? Ask agent now';
  const connectButtonText = configData?.agentTextContent?.buttonText ?? 'Start Call';
  const tooltipBaseColor = configData?.colorPalette?.tooltipBackgroundColor ?? 'rgba(0, 0, 0, 0.75)';
  const tooltipGradientColors = [tooltipBaseColor, darkenColor(tooltipBaseColor)];
  const isLivekitData = hasLivekitData;
  const gradientStyle = useMemo(() => [styles.linearGradient, isLivekitData ? styles.linearGradientColumn : isOpen ? styles.expandedLinearGradient : styles.collapsedLinearGradient], [isOpen, isLivekitData, styles]);
  const isConnected = !!tokenDetails?.token;

  // ==================== EARLY RETURNS ====================
  if (!configData) return null;

  // ==================== RENDER ====================
  return /*#__PURE__*/_jsxs(View, {
    style: [styles.container, isLivekitData && {
      bottom: FOOTER_SAFE_INSET
    }],
    children: [isAutoOpen && !isOpen && /*#__PURE__*/_jsx(Animated.View, {
      style: [popupAnimatedStyles, buttonIsOnLeft ? styles.popupContainerLeft : styles.popupContainer],
      accessibilityLabel: popupText,
      accessibilityLiveRegion: "polite",
      children: /*#__PURE__*/_jsx(LinearGradient, {
        colors: tooltipGradientColors,
        start: GRADIENT_START,
        end: GRADIENT_END,
        style: styles.popupGradient,
        children: /*#__PURE__*/_jsx(View, {
          style: styles.popupPadding,
          children: /*#__PURE__*/_jsx(Text, {
            style: styles.popupText,
            children: popupText
          })
        })
      })
    }), /*#__PURE__*/_jsx(GestureDetector, {
      gesture: panGesture,
      children: /*#__PURE__*/_jsx(Animated.View, {
        pointerEvents: "auto",
        style: [styles.button, buttonAnimatedStyles, isLivekitData ? styles.expandedButtonWhite : styles.buttonContent],
        children: /*#__PURE__*/_jsxs(LinearGradient, {
          colors: gradientColors,
          start: GRADIENT_START,
          end: GRADIENT_END,
          style: gradientStyle,
          angle: 0,
          angleCenter: GRADIENT_ANGLE_CENTER,
          children: [tokenDetails?.token && /*#__PURE__*/_jsx(Voice, {
            url: tokenDetails.server_url,
            token: tokenDetails.token,
            onDisconnected: handleEndCall,
            roomRef: roomRef,
            onConnected: handleConnected
          }), isLivekitData ? /*#__PURE__*/_jsxs(View, {
            style: styles.expandedCallViewWrapper,
            children: [/*#__PURE__*/_jsxs(View, {
              style: styles.callContentArea,
              children: [/*#__PURE__*/_jsx(GHPressable, {
                id: "close_button_id",
                onPress: clearDataReceived,
                style: ({
                  pressed
                }) => [styles.closeButton, pressed && {
                  opacity: 0.7
                }],
                accessibilityLabel: "Close",
                accessibilityRole: "button",
                children: /*#__PURE__*/_jsx(Image, {
                  source: CLOSE_ICON_SOURCE,
                  style: styles.popupCloseIcon
                })
              }), livekitData.type === 'calculation' && /*#__PURE__*/_jsx(View, {
                style: styles.callContentTextContainer,
                children: /*#__PURE__*/_jsx(ScrollView, {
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
                  children: /*#__PURE__*/_jsx(Typewriter, {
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
            }), /*#__PURE__*/_jsxs(View, {
              style: styles.expandedContentContainer,
              children: [/*#__PURE__*/_jsx(GHPressable, {
                id: "open_button_id",
                onPress: handleButtonPress,
                style: ({
                  pressed
                }) => [styles.pressable, pressed && {
                  opacity: 0.7
                }],
                children: configData?.agentAvatar?.avatarType === 'image' ? /*#__PURE__*/_jsx(Image, {
                  source: {
                    uri: configData?.agentAvatar?.avatarUrl
                  },
                  style: styles.iconImage
                }) : /*#__PURE__*/_jsx(LottieView, {
                  ref: lottieRef,
                  source: lottieSource,
                  autoPlay: true,
                  loop: true,
                  style: styles.iconImage,
                  enableMergePathsAndroidForKitKatAndAbove: true,
                  enableSafeModeAndroid: true
                })
              }), /*#__PURE__*/_jsxs(View, {
                style: styles.leftContentSection,
                children: [/*#__PURE__*/_jsx(Text, {
                  style: [styles.agentNameText, styles.leftAlignedText],
                  numberOfLines: 1,
                  ellipsizeMode: "tail",
                  children: agentName
                }), /*#__PURE__*/_jsx(Text, {
                  style: [styles.leftAlignedText, styles.statusText],
                  numberOfLines: 1,
                  ellipsizeMode: "tail",
                  children: statusText
                })]
              }), /*#__PURE__*/_jsx(View, {
                style: styles.middleContentSection,
                children: /*#__PURE__*/_jsx(WaveformVisualizer, {
                  roomRef: roomRef
                })
              }), /*#__PURE__*/_jsx(View, {
                style: [styles.rightContentSection, styles.rightContentSectionPadded],
                children: /*#__PURE__*/_jsx(View, {
                  style: styles.buttonContainer,
                  children: !isConnected ? /*#__PURE__*/_jsx(GHPressable, {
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
                    children: /*#__PURE__*/_jsx(Text, {
                      style: styles.startCallText,
                      children: connectButtonText
                    })
                  }) : /*#__PURE__*/_jsxs(_Fragment, {
                    children: [/*#__PURE__*/_jsx(GHPressable, {
                      id: "mute_button_id",
                      style: ({
                        pressed
                      }) => [styles.muteButton, pressed && {
                        opacity: 0.7
                      }],
                      onPress: handleMicToggle,
                      accessibilityLabel: isMicMuted ? 'Unmute microphone' : 'Mute microphone',
                      accessibilityRole: "button",
                      children: /*#__PURE__*/_jsx(Image, {
                        source: micIconSource,
                        style: styles.buttonImage
                      })
                    }), /*#__PURE__*/_jsx(GHPressable, {
                      id: "end_call_button_id",
                      onPress: handleEndCall,
                      style: ({
                        pressed
                      }) => [styles.endCallButton, pressed && {
                        opacity: 0.7
                      }],
                      accessibilityLabel: "End call",
                      accessibilityRole: "button",
                      children: /*#__PURE__*/_jsx(Image, {
                        source: END_CALL_SOURCE,
                        style: styles.buttonImage
                      })
                    })]
                  })
                })
              })]
            })]
          }) : /*#__PURE__*/_jsxs(_Fragment, {
            children: [/*#__PURE__*/_jsx(GHPressable, {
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
                width: BUTTON_DIMENSIONS.WIDTH,
                height: BUTTON_DIMENSIONS.HEIGHT
              }, pressed && {
                opacity: 0.7
              }],
              children: /*#__PURE__*/_jsx(LottieView, {
                ref: lottieRef,
                source: lottieSource,
                autoPlay: true,
                loop: true,
                style: [styles.iconImage, !isOpen && {
                  width: BUTTON_DIMENSIONS.WIDTH,
                  height: BUTTON_DIMENSIONS.HEIGHT
                }],
                enableMergePathsAndroidForKitKatAndAbove: true,
                enableSafeModeAndroid: true
              })
            }), isOpen && /*#__PURE__*/_jsxs(Animated.View, {
              style: [styles.expandedContentContainer, expandedContentAnimatedStyles],
              children: [/*#__PURE__*/_jsxs(View, {
                style: styles.leftContentSection,
                children: [/*#__PURE__*/_jsx(Text, {
                  style: [styles.agentNameText, styles.leftAlignedText],
                  children: agentName
                }), /*#__PURE__*/_jsx(Text, {
                  style: [styles.leftAlignedText, styles.statusText],
                  children: statusText
                })]
              }), /*#__PURE__*/_jsx(View, {
                style: styles.middleContentSection,
                children: /*#__PURE__*/_jsx(WaveformVisualizer, {
                  roomRef: roomRef
                })
              }), /*#__PURE__*/_jsx(View, {
                style: styles.rightContentSection,
                children: /*#__PURE__*/_jsx(View, {
                  style: styles.buttonContainer,
                  children: !isConnected ? /*#__PURE__*/_jsx(GHPressable, {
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
                    children: /*#__PURE__*/_jsx(Text, {
                      style: styles.startCallText,
                      children: connectButtonText
                    })
                  }) : /*#__PURE__*/_jsxs(_Fragment, {
                    children: [/*#__PURE__*/_jsx(GHPressable, {
                      id: "mute_button_id",
                      style: ({
                        pressed
                      }) => [styles.muteButton, pressed && {
                        opacity: 0.7
                      }],
                      onPress: handleMicToggle,
                      accessibilityLabel: isMicMuted ? 'Unmute microphone' : 'Mute microphone',
                      accessibilityRole: "button",
                      children: /*#__PURE__*/_jsx(Image, {
                        source: micIconSource,
                        style: styles.buttonImage
                      })
                    }), /*#__PURE__*/_jsx(GHPressable, {
                      id: "end_call_button_id",
                      onPress: handleEndCall,
                      style: ({
                        pressed
                      }) => [styles.endCallButton, pressed && {
                        opacity: 0.7
                      }],
                      accessibilityLabel: "End call",
                      accessibilityRole: "button",
                      children: /*#__PURE__*/_jsx(Image, {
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
export default EmbedButton;
//# sourceMappingURL=EmbedButton.js.map