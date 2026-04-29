"use strict";

/**
 * EmbedAudioWave — Waveform visualizer for the voice agent.
 *
 * Replaced the original implementation which used two JS-thread setInterval loops
 * and useNativeDriver:false (causing jank on iOS physical devices) with:
 *  - A single 500ms interval that only writes to a Reanimated shared value
 *    (no React state updates, no re-renders from audio polling)
 *  - Per-bar Reanimated useAnimatedStyle running on the UI thread (no JS thread animation)
 */

import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { jsx as _jsx } from "react/jsx-runtime";
const BAR_COUNT = 10;

// Max height (px) for each bar — edge bars are shorter for a natural wave shape
const BAR_MAX_HEIGHTS = [6, 10, 16, 22, 25, 22, 16, 10, 6, 4];

// Phase offset per bar so bars animate at staggered times (creates wave effect)
const BAR_PHASE_OFFSETS = [0, 60, 120, 180, 240, 180, 120, 60, 0, 30];
const AnimatedBar = ({
  waveProgress,
  isActive,
  maxHeight,
  phaseOffset,
  isEdge
}) => {
  const barStyle = useAnimatedStyle(() => {
    'worklet';

    if (!isActive.value) {
      return {
        height: 2
      };
    }
    // Compute a sine-wave height from the shared progress value + per-bar phase offset
    const phase = (waveProgress.value + phaseOffset) % 1000 / 1000;
    const height = Math.max(2, Math.abs(Math.sin(phase * Math.PI * 2)) * maxHeight);
    return {
      height
    };
  });
  return /*#__PURE__*/_jsx(Animated.View, {
    style: [styles.bar, isEdge ? styles.barEdge : styles.barCenter, barStyle]
  });
};
export const WaveformVisualizer = ({
  roomRef
}) => {
  // Shared values live on the UI thread — no React re-renders needed
  const isActive = useSharedValue(false);
  const waveProgress = useSharedValue(0);
  const lastActiveState = useRef(false);
  const intervalRef = useRef(null);
  useEffect(() => {
    const checkAudioActivity = () => {
      const room = roomRef.current;
      let speaking = false;
      if (room?.state === 'connected') {
        room.remoteParticipants.forEach(participant => {
          const audioLevel = participant.audioLevel || 0;
          if (audioLevel > 0.05 || participant.isSpeaking) {
            speaking = true;
          }
        });
      }
      if (speaking === lastActiveState.current) return;
      lastActiveState.current = speaking;
      if (speaking) {
        isActive.value = true;
        // Run the wave progress counter continuously on the UI thread
        waveProgress.value = withRepeat(withSequence(withTiming(1000, {
          duration: 1200
        }), withTiming(0, {
          duration: 0
        })), -1, false);
      } else {
        isActive.value = false;
        cancelAnimation(waveProgress);
        waveProgress.value = withTiming(0, {
          duration: 400
        });
      }
    };
    checkAudioActivity();
    intervalRef.current = setInterval(checkAudioActivity, 500);
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      cancelAnimation(waveProgress);
      isActive.value = false;
    };
  }, [roomRef, isActive, waveProgress]);
  return /*#__PURE__*/_jsx(View, {
    style: styles.container,
    children: BAR_MAX_HEIGHTS.map((maxH, idx) => /*#__PURE__*/_jsx(AnimatedBar, {
      waveProgress: waveProgress,
      isActive: isActive,
      maxHeight: maxH,
      phaseOffset: BAR_PHASE_OFFSETS[idx] ?? 0,
      isEdge: idx <= 1 || idx >= BAR_COUNT - 2
    }, idx))
  });
};
const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    height: '100%',
    alignSelf: 'center',
    justifyContent: 'center',
    zIndex: 1000
  },
  bar: {
    borderRadius: 100,
    alignSelf: 'center',
    margin: 1.5,
    width: 4
  },
  barEdge: {
    backgroundColor: 'rgba(255, 255, 255, 0.5)'
  },
  barCenter: {
    backgroundColor: 'white'
  }
});
//# sourceMappingURL=EmbedAudioWave.js.map