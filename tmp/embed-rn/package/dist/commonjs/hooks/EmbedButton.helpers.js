"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.parseDelayMs = exports.formatDuration = exports.darkenColor = exports.clamp = exports.calculateMaxY = exports.calculateMaxX = exports.SCREEN_WIDTH = exports.SCREEN_HEIGHT = exports.ICON_URLS = exports.FOOTER_SAFE_INSET = exports.DEFAULT_POPUP_DELAY_MS = exports.DEFAULT_GRADIENT_COLORS = exports.BUTTON_DIMENSIONS = void 0;
var _reactNative = require("react-native");
/**
 * @file EmbedButton.helpers.ts
 * @description Helper functions and utilities for the EmbedButton component
 */

// ==================== CONSTANTS ====================
const {
  width: SCREEN_WIDTH,
  height: SCREEN_HEIGHT
} = _reactNative.Dimensions.get('window');

/** Bottom inset when expanded so host app footer remains visible */
exports.SCREEN_HEIGHT = SCREEN_HEIGHT;
exports.SCREEN_WIDTH = SCREEN_WIDTH;
const FOOTER_SAFE_INSET = exports.FOOTER_SAFE_INSET = 80;

/**
 * Darkens a hex or rgba color by the given factor (0–1).
 * Returns a darker shade suitable for use as a gradient end color.
 */
const darkenColor = (color, factor = 0.35) => {
  if (color.startsWith('rgba')) {
    const m = color.match(/rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\s*\)/);
    if (m) {
      const r = Math.max(0, Math.floor(parseInt(m[1], 10) * (1 - factor)));
      const g = Math.max(0, Math.floor(parseInt(m[2], 10) * (1 - factor)));
      const b = Math.max(0, Math.floor(parseInt(m[3], 10) * (1 - factor)));
      const a = Math.min(1, parseFloat(m[4]) + 0.25);
      return `rgba(${r}, ${g}, ${b}, ${a})`;
    }
  }
  if (color.startsWith('rgb')) {
    const m = color.match(/rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)/);
    if (m) {
      const r = Math.max(0, Math.floor(parseInt(m[1], 10) * (1 - factor)));
      const g = Math.max(0, Math.floor(parseInt(m[2], 10) * (1 - factor)));
      const b = Math.max(0, Math.floor(parseInt(m[3], 10) * (1 - factor)));
      return `rgb(${r}, ${g}, ${b})`;
    }
  }
  if (color.startsWith('#')) {
    const hex = color.replace('#', '');
    const full = hex.length === 3 ? hex.split('').map(c => c + c).join('') : hex;
    const r = Math.max(0, Math.floor(parseInt(full.slice(0, 2), 16) * (1 - factor)));
    const g = Math.max(0, Math.floor(parseInt(full.slice(2, 4), 16) * (1 - factor)));
    const b = Math.max(0, Math.floor(parseInt(full.slice(4, 6), 16) * (1 - factor)));
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }
  return color;
};
exports.darkenColor = darkenColor;
const BUTTON_DIMENSIONS = exports.BUTTON_DIMENSIONS = {
  WIDTH: 60,
  HEIGHT: 60,
  EXPANDED_WIDTH: SCREEN_WIDTH * 0.9,
  /** Height of the card when input section is expanded (connected state) */
  EXPANDED_VERTICAL_HEIGHT: 520,
  /** Height of the input area when expanded */
  INPUT_SECTION_HEIGHT: 280
};
const ICON_URLS = exports.ICON_URLS = {
  MIC_ON: 'https://revrag-dev.s3.ap-south-1.amazonaws.com/Avatars/Mute+button.png',
  MIC_OFF: 'https://revrag-dev.s3.ap-south-1.amazonaws.com/Avatars/unmute.png',
  END_CALL: 'https://revrag-dev.s3.ap-south-1.amazonaws.com/Avatars/end+button.png',
  AMPLIFY_ANIMATION: 'https://revrag-dev.s3.ap-south-1.amazonaws.com/Avatars/amplify.json',
  CLOSE_ICON: 'https://revrag-dev.s3.ap-south-1.amazonaws.com/Avatars/close.png'
};
const DEFAULT_GRADIENT_COLORS = exports.DEFAULT_GRADIENT_COLORS = ['#1E0844', '#B391F3'];
const DEFAULT_POPUP_DELAY_MS = exports.DEFAULT_POPUP_DELAY_MS = 15000;

// ==================== TYPES ====================

// ==================== HELPER FUNCTIONS ====================

/**
 * Safely parse delay value to ensure it's a valid number
 */
const parseDelayMs = delay => {
  if (typeof delay === 'number') {
    return delay;
  }
  const parsed = Number(delay);
  return Number.isFinite(parsed) ? parsed : DEFAULT_POPUP_DELAY_MS;
};

/**
 * Format seconds to MM:SS format
 */
exports.parseDelayMs = parseDelayMs;
const formatDuration = seconds => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
};

/**
 * Calculate the max X position for button drag constraints
 */
exports.formatDuration = formatDuration;
const calculateMaxX = isOpen => {
  'worklet';

  const width = isOpen ? BUTTON_DIMENSIONS.EXPANDED_WIDTH : BUTTON_DIMENSIONS.WIDTH;
  return SCREEN_WIDTH - width - 35;
};

/**
 * Calculate the max Y position for button drag constraints
 */
exports.calculateMaxX = calculateMaxX;
const calculateMaxY = () => {
  'worklet';

  return SCREEN_HEIGHT - 150;
};

/**
 * Clamp a value between a min and max
 */
exports.calculateMaxY = calculateMaxY;
const clamp = (value, min, max) => {
  'worklet';

  return Math.min(Math.max(value, min), max);
};
exports.clamp = clamp;
//# sourceMappingURL=EmbedButton.helpers.js.map