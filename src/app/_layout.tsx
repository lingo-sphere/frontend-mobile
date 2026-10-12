// Cấu hình layout gốc và hệ thống điều hướng bảo vệ tài nguyên cho ứng dụng di động
import '@/global.css'
import { useEffect } from 'react'
import { Platform, View, ActivityIndicator } from 'react-native'
import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { QueryClientProvider } from '@tanstack/react-query'
import * as WebBrowser from 'expo-web-browser'
import { configureReanimatedLogger, ReanimatedLogLevel } from 'react-native-reanimated'
import { getQueryClient } from '@/config/query.config'
import { initMobileLanguage } from '@/i18n/i18n.config'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { startSessionStream, stopSessionStream } from '@/services/session.stream'
import { theme } from '@/styles/theme'
import { AppFeedbackProvider } from '@/components/ui/feedback/app.feedback.provider'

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
  const navigationState = useRootNavigationState()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const isHydrated = useAuthStore((state) => state.isHydrated)
  const kickoutMessage = useAuthStore((state) => state.kickoutMessage)

  useEffect(() => {
    if (!navigationState?.key || !isHydrated) return
    if (kickoutMessage) return

    const currentUser = useAuthStore.getState().user
    if (currentUser?.role === 'ADMIN') {
      useAuthStore.getState().logout()
      router.replace('/(auth)/login')
      return
    }

    const inAuthGroup = segments[0] === '(auth)'

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login')
    } else if (isAuthenticated && inAuthGroup) {
      router.replace('/(tabs)')
    }
  }, [isAuthenticated, isHydrated, kickoutMessage, segments, navigationState?.key, router])

  return null
}

export default function RootLayout() {
  const checkAuth = useAuthStore((state) => state.checkAuth)
  const isHydrated = useAuthStore((state) => state.isHydrated)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)

  useEffect(() => {
    initMobileLanguage()
    checkAuth()
  }, [checkAuth])

  useEffect(() => {
    if (isAuthenticated) {
      startSessionStream()
    } else {
      stopSessionStream()
    }
    return () => {
      stopSessionStream()
    }
  }, [isAuthenticated])

  if (!isHydrated) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#ffffff' }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    )
  }

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AppFeedbackProvider>
          <NavigationWatcher />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" options={{ headerShown: false }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="exam-history/index" options={{ headerShown: false }} />
            <Stack.Screen name="exam-history/[attemptId]" options={{ headerShown: false }} />
            <Stack.Screen name="community/index" options={{ headerShown: false }} />
          </Stack>
        </AppFeedbackProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  )
}
