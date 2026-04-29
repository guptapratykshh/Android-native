"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.useVoiceAgent = void 0;
var _livekitClient = require("livekit-client");
var _react = require("react");
var _api = require("../api/api.js");
var _embedEvent = require("../events/embed.event.js");
var _storeKey = require("../store/store.key.js");
// Store original console.warn before patching
const originalWarn = console.warn;

// Patch console.warn to filter duplicate listener warnings from WebRTC/LiveKit
// This catches warnings that are emitted directly by react-native-webrtc and event-target-shim
console.warn = (...args) => {
  // Check if this is the duplicate listener warning from WebRTC or event-target-shim
  const message = String(args[0] || '');
  if (message.includes('event listener wasn') && message.includes('added already')) {
    // Silently ignore this warning in both dev and prod
    return;
  }

  // Pass all other warnings through to original handler
  originalWarn.apply(console, args);
};

// Create a singleton instance of Room that persists across hook instances
// This ensures we don't create multiple Room instances that could conflict
let roomInstance = null;
let isConnecting = false;
let isDisconnecting = false;
let hasListeners = false;
let connectionAttempts = 0;
let stableConnectionTimerId = null;
let reconnectTimerId = null;
const MAX_CONNECTION_ATTEMPTS = 3;

// Store listener references for cleanup
let connectionChangeHandler = null;
let trackSubscribedHandler = null;
let participantDisconnectedHandler = null;
let mediaDevicesErrorHandler = null;
let connectionQualityChangedHandler = null;
let reconnectingHandler = null;
let dataReceivedHandler = null;
// Create getters for the room instance
const getRoomInstance = () => {
  if (!roomInstance) {
    // Configure the room with the right options at creation time
    roomInstance = new _livekitClient.Room({
      adaptiveStream: true,
      dynacast: true,
      // Using the most stable configuration for React Native
      publishDefaults: {
        simulcast: false // Disable simulcast to reduce SDP complexity
      }
      // Note: LiveKit uses internal ping/pong mechanism for connection health
      // Ping timeout warnings are normal for temporary network issues and
      // LiveKit will automatically handle reconnection when network recovers
      // These warnings are now suppressed (see setWarningHandler above)
    });
  }
  return roomInstance;
};

// Reset connection attempt counter
const resetConnectionAttempts = () => {
  connectionAttempts = 0;

  // Clear any pending stable connection timer
  if (stableConnectionTimerId) {
    clearTimeout(stableConnectionTimerId);
    stableConnectionTimerId = null;
  }

  // Clear any pending reconnect timer
  if (reconnectTimerId) {
    clearTimeout(reconnectTimerId);
    reconnectTimerId = null;
  }
};

// Remove all event listeners from the room
const removeRoomListeners = () => {
  if (roomInstance && hasListeners) {
    try {
      if (connectionChangeHandler) {
        roomInstance.off('connectionStateChanged', connectionChangeHandler);
        connectionChangeHandler = null;
      }
      if (trackSubscribedHandler) {
        roomInstance.off('trackSubscribed', trackSubscribedHandler);
        trackSubscribedHandler = null;
      }
      if (participantDisconnectedHandler) {
        roomInstance.off('participantDisconnected', participantDisconnectedHandler);
        participantDisconnectedHandler = null;
      }
      if (mediaDevicesErrorHandler) {
        roomInstance.off('mediaDevicesError', mediaDevicesErrorHandler);
        mediaDevicesErrorHandler = null;
      }
      if (connectionQualityChangedHandler) {
        roomInstance.off('connectionQualityChanged', connectionQualityChangedHandler);
        connectionQualityChangedHandler = null;
      }
      if (reconnectingHandler) {
        roomInstance.off('reconnecting', reconnectingHandler);
        reconnectingHandler = null;
      }
      if (dataReceivedHandler) {
        roomInstance.off('dataReceived', dataReceivedHandler);
        dataReceivedHandler = null;
      }
      hasListeners = false;
    } catch (e) {
      // Silently handle cleanup errors
    }
  }
};

