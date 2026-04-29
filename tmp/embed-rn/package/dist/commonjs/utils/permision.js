"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.checkPermissions = void 0;
var _reactNative = require("react-native");
var _reactNativeWebrtc = require("@livekit/react-native-webrtc");
var _constant = require("./constant.js");
var _api = require("../api/api.js");
var _storeKey = require("../store/store.key.js");
var _embedEvent = require("../events/embed.event.js");
const GUM_TIMEOUT_MS = 5000;
const GUM_TIMEOUT_ERROR = 'GUM_TIMEOUT';

// Wraps getUserMedia with a 5-second timeout so the permission check never
// hangs indefinitely on devices where AVAudioSession is occupied or
// misconfigured (e.g. another app playing audio, conflicting SDK, etc.).
const getUserMediaWithTimeout = () => Promise.race([_reactNativeWebrtc.mediaDevices.getUserMedia({
  audio: true
}), new Promise((_, reject) => setTimeout(() => reject(new Error(GUM_TIMEOUT_ERROR)), GUM_TIMEOUT_MS))]);
const checkPermissions = async () => {
  try {
    if (_reactNative.Platform.OS === 'android') {
      const recordAudioPermission = _reactNative.PermissionsAndroid.PERMISSIONS.RECORD_AUDIO;
      if (!recordAudioPermission) {
        await sendPermissionDeniedEvent('RECORD_AUDIO permission not available');
        throw new Error('RECORD_AUDIO permission not available');
      }

      // Step 1: Check if permission is already granted
      const alreadyGranted = await _reactNative.PermissionsAndroid.check(recordAudioPermission);
      if (alreadyGranted) {
        await sendPermissionAllowedEvent();
        return;
      }

      // Step 2: Not yet granted — request it from the user
      const result = await _reactNative.PermissionsAndroid.request(recordAudioPermission);
      if (result === _reactNative.PermissionsAndroid.RESULTS.GRANTED) {
        await sendPermissionAllowedEvent();
      } else {
        await sendPermissionDeniedEvent('Required permissions not granted', [recordAudioPermission]);
        throw new Error('Required permissions not granted');
      }
    } else if (_reactNative.Platform.OS === 'ios') {
      // getUserMedia naturally implements the same two-step rule:
      //   - already granted  → resolves immediately (no system dialog)
      //   - not yet granted  → shows dialog; resolves if user allows, rejects if denied
      //   - permanently denied → rejects immediately
      //
      // getUserMediaWithTimeout adds a 5-second safety net for the "hang" case:
      // on real user devices, if another app (music, WhatsApp call, etc.) is holding
      // AVAudioSession, getUserMedia neither resolves nor rejects — freezing the SDK.
      //
      // On timeout or any non-denial error we proceed and let LiveKit acquire the mic
      // natively via AudioSession.startAudioSession() in EmbedVoice.tsx.
      // We only block the call on an explicit user denial (NotAllowedError).
      //
      // NOTE: tracks are intentionally NOT stopped after getUserMedia succeeds.
      // Calling track.stop() deactivates AVAudioSession immediately, which races
      // with LiveKit's subsequent startAudioSession() in production builds.
      try {
        await getUserMediaWithTimeout();
        await sendPermissionAllowedEvent();
      } catch (iosErr) {
        const message = iosErr instanceof Error ? iosErr.message : 'Microphone permission denied';
        const isExplicitDenial = message.toLowerCase().includes('notallowed') || message.toLowerCase().includes('not allowed') || message.toLowerCase().includes('permission denied');
        if (isExplicitDenial) {
          // User explicitly denied — block the call and report to analytics
          await sendPermissionDeniedEvent(message, ['NSMicrophoneUsageDescription']);
          throw new Error(message);
        }
        if (message === GUM_TIMEOUT_ERROR) {
          // getUserMedia hung — AVAudioSession was occupied (music, WhatsApp, etc.)
          // Report the hang distinctly so it shows in analytics, then proceed.
          // LiveKit will acquire the mic natively via AudioSession.startAudioSession().
          await sendPermissionIosTimeoutEvent();
        } else {
          // Other WebRTC/AVAudioSession setup error — not a user denial.
          // Proceed so LiveKit can configure the audio session and acquire the
          // mic natively when the room connects.
          await sendPermissionAllowedEvent();
        }
      }
    }
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Failed to check permissions';
    await sendPermissionErrorEvent(errorMessage);
    throw new Error(errorMessage);
  }
};

/**
 * Send permission denied event to backend
 * @param reason - The reason for permission denial
 * @param deniedPermissions - List of denied permissions
 */
