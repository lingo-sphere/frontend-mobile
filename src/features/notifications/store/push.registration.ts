// Kiểm tra quyền và đồng bộ một đăng ký push với đúng phiên tài khoản trên thiết bị.
import { useSyncExternalStore } from 'react'
import { Platform } from 'react-native'
import Constants from 'expo-constants'
import * as Notifications from 'expo-notifications'
import * as Device from 'expo-device'
import * as Crypto from 'expo-crypto'
import { storage } from '@/lib/storage'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { notificationService } from '@/features/notifications/services/notification.service'
import { settingsStore } from '@/features/user/store/settings.store'
import { getAppVersion } from '@/lib/app.version'

type PushState = {
  permission: 'unknown' | 'granted' | 'denied' | 'undetermined' | 'unsupported'
  status: 'idle' | 'syncing' | 'registered' | 'disabled' | 'error'
  canAskAgain: boolean
}
let state: PushState = {
  permission: 'unknown',
  status: 'idle',
  canAskAgain: true,
}
let inFlight: Promise<void> | null = null
let requestedAgain = false
let askAgain = false
const listeners = new Set<() => void>()
const publish = (patch: Partial<PushState>) => {
  state = { ...state, ...patch }
  listeners.forEach((listener) => listener())
}
const getSnapshot = () => state
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function usePushRegistration() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

export function resetPushRegistration() {
  requestedAgain = false
  askAgain = false
  publish({ permission: 'unknown', status: 'idle', canAskAgain: true })
}

export function syncPushRegistration(requestPermission = false): Promise<void> {
  requestedAgain = true
  askAgain ||= requestPermission
  if (inFlight) return inFlight
  inFlight = (async () => {
    while (requestedAgain) {
      requestedAgain = false
      const ask = askAgain
      askAgain = false
      const userId = useAuthStore.getState().user?.user_id
      const current = () =>
        useAuthStore.getState().isAuthenticated &&
        useAuthStore.getState().user?.user_id === userId
      if (!userId || !current()) {
        publish({ status: 'idle' })
        continue
      }
      if (
        !Device.isDevice ||
        (Platform.OS !== 'ios' && Platform.OS !== 'android') ||
        // Expo Go blocks remote push on Android; physical iPhones can register.
        (Platform.OS === 'android' &&
          Constants.executionEnvironment === 'storeClient')
      ) {
        publish({ permission: 'unsupported', status: 'disabled' })
        continue
      }
      const initialSettings = settingsStore.getSnapshot()
      if (initialSettings.saving && !ask) {
        continue
      }
      publish({ status: 'syncing' })
      try {
        let permission = await Notifications.getPermissionsAsync()
        if (
          ask &&
          permission.status !== 'granted' &&
          permission.canAskAgain &&
          current()
        )
          permission = await Notifications.requestPermissionsAsync()
        if (!current()) continue
        publish({
          permission: permission.status,
          canAskAgain: permission.canAskAgain,
        })
        const settings = settingsStore.getSnapshot()
        if (
          settings.userId !== userId ||
          !settings.data ||
          settings.status !== 'ready' ||
          settings.saving
        ) {
          publish({ status: 'idle' })
          continue
        }
        let deviceId = await storage.get<string>('lingosphere_unique_device_id')
        if (!deviceId) {
          deviceId = Crypto.randomUUID()
          await storage.set('lingosphere_unique_device_id', deviceId)
        }
        if (!current()) continue
        if (
          !settings.data.pushEnabled ||
          !settings.data.allNotificationsEnabled ||
          permission.status !== 'granted'
        ) {
          const removed = await notificationService.unregisterDevice(deviceId)
          if (current()) publish({ status: removed ? 'disabled' : 'error' })
          continue
        }
        const projectId =
          Constants.expoConfig?.extra?.eas?.projectId ??
          Constants.easConfig?.projectId
        if (!projectId) throw new Error('Missing EAS project ID')
        const token = await Notifications.getExpoPushTokenAsync({ projectId })
        if (!current()) continue
        const registered = await notificationService.registerDevice({
          device_id: deviceId,
          platform: Platform.OS === 'ios' ? 'IOS' : 'ANDROID',
          push_token: token.data,
          push_provider: 'EXPO',
          platform_version: String(Platform.Version),
          device_name: Device.deviceName ?? undefined,
          device_model: Device.modelName ?? undefined,
          app_version: getAppVersion().version ?? undefined,
          expected_user_id: userId,
        })
        if (current()) publish({ status: registered ? 'registered' : 'error' })
      } catch {
        if (current()) publish({ status: 'error' })
      }
    }
  })().finally(() => {
    inFlight = null
  })
  return inFlight
}
