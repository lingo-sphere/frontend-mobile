// Hook quản lý đăng ký thiết bị nhận thông báo đẩy và điều hướng khi người dùng tương tác với thông báo.
import { refreshReviewedResult, resolveNotificationRoute } from '@/features/notifications/lib/notification.route'
import { useEffect, useRef } from 'react'
import { AppState, Platform } from 'react-native'
import * as Notifications from 'expo-notifications'
import { AndroidImportance } from 'expo-notifications'
import { router } from 'expo-router'
import { useQueryClient } from '@tanstack/react-query'
import { settingsStore } from '@/features/user/store/settings.store'
import {
  resetPushRegistration,
  syncPushRegistration,
} from '@/features/notifications/store/push.registration'
import { useAuthStore } from '@/features/auth/store/auth.store'

Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const snapshot = settingsStore.getSnapshot()
    const preferences = snapshot.data
    const category = notification.request.content.data?.notification_category
    const recipient = notification.request.content.data?.recipient_id
    const show =
      (!recipient || recipient === snapshot.userId) &&
      preferences?.pushEnabled === true &&
      preferences.allNotificationsEnabled &&
      (!(category === 'EXAM' || category === 'MARKETING') ||
        preferences.examNotification)
    return {
      shouldShowAlert: show,
      shouldPlaySound: show,
      shouldSetBadge: show,
      shouldShowBanner: show,
      shouldShowList: show,
      priority: Notifications.AndroidNotificationPriority.MAX,
    }
  },
})

function buildPushSyncKey(): string {
  const snap = settingsStore.getSnapshot()
  return `${snap.userId ?? ''}:${snap.status}:${snap.saving}:${snap.data?.pushEnabled ?? ''}:${snap.data?.allNotificationsEnabled ?? ''}`
}

export function usePushNotifications() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const userId = useAuthStore((state) => state.user?.user_id)
  const queryClient = useQueryClient()
  const notificationListener = useRef<Notifications.Subscription | null>(null)
  const responseListener = useRef<Notifications.Subscription | null>(null)
  const handledResponse = useRef<string | null>(null)

  useEffect(() => {
    async function configureChannel() {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'LingoSphere Notifications',
          importance: AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#0284c7',
          sound: 'default',
          enableVibrate: true,
          showBadge: true,
        })
      }
    }
    void configureChannel().catch(() => undefined)
  }, [])

  useEffect(() => {
    if (!isAuthenticated || !userId) {
      resetPushRegistration()
      return
    }

    let lastPushKey = buildPushSyncKey()
    void syncPushRegistration()
    const foreground = AppState.addEventListener('change', (state) => {
      if (state === 'active') void syncPushRegistration()
    })
    const tokens = Notifications.addPushTokenListener(() => {
      void syncPushRegistration()
    })
    const unsubscribe = settingsStore.subscribe(() => {
      const nextKey = buildPushSyncKey()
      if (nextKey === lastPushKey) return
      lastPushKey = nextKey
      const snap = settingsStore.getSnapshot()
      if (snap.status === 'ready' && !snap.saving) {
        void syncPushRegistration()
      }
    })
    let navigationTimer: ReturnType<typeof setTimeout> | null = null
    let disposed = false

    notificationListener.current =
      Notifications.addNotificationReceivedListener(() => {
        queryClient.invalidateQueries({ queryKey: ['notifications'] })
      })

    const openNotification = (response: Notifications.NotificationResponse) => {
        if (disposed) return
        const data = response.notification.request.content.data as
          | Record<string, unknown>
          | undefined
        if (
          data?.recipient_id &&
          data.recipient_id !== useAuthStore.getState().user?.user_id
        )
          return
        const responseKey = `${userId}:${response.notification.request.identifier}:${response.actionIdentifier}`
        if (handledResponse.current === responseKey) return
        handledResponse.current = responseKey
        const notification = {
          action_url:
            typeof data?.action_url === 'string' ? data.action_url : null,
          notification_type:
            typeof data?.notification_type === 'string'
              ? data.notification_type
              : null,
          notification_category:
            typeof data?.notification_category === 'string'
              ? data.notification_category
              : null,
          source_service:
            typeof data?.source_service === 'string'
              ? data.source_service
              : null,
          source_id:
            typeof data?.source_id === 'string' ? data.source_id : null,
          data: (data?.data as Record<string, unknown> | undefined) ?? data ?? null,
        }
        const route = resolveNotificationRoute(notification)
        refreshReviewedResult(queryClient, notification)
        void queryClient.invalidateQueries({ queryKey: ['notifications'] })
        if (navigationTimer) clearTimeout(navigationTimer)
        navigationTimer = setTimeout(() => {
          router.push((route ?? '/notifications') as never)
        }, 150)
        void Notifications.clearLastNotificationResponseAsync().catch(() => undefined)
    }
    responseListener.current = Notifications.addNotificationResponseReceivedListener(openNotification)
    // A tap can launch the app before the authenticated listener has been mounted.
    void Notifications.getLastNotificationResponseAsync().then(response => {
      if (response) openNotification(response)
    }).catch(() => undefined)

    return () => {
      disposed = true
      foreground.remove()
      tokens.remove()
      unsubscribe()
      if (navigationTimer) clearTimeout(navigationTimer)
      if (notificationListener.current) {
        notificationListener.current.remove()
      }
      if (responseListener.current) {
        responseListener.current.remove()
      }
    }
  }, [isAuthenticated, userId, queryClient])
}
