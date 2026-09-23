// Tiện ích quản lý lưu trữ bất đồng bộ và bộ nhớ bảo mật Keychain/Keystore cho thiết bị di động
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as SecureStore from 'expo-secure-store'

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'lingosphere_user_access_token',
  REFRESH_TOKEN: 'lingosphere_user_refresh_token',
  USER: 'lingosphere_user_info',
  THEME: 'lingosphere_mobile_theme',
  PLACEMENT_SCORE: 'lingo_user_placement_score',
  PROFILE_STATS: 'lingo_cached_profile_stats',
  LANGUAGE: 'i18nextLng',
  I18N_LNG: 'i18nextLng',
  USER_NOTES: 'lingosphere_user_notes',
  USER_PREFERENCES: 'lingosphere_user_preferences',
  WISHLIST: 'lingosphere-user-wishlist',
  PENDING_ORDER: 'lingo_payment_pending_order',
} as const

let inMemoryAccessToken: string | null = null
let inMemoryRefreshToken: string | null = null

function parseValue<T>(raw: string | null): T | null {
  if (raw === null || raw === undefined) {
    return null
  }
  try {
    return JSON.parse(raw) as T
  } catch {
    return raw as unknown as T
  }
}

function serializeValue<T>(value: T): string {
  if (typeof value === 'string') {
    return value
  }
  return JSON.stringify(value)
}

export const storage = {
  async get<T>(key: string): Promise<T | null> {
    try {
      const raw = await AsyncStorage.getItem(key)
      return parseValue<T>(raw)
    } catch {
      return null
    }
  },

  async set<T>(key: string, value: T): Promise<void> {
    try {
      await AsyncStorage.setItem(key, serializeValue(value))
    } catch {}
  },

  async remove(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key)
    } catch {}
  },

  secure: {
    async get(key: string): Promise<string | null> {
      if (key === STORAGE_KEYS.ACCESS_TOKEN && inMemoryAccessToken) {
        return inMemoryAccessToken
      }
      if (key === STORAGE_KEYS.REFRESH_TOKEN && inMemoryRefreshToken) {
        return inMemoryRefreshToken
      }
      try {
        const val = await SecureStore.getItemAsync(key)
        if (key === STORAGE_KEYS.ACCESS_TOKEN) inMemoryAccessToken = val
        if (key === STORAGE_KEYS.REFRESH_TOKEN) inMemoryRefreshToken = val
        return val
      } catch {
        return null
      }
    },

    async set(key: string, value: string): Promise<void> {
      if (key === STORAGE_KEYS.ACCESS_TOKEN) inMemoryAccessToken = value
      if (key === STORAGE_KEYS.REFRESH_TOKEN) inMemoryRefreshToken = value
      try {
        await SecureStore.setItemAsync(key, value)
      } catch {}
    },

    async remove(key: string): Promise<void> {
      if (key === STORAGE_KEYS.ACCESS_TOKEN) inMemoryAccessToken = null
      if (key === STORAGE_KEYS.REFRESH_TOKEN) inMemoryRefreshToken = null
      try {
        await SecureStore.deleteItemAsync(key)
      } catch {}
    },

    getCachedAccessToken(): string | null {
      return inMemoryAccessToken
    },

    getCachedRefreshToken(): string | null {
      return inMemoryRefreshToken
    },
  },
}
