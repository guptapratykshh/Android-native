"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
Object.defineProperty(exports, "AgentEvent", {
  enumerable: true,
  get: function () {
    return _embedTypes.AgentEvent;
  }
});
Object.defineProperty(exports, "EventKeys", {
  enumerable: true,
  get: function () {
    return _embedTypes.EventKeys;
  }
});
exports.default = void 0;
var _api = require("../api/api.js");
var _storeKey = require("../store/store.key.js");
var _constant = require("../utils/constant.js");
var _agentEventEmitter = require("./agent-event-emitter.js");
var _embedTypes = require("./embed.types.js");
var _embedValidators = require("./embed.validators.js");
/**
 * Embed Event Manager
 * Main class for managing embed events and agent communication
 */

class Embed {
  events = {};

  // Agent event emitter for listening to agent state changes

  constructor() {
    this.event = new _agentEventEmitter.AgentEventEmitter();
  }

  /**
   * Automatically adds a default listener if none exists
   * @private
   */
  ensureDefaultListener(eventKey) {
    if (!this.events[eventKey]) {
      this.events[eventKey] = [_data => {
        // console.i('default event this', _data);
        // todo: handle default event
      }];
    }
  }

  /**
   * Enriches event data with user identity
   * @private
   */
  async enrichEventData(eventKey, data) {
    if (eventKey !== _embedTypes.EventKeys.USER_DATA) {
      const userIdentity = await (0, _storeKey.getAgentData)(_embedTypes.EventKeys.USER_DATA);
      if (userIdentity) {
        data.app_user_id = userIdentity.app_user_id;
      } else {
        throw new Error('User identity not found');
      }
    }
  }

  /**
   * Sends event data to the backend API
   * @private
   */
  async sendEventToAPI(eventKey, data, key) {
    try {
      const apiService = _api.APIService.getInstance();

      // Get current screen name and app version from stored data
      const screenData = await (0, _storeKey.getAgentData)(_embedTypes.EventKeys.SCREEN_STATE);
      const currentScreen = screenData?.screen || data?.screen || 'default';
      // app_version is written into SCREEN_STATE by trackScreen — not USER_DATA
      const appVersion = screenData?.app_version || data?.app_version || '1.0.0';
      const paramsData = (0, _constant.buildEventPayload)({
        ...data,
        eventKey: key,
        screen: currentScreen,
        app_version: appVersion
      });

      // Validate analytics events have event_name
      (0, _embedValidators.validateAnalyticsEvent)(paramsData);
      const response = await apiService.updateUserData({
        ...paramsData
      });
      if (!response.success) {
        throw new Error(`Failed to trigger API for event: ${eventKey}`);
      }
      await (0, _storeKey.setAgentData)(data, key);
    } catch (error) {
      throw new Error(`Failed to trigger API for event: ${eventKey}`);
    }
  }

  /**
   * Triggers local event listeners
   * @private
   */
  triggerEventListeners(key, data) {
    this.events[key]?.forEach(callback => callback(data));
  }

  /**
   * Send an event to the AI agent
   * @param eventKey - The event type to send
   * @param data - Event data payload
   */
  async Event(eventKey, data) {
    // Validate event key
    (0, _embedValidators.validateEventKey)(eventKey);
    const key = eventKey;

    // Enrich event data with user identity
    await this.enrichEventData(key, data);

    // Ensure a default listener is registered
    this.ensureDefaultListener(key);
    try {
      // Send event to backend API
      await this.sendEventToAPI(eventKey, data, key);
    } catch (apiError) {
      // Analytics events (e.g. click, popup_visible) fail silently when server is down (502, etc.)
      // so the app keeps working; critical flows (e.g. init) still throw.
      if (key === _embedTypes.EventKeys.ANALYTICS_DATA) {
        return;
      }
      throw apiError;
    }

    // Trigger local event listeners
    this.triggerEventListeners(key, data);
  }

  /**
   * Add listener for data events (legacy support)
   * @deprecated Use event.on() for agent events instead
   */
  on(eventKey, callback) {
    if (!this.events[eventKey]) {
      this.events[eventKey] = [];
    }
    // Deduplicate: do not register the same callback reference twice
    if (!this.events[eventKey]?.includes(callback)) {
      this.events[eventKey]?.push(callback);
    }
  }

  /**
   * Remove a previously registered listener
   */
  off(eventKey, callback) {
    if (!this.events[eventKey]) return;
    this.events[eventKey] = this.events[eventKey]?.filter(cb => cb !== callback);
  }
}
const embed = new Embed();
var _default = exports.default = embed; // Re-export types and enums for convenience
//# sourceMappingURL=embed.event.js.map