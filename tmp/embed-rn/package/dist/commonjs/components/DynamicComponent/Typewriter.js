"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.default = void 0;
var _react = require("react");
var _reactNative = require("react-native");
var _jsxRuntime = require("react/jsx-runtime");
const Typewriter = ({
  lines: linesProp,
  typingSpeed = 100,
  pauseDuration = 1000,
  containerStyle,
  textStyle,
  cursorStyle,
  showCursor = true,
  onViewClose,
  viewCloseDelay = 15000
}) => {
  const lines = (0, _react.useMemo)(() => Array.isArray(linesProp) ? linesProp : [], [linesProp]);
  const [completedLines, setCompletedLines] = (0, _react.useState)([]);
  const [currentCharIndex, setCurrentCharIndex] = (0, _react.useState)(0);
  const [currentLineIndex, setCurrentLineIndex] = (0, _react.useState)(0);
  const [isDone, setIsDone] = (0, _react.useState)(false);
  const blinkAnim = (0, _react.useRef)(new _reactNative.Animated.Value(1)).current;

  // When new data arrives (lines prop changes), reset and type from the start
  const linesKey = (0, _react.useMemo)(() => JSON.stringify(lines), [lines]);
  (0, _react.useEffect)(() => {
    setCompletedLines([]);
    setCurrentCharIndex(0);
    setCurrentLineIndex(0);
    setIsDone(false);
  }, [linesKey]);
  const isAllDone = currentLineIndex >= lines.length;

  // Cursor blink animation
  (0, _react.useEffect)(() => {
    if (!showCursor || isAllDone) return;
    const loop = _reactNative.Animated.loop(_reactNative.Animated.sequence([_reactNative.Animated.timing(blinkAnim, {
      toValue: 0,
      duration: 500,
      useNativeDriver: true
    }), _reactNative.Animated.timing(blinkAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true
    })]));
    loop.start();
    return () => loop.stop();
  }, [showCursor, isAllDone, blinkAnim]);
  const handleTyping = (0, _react.useCallback)(() => {
    if (isAllDone || isDone) return;
    const currentLine = lines[currentLineIndex];
    if (currentLine === undefined) return;
    if (currentCharIndex < currentLine.length) {
      setCurrentCharIndex(prev => prev + 1);
    } else {
      setIsDone(true);
      setTimeout(() => {
        setCompletedLines(prev => [...prev, currentLine]);
        setCurrentLineIndex(prev => prev + 1);
        setCurrentCharIndex(0);
        setIsDone(false);
      }, pauseDuration);
    }
  }, [currentCharIndex, currentLineIndex, isAllDone, isDone, lines, pauseDuration]);
  (0, _react.useEffect)(() => {
    if (isAllDone) return;
    const timer = setTimeout(handleTyping, typingSpeed);
    return () => clearTimeout(timer);
  }, [handleTyping, typingSpeed, isAllDone]);
  (0, _react.useEffect)(() => {
    if (!isAllDone) return;
    const closeTimer = setTimeout(() => {
      onViewClose?.(true);
    }, viewCloseDelay);
    // Clear on unmount to avoid calling onViewClose on an already-cleaned parent
    return () => clearTimeout(closeTimer);
  }, [isAllDone, onViewClose, viewCloseDelay]);
  const currentLine = lines[currentLineIndex] ?? '';
  const typedText = currentLine.substring(0, currentCharIndex);
  const isShowingCursor = showCursor && !isAllDone;
  return /*#__PURE__*/(0, _jsxRuntime.jsxs)(_reactNative.View, {
    style: [styles.container, containerStyle],
    children: [completedLines.map((line, index) => /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
      style: [styles.text, textStyle],
      children: line
    }, index)), !isAllDone && /*#__PURE__*/(0, _jsxRuntime.jsxs)(_reactNative.View, {
      style: styles.currentLine,
      children: [/*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
        style: [styles.text, textStyle],
        children: typedText
      }), isShowingCursor && /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Animated.View, {
        style: [styles.cursor, {
          opacity: blinkAnim
        }, cursorStyle]
      })]
    })]
  });
};
var _default = exports.default = Typewriter; // Android uses filename (no extension); iOS uses the font's internal name
const typewriterFont = _reactNative.Platform.OS === 'android' ? 'PlaywriteNZBasic-ExtraLight' : 'Playwrite NZ Basic ExtraLight';
const styles = _reactNative.StyleSheet.create({
  container: {
    flexDirection: 'column'
  },
  text: {
    fontSize: 16,
    color: '#000',
    fontFamily: typewriterFont
  },
  currentLine: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  cursor: {
    marginLeft: 4,
    width: 3,
    height: 20,
    backgroundColor: '#000'
  }
});
//# sourceMappingURL=Typewriter.js.map