// Cleanup function to reset the room state
const resetRoomState = () => {
  if (roomInstance) {
    try {
      // Remove event listeners first
      removeRoomListeners();

      // Only disconnect if currently connected
      if (roomInstance.state !== _livekitClient.ConnectionState.Disconnected && !isDisconnecting) {
        isDisconnecting = true;
        roomInstance.disconnect().finally(() => {
          isDisconnecting = false;
        });
      }
      resetConnectionAttempts();
      // Null out so the next session gets a fresh Room instance
      roomInstance = null;
    } catch (e) {
      // todo: handle error resetting room state
    }
  }
};
const useVoiceAgent = () => {
  const [isLoading, setIsLoading] = (0, _react.useState)(false);
  const [error, setError] = (0, _react.useState)(null);
  const [tokenDetails, setTokenDetails] = (0, _react.useState)(null);
  const [isMicMuted, setIsMicMuted] = (0, _react.useState)(false);
  const [dataTranscription, setDataTranscription] = (0, _react.useState)({});
  const [connectionState, setConnectionState] = (0, _react.useState)(() => {
    // Initialize with the current room state if it exists
    const room = getRoomInstance();
    return room ? room.state : _livekitClient.ConnectionState.Disconnected;
  });
  const roomRef = (0, _react.useRef)(getRoomInstance());
  // Guard against React 18 Strict Mode double initialization
  const initializedRef = (0, _react.useRef)(false);
  const connectRoomWithToken = (0, _react.useRef)();

  // Initialize connection helper (stable ref to avoid re-definition)
  connectRoomWithToken.current = async details => {
    const room = getRoomInstance();

    // Prevent multiple connection attempts
    if (isConnecting) return;

    // Limit connection attempts to prevent infinite loops
    if (connectionAttempts >= MAX_CONNECTION_ATTEMPTS) {
      setError(`Failed to connect after ${MAX_CONNECTION_ATTEMPTS} attempts`);
      // Clear token so the reconnect effect stops scheduling new attempts
      setTokenDetails(null);
      return;
    }
    connectionAttempts++;
    try {
      isConnecting = true;

      // Clear any pending reconnect timer since we're attempting now
      if (reconnectTimerId) {
        clearTimeout(reconnectTimerId);
        reconnectTimerId = null;
      }

      // Only attempt to connect if we're disconnected
      if (room.state === _livekitClient.ConnectionState.Disconnected) {
        // Update state before connection attempt
        setConnectionState(_livekitClient.ConnectionState.Connecting);
        await room.connect(details.server_url, details.token, {
          autoSubscribe: true // Ensure we subscribe to tracks automatically
        });

        // Explicitly set to connected if connection was successful
        setConnectionState(room.state);
      } else if (room.state === _livekitClient.ConnectionState.Connected) {
        // Ensure our state matches
        setConnectionState(_livekitClient.ConnectionState.Connected);
      } else {
        // Sync our state with the room's current state
        setConnectionState(room.state);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to connect to room';
      setError(message);

      // Sync state to disconnected if we failed to connect
      setConnectionState(room.state);

      // Don't keep retrying if we hit an SDP error
      if (message.includes('SDP') || message.includes('sdp')) {
        // Stop further retries by exhausting attempts
        connectionAttempts = MAX_CONNECTION_ATTEMPTS;
      }
    } finally {
      isConnecting = false;
    }
  };

  // Setup event listeners for the room
  const setupRoomListeners = () => {
    if (!roomInstance) return;

    // Always clear previous listeners before re-registering to avoid duplicates
    removeRoomListeners();

    // Define all handlers as stable references
    connectionChangeHandler = state => {
      // Use a function to ensure we're setting with the latest state
      setConnectionState(() => state);

      // Handle connection state changes
      if (state === _livekitClient.ConnectionState.Connected) {
        // Reset connection attempts when connected successfully
        resetConnectionAttempts();

        // Set up a timer to mark the connection as stable after a few seconds
        // This prevents immediate disconnections from being treated as stable
        if (stableConnectionTimerId) {
          clearTimeout(stableConnectionTimerId);
        }
      } else if (state === _livekitClient.ConnectionState.Disconnected) {
        // Mark connection as unstable

        // Clear any pending stable connection timer
        if (stableConnectionTimerId) {
          clearTimeout(stableConnectionTimerId);
          stableConnectionTimerId = null;
        }

        // If disconnected unexpectedly and we have token details, don't automatically reconnect
        // This prevents connection loops
        if (tokenDetails && !isDisconnecting) {
          // todo: handle room disconnected
        }
      }
    };
    trackSubscribedHandler = track => {
      if (track.kind === 'audio') {
        track.setVolume(1.0);
      }
    };
    participantDisconnectedHandler = () => {
      // todo: handle participant disconnected
    };
    mediaDevicesErrorHandler = e => {
      // Use setError instead of throw — throwing inside an event handler is unhandled
      setError(`Media devices error: ${e.message}`);
    };
    connectionQualityChangedHandler = _quality => {
      // Monitor connection quality to detect network issues
      // This helps understand when ping timeouts might occur
      if (__DEV__) {
        // console.log('[LiveKit] Connection quality changed:', quality);
      }
      // If quality is poor, ping timeouts are more likely
      // The connection will self-heal when network improves
    };
    reconnectingHandler = () => {
      // Called when LiveKit detects connection issues and attempts to reconnect
      if (__DEV__) {
        // console.log('[LiveKit] Attempting to reconnect...');
      }
      // This is expected behavior when ping timeouts occur
      // LiveKit will automatically handle reconnection
    };

    // Add listeners with stored references - only if not already added
    if (!hasListeners) {
      roomInstance.on('participantDisconnected', participantDisconnectedHandler);
      roomInstance.on('connectionStateChanged', connectionChangeHandler);
      roomInstance.on('trackSubscribed', trackSubscribedHandler);
      roomInstance.on('mediaDevicesError', mediaDevicesErrorHandler);
      roomInstance.on('connectionQualityChanged', connectionQualityChangedHandler);
      dataReceivedHandler = (payload, _participant) => {
        const textDecoder = new TextDecoder('utf-8');
        const decoded = textDecoder.decode(payload);
        try {
          const parsed = JSON.parse(decoded);
          setDataTranscription(parsed);
        } catch {
          setDataTranscription({
            [`data_${Date.now()}`]: decoded
          });
        }
      };
      roomInstance.on('dataReceived', dataReceivedHandler);
      roomInstance.on('reconnecting', reconnectingHandler);
      hasListeners = true;
    }
  };

  // Initialize room and listeners
  (0, _react.useEffect)(() => {
    // Guard against React 18 Strict Mode double initialization
    if (initializedRef.current) {
      // Already initialized, just sync state
      const room = getRoomInstance();
      setConnectionState(room.state);
      return;
    }
    initializedRef.current = true;
    const room = getRoomInstance();
    setupRoomListeners();

    // Sync local state with room state
    setConnectionState(room.state);
    return () => {
      // Do NOT disconnect or destroy the room on component unmount
      // This ensures the singleton persists across component lifecycle
      // But we do want to update local state if the component is unmounted
      if (!tokenDetails) {
        setTokenDetails(null);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Connect to LiveKit when token is set
  (0, _react.useEffect)(() => {
    const room = getRoomInstance();
    if (!tokenDetails || isConnecting) return;

    // Always sync our state with the room's current state
    setConnectionState(room.state);
    connectRoomWithToken.current?.(tokenDetails);

    // No cleanup here - we don't want to disconnect when token changes or component unmounts
  }, [tokenDetails]);

  // Attempt reconnect if disconnected while a token is present
  (0, _react.useEffect)(() => {
    if (connectionState === _livekitClient.ConnectionState.Disconnected && tokenDetails && !isDisconnecting && !isConnecting) {
      // Schedule a reconnect with small backoff to avoid tight loops
      if (reconnectTimerId) {
        clearTimeout(reconnectTimerId);
      }
      reconnectTimerId = setTimeout(() => {
        connectRoomWithToken.current?.(tokenDetails);
      }, 1000);
    }

    // Clear timer when state changes away from Disconnected
    return () => {
      if (reconnectTimerId && connectionState !== _livekitClient.ConnectionState.Disconnected) {
        clearTimeout(reconnectTimerId);
        reconnectTimerId = null;
      }
    };
  }, [connectionState, tokenDetails]);

  // Generate token and connect
  const generateVoiceToken = async () => {
    // Use module-level isConnecting (not stale React state) to guard double-taps
    if (isConnecting) return;

    // Reset connection attempts when starting fresh
    resetConnectionAttempts();

    // Show loading immediately — before any async I/O so the user sees feedback
    setIsLoading(true);
    setError(null);
    const userData = await (0, _storeKey.getAgentData)(_embedEvent.EventKeys.USER_DATA);
    try {
      const apiService = _api.APIService.getInstance();
      const response = await apiService.getTokenDetails({
        app_user_id: userData?.app_user_id,
        call_type: 'EMBEDDED'
      });
      if (!response.data) throw new Error('No voice token found');

      // Only set token details if we're not already connected
      const room = getRoomInstance();
      if (room.state !== _livekitClient.ConnectionState.Connected) {
        setTokenDetails(response.data);
      } else {
        // todo: handle room already connected
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate voice token';
      setError(message);
      throw new Error(message);
    } finally {
      setIsLoading(false);
    }
  };

  // End call
  const endCall = async () => {
    if (isDisconnecting) {
      // todo: handle already disconnecting
      return;
    }
    try {
      isDisconnecting = true;
      setTokenDetails(null);
      setDataTranscription({});
      setIsMicMuted(false);
      resetConnectionAttempts();
      const room = getRoomInstance();
      if (room.state !== _livekitClient.ConnectionState.Disconnected) {
        await room.disconnect();
        setConnectionState(_livekitClient.ConnectionState.Disconnected);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to end call');
      // Make sure state is correctly reflected even if there's an error
      const room = getRoomInstance();
      setConnectionState(room.state);
    } finally {
      isDisconnecting = false;
    }
  };
  const unmuteMic = async () => {
    if (!isMicMuted) return;
    // Optimistic update: icon changes immediately on tap before AVAudioSession responds
    setIsMicMuted(false);
    const room = getRoomInstance();
    try {
      await room.localParticipant.setMicrophoneEnabled(true);
    } catch (err) {
      // Revert on hardware failure
      setIsMicMuted(true);
      setError(err instanceof Error ? err.message : 'Failed to unmute');
    }
  };
  const muteMic = async () => {
    if (isMicMuted) return;
    // Optimistic update: icon changes immediately on tap before AVAudioSession responds
    setIsMicMuted(true);
    const room = getRoomInstance();
    try {
      await room.localParticipant.setMicrophoneEnabled(false);
    } catch (err) {
      // Revert on hardware failure
      setIsMicMuted(false);
      setError(err instanceof Error ? err.message : 'Failed to mute');
    }
  };

  // Clean up everything (use only when the app is shutting down)
  const cleanup = async () => {
    setDataTranscription({});
    await endCall();
    resetRoomState();
  };
  const getPopupDescription = async () => {
    const userData = await (0, _storeKey.getAgentData)(_embedEvent.EventKeys.USER_DATA);
    const apiService = _api.APIService.getInstance();
    const response = await apiService.getPopupDescription({
      app_user_id: userData?.app_user_id
    });
    if (!response.data) throw new Error('No popup description found');
    return response.data;
  };
  const clearDataReceived = () => {
    setDataTranscription({});
  };
  return {
    error,
    roomRef,
    isLoading,
    isMicMuted,
    tokenDetails,
    connectionState,
    dataTranscription,
    room: getRoomInstance(),
    cleanup,
    endCall,
    muteMic,
    unmuteMic,
    getPopupDescription,
    clearDataReceived,
    initializeVoiceAgent: generateVoiceToken
  };
};
exports.useVoiceAgent = useVoiceAgent;
//# sourceMappingURL=voiceagent.js.map