"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.WaveformVisualizer = void 0;
var _react = require("react");
var _reactNative = require("react-native");
var _reactNativeReanimated = _interopRequireWildcard(require("react-native-reanimated"));
var _jsxRuntime = require("react/jsx-runtime");
function _interopRequireWildcard(e, t) { if ("function" == typeof WeakMap) var r = new WeakMap(), n = new WeakMap(); return (_interopRequireWildcard = function (e, t) { if (!t && e && e.__esModule) return e; var o, i, f = { __proto__: null, default: e }; if (null === e || "object" != typeof e && "function" != typeof e) return f; if (o = t ? n : r) { if (o.has(e)) return o.get(e); o.set(e, f); } for (const t in e) "default" !== t && {}.hasOwnProperty.call(e, t) && ((i = (o = Object.defineProperty) && Object.getOwnPropertyDescriptor(e, t)) && (i.get || i.set) ? o(f, t, i) : f[t] = e[t]); return f; })(e, t); }
/**
 * EmbedAudioWave — Waveform visualizer for the voice agent.
 *
 * Replaced the original implementation which used two JS-thread setInterval loops
 * and useNativeDriver:false (causing jank on iOS physical devices) with:
 *  - A single 500ms interval that only writes to a Reanimated shared value
 *    (no React state updates, no re-renders from audio polling)
 *  - Per-bar Reanimated useAnimatedStyle running on the UI thread (no JS thread animation)
 */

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
  const barStyle = (0, _reactNativeReanimated.useAnimatedStyle)(() => {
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
  return /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNativeReanimated.default.View, {
    style: [styles.bar, isEdge ? styles.barEdge : styles.barCenter, barStyle]
  });
};
const WaveformVisualizer = ({
  roomRef
}) => {
  // Shared values live on the UI thread — no React re-renders needed
  const isActive = (0, _reactNativeReanimated.useSharedValue)(false);
  const waveProgress = (0, _reactNativeReanimated.useSharedValue)(0);
  const lastActiveState = (0, _react.useRef)(false);
  const intervalRef = (0, _react.useRef)(null);
  (0, _react.useEffect)(() => {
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
        waveProgress.value = (0, _reactNativeReanimated.withRepeat)((0, _reactNativeReanimated.withSequence)((0, _reactNativeReanimated.withTiming)(1000, {
          duration: 1200
        }), (0, _reactNativeReanimated.withTiming)(0, {
          duration: 0
        })), -1, false);
      } else {
        isActive.value = false;
        (0, _reactNativeReanimated.cancelAnimation)(waveProgress);
        waveProgress.value = (0, _reactNativeReanimated.withTiming)(0, {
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
      (0, _reactNativeReanimated.cancelAnimation)(waveProgress);
      isActive.value = false;
    };
  }, [roomRef, isActive, waveProgress]);
  return /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.View, {
    style: styles.container,
    children: BAR_MAX_HEIGHTS.map((maxH, idx) => /*#__PURE__*/(0, _jsxRuntime.jsx)(AnimatedBar, {
      waveProgress: waveProgress,
      isActive: isActive,
      maxHeight: maxH,
      phaseOffset: BAR_PHASE_OFFSETS[idx] ?? 0,
      isEdge: idx <= 1 || idx >= BAR_COUNT - 2
    }, idx))
  });
};
exports.WaveformVisualizer = WaveformVisualizer;
const styles = _reactNative.StyleSheet.create({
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