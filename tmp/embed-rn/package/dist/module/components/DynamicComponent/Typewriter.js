"use strict";

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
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
  const lines = useMemo(() => Array.isArray(linesProp) ? linesProp : [], [linesProp]);
  const [completedLines, setCompletedLines] = useState([]);
  const [currentCharIndex, setCurrentCharIndex] = useState(0);
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [isDone, setIsDone] = useState(false);
  const blinkAnim = useRef(new Animated.Value(1)).current;

  // When new data arrives (lines prop changes), reset and type from the start
  const linesKey = useMemo(() => JSON.stringify(lines), [lines]);
  useEffect(() => {
    setCompletedLines([]);
    setCurrentCharIndex(0);
    setCurrentLineIndex(0);
    setIsDone(false);
  }, [linesKey]);
  const isAllDone = currentLineIndex >= lines.length;

  // Cursor blink animation
  useEffect(() => {
    if (!showCursor || isAllDone) return;
    const loop = Animated.loop(Animated.sequence([Animated.timing(blinkAnim, {
      toValue: 0,
      duration: 500,
      useNativeDriver: true
    }), Animated.timing(blinkAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true
    })]));
    loop.start();
    return () => loop.stop();
  }, [showCursor, isAllDone, blinkAnim]);
  const handleTyping = useCallback(() => {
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
  useEffect(() => {
    if (isAllDone) return;
    const timer = setTimeout(handleTyping, typingSpeed);
    return () => clearTimeout(timer);
  }, [handleTyping, typingSpeed, isAllDone]);
  useEffect(() => {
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
  return /*#__PURE__*/_jsxs(View, {
    style: [styles.container, containerStyle],
    children: [completedLines.map((line, index) => /*#__PURE__*/_jsx(Text, {
      style: [styles.text, textStyle],
      children: line
    }, index)), !isAllDone && /*#__PURE__*/_jsxs(View, {
      style: styles.currentLine,
      children: [/*#__PURE__*/_jsx(Text, {
        style: [styles.text, textStyle],
        children: typedText
      }), isShowingCursor && /*#__PURE__*/_jsx(Animated.View, {
        style: [styles.cursor, {
          opacity: blinkAnim
        }, cursorStyle]
      })]
    })]
  });
};
export default Typewriter;

// Android uses filename (no extension); iOS uses the font's internal name
const typewriterFont = Platform.OS === 'android' ? 'PlaywriteNZBasic-ExtraLight' : 'Playwrite NZ Basic ExtraLight';
const styles = StyleSheet.create({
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