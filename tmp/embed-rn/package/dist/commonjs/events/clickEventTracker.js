"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.__testHandleTrackedClick = __testHandleTrackedClick;
exports.clickCounter = void 0;
exports.getElementRegistry = getElementRegistry;
exports.install = install;
exports.isClickTrackerInstalled = isClickTrackerInstalled;
exports.setWidgetVisible = setWidgetVisible;
var _react = _interopRequireDefault(require("react"));
var _reactNative = require("react-native");
var _embedEvent = _interopRequireDefault(require("./embed.event.js"));
var _embedTypes = require("./embed.types.js");
var _clickCounter, _clickCounter2;
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
/**
 * Click Event Tracker
 * Patches click/press events when the widget is visible. Only handles (logs/sends) events
 * on screens where the Embed widget is visible. Triggered internally from EmbedProvider.
 */

/** Minimal in-memory registry for patched elements (mount/unmount). */
const ElementRegistry = {
  _map: new Map(),
  register(id, data) {
    this._map.set(id, data);
  },
  unregister(id) {
    this._map.delete(id);
  },
  update(id, updates) {
    const entry = this._map.get(id);
    if (entry) Object.assign(entry, updates);
  },
  get(id) {
    return this._map.get(id);
  }
};
let clickCounter = exports.clickCounter = 0;

/** When false, handleTrackedClick no-ops. Set by EmbedProvider based on widget visibility. */
const widgetVisibleRef = {
  current: false
};

/**
 * Called by EmbedProvider when the widget is shown or hidden on the current screen.
 * Only click events on screens where the widget is visible are handled (logged/sent).
 */
function setWidgetVisible(visible) {
  widgetVisibleRef.current = visible;
}

/**
 * Handles a tracked click: only when widget is visible; only when elementId is present.
 * Sends the event to the main flow via ANALYTICS_DATA.
 */
function handleTrackedClick(data) {
  if (!widgetVisibleRef.current) return;
  const elementId = data?.elementId != null ? String(data.elementId).trim() : '';
  if (!elementId) return;
  _embedEvent.default.Event(_embedTypes.EventKeys.ANALYTICS_DATA, {
    event_name: `${elementId}_pressed`,
    timestamp: data.timestamp,
    type: data.type,
    component: data.component,
    clickSequence: data.clickSequence
  }).catch(error => {
    console.warn('[ClickEventTracker] Failed to send click event:', error);
  });
}

/**
 * Test-only: invokes handleTrackedClick with given data. Used by tests to assert
 * widget visibility and elementId gating without rendering touchables.
 */
function __testHandleTrackedClick(data) {
  handleTrackedClick(data);
}

/**
 * Generic touchable component patcher. Wraps the original component with ref forwarding,
 * element registration, and click tracking.
 */
const createTouchablePatcher = (componentName, OriginalComponent) => {
  const Patched = /*#__PURE__*/_react.default.forwardRef((props, ref) => {
    // Use a stable ref-initialized ID so clickCounter++ never fires during render.
    // Calling clickCounter++ during render is a side effect that breaks StrictMode
    // and causes the registry effect to re-run on every re-render.
    const stableIdRef = _react.default.useRef(null);
    if (stableIdRef.current === null) {
      stableIdRef.current = props.id || props.name || `${componentName.toLowerCase()}-${_clickCounter = clickCounter++, exports.clickCounter = clickCounter, _clickCounter}`;
    }
    const id = props.id || props.name || stableIdRef.current;
    const originalOnPress = props.onPress;
    const originalOnPressIn = props.onPressIn;
    const internalRef = _react.default.useRef(null);
    _react.default.useImperativeHandle(ref, () => internalRef.current);

    // Register element on mount, unregister on unmount
    _react.default.useEffect(() => {
      ElementRegistry.register(id, {
        id,
        ref: internalRef,
        type: componentName,
        props
      });
      return () => {
        ElementRegistry.unregister(id);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps -- only register/unregister on mount
    }, [id]);
    _react.default.useEffect(() => {
      ElementRegistry.update(id, {
        props,
        label: props.accessibilityLabel || props.label,
        testID: props.testID,
        name: props.name || props.id
      });
      // eslint-disable-next-line react-hooks/exhaustive-deps -- update only when identity props change
    }, [id, props.accessibilityLabel, props.label, props.testID, props.name, props.id]);
    const enhancedProps = {
      ...props,
      onPress: event => {
        const clickSequence = (_clickCounter2 = clickCounter++, exports.clickCounter = clickCounter, _clickCounter2);
        const data = {
          elementId: id,
          timestamp: new Date().toISOString(),
          type: 'press',
          component: componentName,
          clickSequence
        };
        handleTrackedClick(data);
        if (originalOnPress) {
          originalOnPress(event);
        }
      },
      // Only set onPressIn when the original prop exists — otherwise some components
      // (e.g. TouchableHighlight) change their press-in behaviour when the prop is present
      ...(originalOnPressIn ? {
        onPressIn: event => {
          originalOnPressIn(event);
        }
      } : {}),
      ref: internalRef
    };
    return /*#__PURE__*/_react.default.createElement(OriginalComponent, enhancedProps);
  });
  Patched.displayName = `Patched${componentName}`;
  return Patched;
};
let isInstalled = false;

/**
 * Installs the click event tracker by patching React Native touchable components.
 * Call once early in the application (e.g. in your root component or index).
 * Safe to call multiple times; skips components already patched.
 */
function install() {
  // Early-exit: prevents the full require + loop from running on every EmbedProvider render
  if (isInstalled) return;
  const reactNativeModule = require('react-native');
  const touchableComponents = [{
    name: 'TouchableOpacity',
    component: _reactNative.TouchableOpacity
  }, {
    name: 'TouchableHighlight',
    component: _reactNative.TouchableHighlight
  }, {
    name: 'TouchableWithoutFeedback',
    component: _reactNative.TouchableWithoutFeedback
  }, {
    name: 'Pressable',
    component: _reactNative.Pressable
  }];
  if (_reactNative.Platform.OS === 'android') {
    touchableComponents.push({
      name: 'TouchableNativeFeedback',
      component: _reactNative.TouchableNativeFeedback
    });
  }
  touchableComponents.forEach(({
    name,
    component
  }) => {
    if (component.__CLICK_TRACKING_PATCHED__) {
      return;
    }
    const EnhancedComponent = createTouchablePatcher(name, component);
    EnhancedComponent.__CLICK_TRACKING_PATCHED__ = true;
    try {
      Object.defineProperty(reactNativeModule, name, {
        value: EnhancedComponent,
        writable: true,
        enumerable: true,
        configurable: true
      });
    } catch (error) {
      console.warn(`[ClickEventTracker] Failed to patch ${name}:`, error);
    }
    component.__CLICK_TRACKING_PATCHED__ = true;
  });
  isInstalled = true;
}

/**
 * Returns whether the click event tracker is currently installed.
 */
function isClickTrackerInstalled() {
  return isInstalled;
}

/**
 * Returns the element registry (for tests or downstream use).
 */
function getElementRegistry() {
  return ElementRegistry;
}
//# sourceMappingURL=clickEventTracker.js.map