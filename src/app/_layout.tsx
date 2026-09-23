// Cấu hình layout gốc và các provider hạ tầng cho toàn bộ ứng dụng di động
import '@/global.css'
import { useEffect } from 'react'
import { Platform } from 'react-native'
import { Stack } from 'expo-router'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { QueryClientProvider } from '@tanstack/react-query'
import * as WebBrowser from 'expo-web-browser'
import { getQueryClient } from '@/config/query.config'
import { initMobileLanguage } from '@/i18n/i18n.config'
import { useAuthStore } from '@/features/auth/store/auth.store'

if (Platform.OS === 'web') {
  WebBrowser.maybeCompleteAuthSession()
}

const queryClient = getQueryClient()

export default function RootLayout() {
  const checkAuth = useAuthStore((state) => state.checkAuth)

  useEffect(() => {
    initMobileLanguage()
    checkAuth()
  }, [checkAuth])

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
      </QueryClientProvider>
    </SafeAreaProvider>
  )
}
