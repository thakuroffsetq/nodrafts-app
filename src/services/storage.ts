import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  token: 'nd.token',
  biometric: 'nd.biometric',
  language: 'nd.language',
  hotel: 'nd.hotel',
  lastName: 'nd.lastName',
} as const;

type Key = keyof typeof KEYS;

/**
 * Small key/value store. NOTE: for production, store the session token with
 * expo-secure-store (Keychain / Keystore) instead of AsyncStorage.
 */
export const storage = {
  async get(key: Key) {
    try {
      return await AsyncStorage.getItem(KEYS[key]);
    } catch {
      return null;
    }
  },
  async set(key: Key, value: string | null) {
    try {
      if (value === null) await AsyncStorage.removeItem(KEYS[key]);
      else await AsyncStorage.setItem(KEYS[key], value);
    } catch {
      // ignore — storage is best-effort
    }
  },
};
