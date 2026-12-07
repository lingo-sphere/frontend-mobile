// Hook quản lý đăng ký thiết bị nhận thông báo đẩy và điều hướng khi người dùng tương tác với thông báo

import { resolveNotificationRoute } from '@/features/notifications/lib/notification.route'
import { useEffect, useRef } from 'react'
import { Platform } from 'react-native'
import * as Notifications from 'expo-notifications'
import * as Device from 'expo-device'
import * as Crypto from 'expo-crypto'
import Constants from 'expo-constants'
import { router } from 'expo-router'
import { useQueryClient } from '@tanstack/react-query'
import { notificationService } from '@/features/notifications/services/notification.service'
import { storage } from '@/lib/storage'
import { useAuthStore } from '@/features/auth/store/auth.store'

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
    priority: Notifications.AndroidNotificationPriority.MAX,
  }),
})

const DEVICE_ID_KEY = 'lingosphere_unique_device_id'

async function getOrCreateDeviceId(): Promise<string> {
  const existingId = await storage.get<string>(DEVICE_ID_KEY)
  if (existingId) return existingId
  const newId = Crypto.randomUUID()
  await storage.set(DEVICE_ID_KEY, newId)
  return newId
}

export function usePushNotifications() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const user = useAuthStore((state) => state.user)
  const queryClient = useQueryClient()
  const notificationListener = useRef<Notifications.Subscription | null>(null)
  const responseListener = useRef<Notifications.Subscription | null>(null)

  useEffect(() => {
    async function configureChannel() {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'LingoSphere Notifications',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#0284c7',
          sound: 'default',
          enableVibrate: true,
          showBadge: true,
        })
      }
    }
    configureChannel()
  }, [])

  useEffect(() => {
    if (!isAuthenticated || !user) {
      return
    }

    async function registerForPush() {
      if (!Device.isDevice && Platform.OS !== 'android' && Platform.OS !== 'ios') {
        return
      }

      const { status: existingStatus } = await Notifications.getPermissionsAsync()
      let finalStatus = existingStatus

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync()
        finalStatus = status
      }

      if (finalStatus !== 'granted') {
        return
      }

      const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId
      if (!projectId) {
        return
      }

      const pushTokenData = await Notifications.getExpoPushTokenAsync({ projectId })
      const pushToken = pushTokenData?.data
      if (!pushToken) {
        return
      }

      const deviceId = await getOrCreateDeviceId()
      const platform = Platform.OS === 'ios' ? 'IOS' : 'ANDROID'

      await notificationService.registerDevice({
        device_id: deviceId,
        platform,
        platform_version: String(Platform.Version),
        push_token: pushToken,
        push_provider: 'EXPO',
        device_name: Device.deviceName ? Device.deviceName : undefined,
        device_model: Device.modelName ? Device.modelName : undefined,
        app_version: Constants.expoConfig?.version,
      })
    }

    registerForPush()

    notificationListener.current = Notifications.addNotificationReceivedListener(() => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    })

    responseListener.current = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as Record<string, unknown> | undefined
      // Link từ backend là đường dẫn Web (ví dụ /exams/attempts/...), nên phải đổi sang route Mobile trước khi mở.
      const route = resolveNotificationRoute({
        action_url: typeof data?.action_url === 'string' ? data.action_url : null,
        notification_type: typeof data?.notification_type === 'string' ? data.notification_type : null,
        notification_category: typeof data?.notification_category === 'string' ? data.notification_category : null,
        source_service: typeof data?.source_service === 'string' ? data.source_service : null,
        source_id: typeof data?.source_id === 'string' ? data.source_id : null,
        data: (data?.data as Record<string, unknown> | undefined) ?? null,
      })
      setTimeout(() => {
        router.push((route ?? '/notifications') as never)
      }, 150)
    })

    return () => {
      if (notificationListener.current) {
        notificationListener.current.remove()
      }
      if (responseListener.current) {
        responseListener.current.remove()
      }
    }
  }, [isAuthenticated, user, queryClient])
}
