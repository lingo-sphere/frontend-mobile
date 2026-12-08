// Cấu hình layout gốc và hệ thống điều hướng bảo vệ tài nguyên cho ứng dụng di động

import '@/global.css'
import { useEffect, useMemo, useState } from 'react'
import { Platform, View, ActivityIndicator } from 'react-native'
import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { QueryClientProvider } from '@tanstack/react-query'
import * as WebBrowser from 'expo-web-browser'
import { configureReanimatedLogger, ReanimatedLogLevel } from 'react-native-reanimated'
import { I18nextProvider } from 'react-i18next'
import { PostHogProvider } from 'posthog-react-native'
import { StatusBar } from 'expo-status-bar'
import { getQueryClient } from '@/config/query.config'
import i18n, { initMobileLanguage } from '@/i18n/i18n.config'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { startSessionStream, stopSessionStream } from '@/services/session.stream'
import { AppFeedbackProvider } from '@/components/ui/feedback/app.feedback.provider'
import { useSettingsSync } from '@/features/user/hooks/use.settings.sync'
import { usePushNotifications } from '@/features/notifications/hooks/use.push.notifications'
import { posthog, identifyUser, resetUser, trackScreen } from '@/lib/posthog'
import { ensurePlaybackAudioMode } from '@/lib/audio.playback'
import { ThemeProvider, useTheme } from '@/contexts/theme.context'

configureReanimatedLogger({
  level: ReanimatedLogLevel.warn,
  strict: false,
})

if (Platform.OS === 'web') {
  WebBrowser.maybeCompleteAuthSession()
}

const queryClient = getQueryClient()

function NavigationWatcher() {
  const router = useRouter()
  const segments = useSegments()
  const rootNavigationState = useRootNavigationState()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const isHydrated = useAuthStore((state) => state.isHydrated)
  const kickoutMessage = useAuthStore((state) => state.kickoutMessage)

  useEffect(() => {
    if (!rootNavigationState?.key) return
    if (!isHydrated || !segments || !segments[0]) return
    if (kickoutMessage) return

    if (segments.length > 0) {
      trackScreen(segments.join('/'))
    }

    const currentUser = useAuthStore.getState().user
    if (currentUser?.role === 'ADMIN') {
      useAuthStore.getState().logout()
      const timer = setTimeout(() => {
        router.replace('/(auth)/login')
      }, 0)
      return () => clearTimeout(timer)
    }

    const inAuthGroup = segments[0] === '(auth)'

    if (!isAuthenticated && !inAuthGroup) {
      const timer = setTimeout(() => {
        router.replace('/(auth)/login')
      }, 0)
      return () => clearTimeout(timer)
    } else if (isAuthenticated && inAuthGroup) {
      const timer = setTimeout(() => {
        router.replace('/(tabs)')
      }, 0)
      return () => clearTimeout(timer)
    }
  }, [isAuthenticated, isHydrated, kickoutMessage, segments, router, rootNavigationState?.key])

  return null
}

function PushNotificationWatcher() {
  useSettingsSync()
  usePushNotifications()
  return null
}

function RootLayoutContent() {
  const { colors, isDark } = useTheme()
  const checkAuth = useAuthStore((state) => state.checkAuth)
  const isHydrated = useAuthStore((state) => state.isHydrated)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const user = useAuthStore((state) => state.user)
  const [isI18nReady, setIsI18nReady] = useState(false)

  useEffect(() => {
    async function init() {
      void ensurePlaybackAudioMode()
      await initMobileLanguage()
      setIsI18nReady(true)
      await checkAuth()
    }
    init()
  }, [checkAuth])

  useEffect(() => {
    if (user) {
      identifyUser(user)
    } else {
      resetUser()
    }
  }, [user])

  useEffect(() => {
    if (isAuthenticated) {
      startSessionStream(() => {
        const state = useAuthStore.getState()
        return state.isAuthenticated && !state.kickoutMessage
      })
    } else {
      stopSessionStream()
    }
    return () => {
      stopSessionStream()
    }
  }, [isAuthenticated])

  const screenOptions = useMemo(
    () => ({
      headerShown: false,
      contentStyle: { backgroundColor: colors.background },
      animation: (Platform.OS === 'ios' ? 'default' : 'slide_from_right') as 'default' | 'slide_from_right',
      animationDuration: 240,
      gestureEnabled: true,
      fullScreenGestureEnabled: Platform.OS === 'ios',
    }),
    [colors.background]
  )

  if (!isHydrated || !isI18nReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  const content = (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <I18nextProvider i18n={i18n}>
        <SafeAreaProvider>
          <QueryClientProvider client={queryClient}>
            <AppFeedbackProvider>
              <StatusBar style={isDark ? 'light' : 'dark'} />
              <NavigationWatcher />
              <PushNotificationWatcher />
              <Stack screenOptions={screenOptions}>
                <Stack.Screen name="index" options={{ animation: 'fade' }} />
                <Stack.Screen name="(auth)" options={{ headerShown: false, animation: 'fade' }} />
                <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: 'fade' }} />
              </Stack>
            </AppFeedbackProvider>
          </QueryClientProvider>
        </SafeAreaProvider>
      </I18nextProvider>
    </GestureHandlerRootView>
  )

  if (posthog) {
    return <PostHogProvider client={posthog}>{content}</PostHogProvider>
  }

  return content
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <RootLayoutContent />
    </ThemeProvider>
  )
}
