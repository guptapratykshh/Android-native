"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.useInactivityBehavior = exports.useConfigData = exports.useCallManagement = exports.useCallDuration = void 0;
var _react = require("react");
var _livekitClient = require("livekit-client");
var _storeKey = require("../store/store.key.js");
var _permision = require("../utils/permision.js");
var _EmbedButtonHelpers = require("./EmbedButton.helpers.js");
/**
 * @file EmbedButton.hooks.ts
 * @description Custom hooks for the EmbedButton component
 */

// ==================== CONFIG DATA HOOK ====================
/**
 * Hook to fetch and manage agent configuration data
 */
const useConfigData = () => {
  const [configData, setConfigData] = (0, _react.useState)(null);
  (0, _react.useEffect)(() => {
    const fetchConfig = async () => {
      try {
        const data = await (0, _storeKey.getAgentData)('@config_data');
        setConfigData(data?.widget_config || null);
      } catch (error) {
        console.error('Failed to fetch config data:', error);
      }
    };
    fetchConfig();
  }, []);
  return configData;
};

// ==================== CALL DURATION HOOK ====================
/**
 * Hook to track call duration when connected
 */
exports.useConfigData = useConfigData;
const useCallDuration = connectionState => {
  const [callDuration, setCallDuration] = (0, _react.useState)(0);
  const timerRef = (0, _react.useRef)(null);
  (0, _react.useEffect)(() => {
    if (connectionState === _livekitClient.ConnectionState.Connected && !timerRef.current) {
      // Start timer
      timerRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    } else if (connectionState !== _livekitClient.ConnectionState.Connected && timerRef.current) {
      // Stop timer
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [connectionState]);
  const resetDuration = (0, _react.useCallback)(() => {
    setCallDuration(0);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);
  return {
    callDuration,
    resetDuration
  };
};

// ==================== INACTIVITY BEHAVIOR HOOK ====================
/**
 * Hook to handle inactivity behavior (show_popup or auto_trigger)
 */
exports.useCallDuration = useCallDuration;
const useInactivityBehavior = ({
  configData,
  isOpen,
  isLoading,
  hasActiveToken,
  onStartCall
}) => {
  const [isAutoOpen, setIsAutoOpen] = (0, _react.useState)(false);
  (0, _react.useEffect)(() => {
    const behavior = configData?.collapsedView?.inactivityBehavior;

    // Only act when explicitly configured
    if (behavior !== 'show_popup' && behavior !== 'auto_trigger') {
      return;
    }

    // Parse delay with fallback
    const delayMs = (0, _EmbedButtonHelpers.parseDelayMs)((configData?.collapsedView?.nudgeDelay ?? 0) * 1000);
    const timer = setTimeout(async () => {
      if (isOpen) return;
      if (behavior === 'show_popup') {
        // Show popup notification
        const popupMessage = configData?.collapsedView?.tooltipMessage;
        if (popupMessage) {
          setIsAutoOpen(true);
        } else {
          console.warn('Popup behavior configured but no description provided');
        }
      } else if (behavior === 'auto_trigger') {
        // Auto-start the call
        setIsAutoOpen(false);
        if (!hasActiveToken && !isLoading) {
          try {
            await onStartCall();
          } catch (error) {
            console.error('Auto-trigger call failed:', error);
          }
        }
      }
    }, delayMs);
    return () => clearTimeout(timer);
  }, [configData?.collapsedView?.inactivityBehavior, configData?.collapsedView?.nudgeDelay, configData?.collapsedView?.tooltipMessage, isOpen, isLoading, hasActiveToken, onStartCall]);
  return {
    isAutoOpen,
    setIsAutoOpen
  };
};

// ==================== CALL MANAGEMENT HOOK ====================
/**
 * Hook to manage call lifecycle (start, end, mute)
 */
exports.useInactivityBehavior = useInactivityBehavior;
const useCallManagement = ({
  isOpen,
  initializeVoiceAgent,
  endCall,
  muteMic,
  unmuteMic,
  isMicMuted,
  resetDuration,
  setIsOpen
}) => {
  const handleStartCall = (0, _react.useCallback)(async () => {
    if (!isOpen) {
      setIsOpen(true);
    }
    await (0, _permision.checkPermissions)();
    resetDuration();
    await initializeVoiceAgent();
  }, [initializeVoiceAgent, resetDuration, isOpen, setIsOpen]);
  const handleEndCall = (0, _react.useCallback)(async () => {
    await endCall();
    // setIsOpen(false); // End call first to trigger disconnect event with current duration
    resetDuration(); // Then reset duration for next call
  }, [endCall, resetDuration]);
  const handleMicToggle = (0, _react.useCallback)(() => {
    if (isMicMuted) {
      unmuteMic();
    } else {
      muteMic();
    }
  }, [isMicMuted, muteMic, unmuteMic]);
  return {
    handleStartCall,
    handleEndCall,
    handleMicToggle
  };
};
exports.useCallManagement = useCallManagement;
//# sourceMappingURL=EmbedButton.hooks.js.map