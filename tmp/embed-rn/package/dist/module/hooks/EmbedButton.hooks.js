"use strict";

/**
 * @file EmbedButton.hooks.ts
 * @description Custom hooks for the EmbedButton component
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ConnectionState } from 'livekit-client';
import { getAgentData } from "../store/store.key.js";
import { checkPermissions } from "../utils/permision.js";
import { parseDelayMs } from "./EmbedButton.helpers.js";

// ==================== CONFIG DATA HOOK ====================
/**
 * Hook to fetch and manage agent configuration data
 */
export const useConfigData = () => {
  const [configData, setConfigData] = useState(null);
  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const data = await getAgentData('@config_data');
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
export const useCallDuration = connectionState => {
  const [callDuration, setCallDuration] = useState(0);
  const timerRef = useRef(null);
  useEffect(() => {
    if (connectionState === ConnectionState.Connected && !timerRef.current) {
      // Start timer
      timerRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    } else if (connectionState !== ConnectionState.Connected && timerRef.current) {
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
  const resetDuration = useCallback(() => {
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

export const useInactivityBehavior = ({
  configData,
  isOpen,
  isLoading,
  hasActiveToken,
  onStartCall
}) => {
  const [isAutoOpen, setIsAutoOpen] = useState(false);
  useEffect(() => {
    const behavior = configData?.collapsedView?.inactivityBehavior;

    // Only act when explicitly configured
    if (behavior !== 'show_popup' && behavior !== 'auto_trigger') {
      return;
    }

    // Parse delay with fallback
    const delayMs = parseDelayMs((configData?.collapsedView?.nudgeDelay ?? 0) * 1000);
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

export const useCallManagement = ({
  isOpen,
  initializeVoiceAgent,
  endCall,
  muteMic,
  unmuteMic,
  isMicMuted,
  resetDuration,
  setIsOpen
}) => {
  const handleStartCall = useCallback(async () => {
    if (!isOpen) {
      setIsOpen(true);
    }
    await checkPermissions();
    resetDuration();
    await initializeVoiceAgent();
  }, [initializeVoiceAgent, resetDuration, isOpen, setIsOpen]);
  const handleEndCall = useCallback(async () => {
    await endCall();
    // setIsOpen(false); // End call first to trigger disconnect event with current duration
    resetDuration(); // Then reset duration for next call
  }, [endCall, resetDuration]);
  const handleMicToggle = useCallback(() => {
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
//# sourceMappingURL=EmbedButton.hooks.js.map