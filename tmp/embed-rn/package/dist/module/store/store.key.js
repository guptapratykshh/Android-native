"use strict";

import AsyncStorage from '@react-native-async-storage/async-storage';
const STORAGE_KEY = '@user_data';

// In-memory cache: eliminates repeated AsyncStorage reads for data that rarely changes.
// Cache is invalidated on every write so reads always reflect the latest stored value.
const cache = new Map();
export const setAgentData = async (data, key = STORAGE_KEY) => {
  try {
    const jsonString = JSON.stringify(data);
    await AsyncStorage.setItem(key, jsonString);
    // Update cache on write so subsequent reads are instant
    cache.set(key, data);
  } catch (error) {
    console.error('Storage save error:', error);
    throw error;
  }
};
export const getAgentData = async (key = STORAGE_KEY) => {
  // Return from cache if available — avoids AsyncStorage I/O on hot path
  if (cache.has(key)) {
    return cache.get(key);
  }
  try {
    const jsonString = await AsyncStorage.getItem(key);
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
export const deleteFromDetail = async key => {
  try {
    await AsyncStorage.removeItem(key);
    cache.delete(key);
  } catch (error) {
    console.error('Storage reset error:', error);
    throw error;
  }
};

/** Clears the in-memory cache (e.g. on logout or user change). Does not touch AsyncStorage. */
export const clearStorageCache = () => {
  cache.clear();
};
//# sourceMappingURL=store.key.js.map