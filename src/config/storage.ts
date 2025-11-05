import { MMKV } from 'react-native-mmkv';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// MMKV is a fast key-value storage library (faster than AsyncStorage)
// However, MMKV doesn't work in Expo Go, so we fall back to AsyncStorage
// Used for storing auth tokens, user profile, and small app settings

let useMMKV = false;
let mmkvStorage: MMKV | null = null;

// Try to initialize MMKV, fall back to AsyncStorage if it fails
try {
  mmkvStorage = new MMKV({
    id: 'parvatguard-storage',
  });
  useMMKV = true;
} catch (error) {
  console.warn('MMKV not available, falling back to AsyncStorage:', error);
  useMMKV = false;
}

// Create a storage adapter that uses MMKV when available, otherwise AsyncStorage
const storageAdapter = {
  getString: async (key: string): Promise<string | undefined> => {
    if (useMMKV && mmkvStorage) {
      try {
        return mmkvStorage.getString(key);
      } catch (error) {
        console.warn('MMKV getString failed, falling back to AsyncStorage:', error);
        useMMKV = false;
      }
    }
    return await AsyncStorage.getItem(key) || undefined;
  },
  
  setString: async (key: string, value: string): Promise<void> => {
    if (useMMKV && mmkvStorage) {
      try {
        mmkvStorage.set(key, value);
        return;
      } catch (error) {
        console.warn('MMKV setString failed, falling back to AsyncStorage:', error);
        useMMKV = false;
      }
    }
    await AsyncStorage.setItem(key, value);
  },
  
  delete: async (key: string): Promise<void> => {
    if (useMMKV && mmkvStorage) {
      try {
        mmkvStorage.delete(key);
        return;
      } catch (error) {
        console.warn('MMKV delete failed, falling back to AsyncStorage:', error);
        useMMKV = false;
      }
    }
    await AsyncStorage.removeItem(key);
  },
  
  clearAll: async (): Promise<void> => {
    if (useMMKV && mmkvStorage) {
      try {
        mmkvStorage.clearAll();
        return;
      } catch (error) {
        console.warn('MMKV clearAll failed, falling back to AsyncStorage:', error);
        useMMKV = false;
      }
    }
    await AsyncStorage.clear();
  },
};

export const storage = storageAdapter as any;

// Storage keys
export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'access_token',
  REFRESH_TOKEN: 'refresh_token',
  USER_PROFILE: 'user_profile',
  SETTINGS: 'settings',
  OFFLINE_MODE: 'offline_mode',
} as const;

// Helper functions (now async to support AsyncStorage fallback)
export const storageHelpers = {
  getAccessToken: async (): Promise<string | undefined> => {
    return await storage.getString(STORAGE_KEYS.ACCESS_TOKEN);
  },
  setAccessToken: async (token: string): Promise<void> => {
    await storage.setString(STORAGE_KEYS.ACCESS_TOKEN, token);
  },
  getRefreshToken: async (): Promise<string | undefined> => {
    return await storage.getString(STORAGE_KEYS.REFRESH_TOKEN);
  },
  setRefreshToken: async (token: string): Promise<void> => {
    await storage.setString(STORAGE_KEYS.REFRESH_TOKEN, token);
  },
  clearTokens: async (): Promise<void> => {
    await storage.delete(STORAGE_KEYS.ACCESS_TOKEN);
    await storage.delete(STORAGE_KEYS.REFRESH_TOKEN);
  },
  getUserProfile: async (): Promise<any> => {
    const profile = await storage.getString(STORAGE_KEYS.USER_PROFILE);
    return profile ? JSON.parse(profile) : null;
  },
  setUserProfile: async (profile: any): Promise<void> => {
    await storage.setString(STORAGE_KEYS.USER_PROFILE, JSON.stringify(profile));
  },
  clearAll: async (): Promise<void> => {
    await storage.clearAll();
  },
};

