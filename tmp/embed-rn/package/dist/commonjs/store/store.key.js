"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.setAgentData = exports.getAgentData = exports.deleteFromDetail = exports.clearStorageCache = void 0;
var _asyncStorage = _interopRequireDefault(require("@react-native-async-storage/async-storage"));
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
const STORAGE_KEY = '@user_data';

// In-memory cache: eliminates repeated AsyncStorage reads for data that rarely changes.
// Cache is invalidated on every write so reads always reflect the latest stored value.
const cache = new Map();
const setAgentData = async (data, key = STORAGE_KEY) => {
  try {
    const jsonString = JSON.stringify(data);
    await _asyncStorage.default.setItem(key, jsonString);
    // Update cache on write so subsequent reads are instant
    cache.set(key, data);
  } catch (error) {
    console.error('Storage save error:', error);
    throw error;
  }
};
exports.setAgentData = setAgentData;
const getAgentData = async (key = STORAGE_KEY) => {
  // Return from cache if available — avoids AsyncStorage I/O on hot path
  if (cache.has(key)) {
    return cache.get(key);
  }
  try {
    const jsonString = await _asyncStorage.default.getItem(key);
    if (!jsonString) {
      return null;
    }
    const data = JSON.parse(jsonString);
    cache.set(key, data);
    return data;
  } catch (error) {
    console.error('Storage fetch error:', error);
    throw error;
  }
};
exports.getAgentData = getAgentData;
const deleteFromDetail = async key => {
  try {
    await _asyncStorage.default.removeItem(key);
    cache.delete(key);
  } catch (error) {
    console.error('Storage reset error:', error);
    throw error;
  }
};

/** Clears the in-memory cache (e.g. on logout or user change). Does not touch AsyncStorage. */
exports.deleteFromDetail = deleteFromDetail;
const clearStorageCache = () => {
  cache.clear();
};
exports.clearStorageCache = clearStorageCache;
//# sourceMappingURL=store.key.js.map