exports.checkPermissions = checkPermissions;
async function sendPermissionDeniedEvent(reason, deniedPermissions) {
  try {
    // Get user identity to include app_user_id
    const userIdentity = await (0, _storeKey.getAgentData)(_embedEvent.EventKeys.USER_DATA);
    if (!userIdentity?.app_user_id) {
      return;
    }

    // Get current screen for analytics (same as sendEventToAPI)
    const screenData = await (0, _storeKey.getAgentData)(_embedEvent.EventKeys.SCREEN_STATE);
    const screen = screenData?.screen ?? 'default';

    // Build event payload
    const payload = (0, _constant.buildEventPayload)({
      eventKey: _embedEvent.EventKeys.ANALYTICS_DATA,
      app_user_id: userIdentity.app_user_id,
      screen,
      error_type: 'permission_denied',
      event_name: 'microphone_permission_denied',
      error_message: reason,
      denied_permissions: deniedPermissions,
      platform: _reactNative.Platform.OS,
      timestamp: new Date().toISOString()
    });

    // Send to backend
    const apiService = _api.APIService.getInstance();
    const response = await apiService.updateUserData(payload);
    if (!response.success) {
      console.error('[Permission] Failed to send permission denied event:', response.error);
    }
  } catch (error) {
    console.error('[Permission] Error sending permission denied event:', error);
    // Fail silently - permission events should not break the app
  }
}

/**
 * Send permission allowed event to backend.
 * Called when user grants permission or permission is already granted.
 */
async function sendPermissionAllowedEvent() {
  try {
    const userIdentity = await (0, _storeKey.getAgentData)(_embedEvent.EventKeys.USER_DATA);
    if (!userIdentity?.app_user_id) {
      return;
    }

    // Get current screen for analytics (same as sendEventToAPI)
    const screenData = await (0, _storeKey.getAgentData)(_embedEvent.EventKeys.SCREEN_STATE);
    const screen = screenData?.screen ?? 'default';
    const payload = (0, _constant.buildEventPayload)({
      eventKey: _embedEvent.EventKeys.ANALYTICS_DATA,
      app_user_id: userIdentity.app_user_id,
      screen,
      event_name: 'microphone_permission_allowed',
      platform: _reactNative.Platform.OS,
      timestamp: new Date().toISOString()
    });
    const apiService = _api.APIService.getInstance();
    const response = await apiService.updateUserData(payload);
    if (!response.success) {
      console.error('[Permission] Failed to send permission allowed event:', response.error);
    }
  } catch (error) {
    console.error('[Permission] Error sending permission allowed event:', error);
    // Fail silently - permission events should not break the app
  }
}

/**
 * Send iOS getUserMedia timeout event to backend.
 * Called when getUserMedia hangs (AVAudioSession occupied or conflicting SDK).
 * The call still proceeds — LiveKit acquires the mic natively.
 */
async function sendPermissionIosTimeoutEvent() {
  try {
    const userIdentity = await (0, _storeKey.getAgentData)(_embedEvent.EventKeys.USER_DATA);
    if (!userIdentity?.app_user_id) {
      return;
    }
    const screenData = await (0, _storeKey.getAgentData)(_embedEvent.EventKeys.SCREEN_STATE);
    const screen = screenData?.screen ?? 'default';
    const payload = (0, _constant.buildEventPayload)({
      eventKey: _embedEvent.EventKeys.ANALYTICS_DATA,
      app_user_id: userIdentity.app_user_id,
      screen,
      event_name: 'microphone_permission_ios_timeout',
      error_type: 'gum_timeout',
      error_message: 'getUserMedia hung — AVAudioSession occupied. LiveKit will acquire mic natively.',
      platform: _reactNative.Platform.OS,
      timeout_ms: GUM_TIMEOUT_MS,
      timestamp: new Date().toISOString()
    });
    const apiService = _api.APIService.getInstance();
    const response = await apiService.updateUserData(payload);
    if (!response.success) {
      console.error('[Permission] Failed to send iOS timeout event:', response.error);
    }
  } catch (error) {
    console.error('[Permission] Error sending iOS timeout event:', error);
    // Fail silently - permission events should not break the app
  }
}

/**
 * Send permission error event to backend.
 * Called when checkPermissions fails for any unhandled reason (outer catch).
 */
async function sendPermissionErrorEvent(errorMessage) {
  try {
    const userIdentity = await (0, _storeKey.getAgentData)(_embedEvent.EventKeys.USER_DATA);
    if (!userIdentity?.app_user_id) {
      return;
    }
    const screenData = await (0, _storeKey.getAgentData)(_embedEvent.EventKeys.SCREEN_STATE);
    const screen = screenData?.screen ?? 'default';
    const payload = (0, _constant.buildEventPayload)({
      eventKey: _embedEvent.EventKeys.ANALYTICS_DATA,
      app_user_id: userIdentity.app_user_id,
      screen,
      event_name: 'microphone_permission_error',
      error_type: 'permission_check_failed',
      error_message: errorMessage,
      platform: _reactNative.Platform.OS,
      timestamp: new Date().toISOString()
    });
    const apiService = _api.APIService.getInstance();
    const response = await apiService.updateUserData(payload);
    if (!response.success) {
      console.error('[Permission] Failed to send permission error event:', response.error);
    }
  } catch (error) {
    console.error('[Permission] Error sending permission error event:', error);
    // Fail silently - permission events should not break the app
  }
}
//# sourceMappingURL=permision.js.map