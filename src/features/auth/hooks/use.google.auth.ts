// Hook quản lý luồng xác thực và lấy ID Token từ Google OAuth cho ứng dụng di động
import { useState, useEffect, useRef, useCallback } from 'react'
import { Platform } from 'react-native'
import * as WebBrowser from 'expo-web-browser'
import * as Google from 'expo-auth-session/providers/google'
import { useRouter } from 'expo-router'
import { API_CONFIG } from '@/config/api.config'
import { useAuthStore } from '@/features/auth/store/auth.store'

if (Platform.OS === 'web') {
  WebBrowser.maybeCompleteAuthSession()
}

const activeClientId =
  Platform.select({
    ios: API_CONFIG.GOOGLE_IOS_CLIENT_ID,
    android: API_CONFIG.GOOGLE_ANDROID_CLIENT_ID,
  }) ||
  API_CONFIG.GOOGLE_IOS_CLIENT_ID ||
  API_CONFIG.GOOGLE_ANDROID_CLIENT_ID

const iosClientId = API_CONFIG.GOOGLE_IOS_CLIENT_ID
const iosClientIdPrefix = iosClientId.replace('.apps.googleusercontent.com', '')
const iosRedirectUri = iosClientId
  ? `com.googleusercontent.apps.${iosClientIdPrefix}:/oauthredirect`
  : undefined

const redirectUri = Platform.select({
  ios: iosRedirectUri,
  default: undefined,
})

export function useGoogleAuth() {
  const router = useRouter()
  const socialLogin = useAuthStore((state) => state.socialLogin)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [googleError, setGoogleError] = useState<string | null>(null)
  const hasHandledTokenRef = useRef(false)

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: activeClientId || undefined,
    iosClientId: API_CONFIG.GOOGLE_IOS_CLIENT_ID || undefined,
    androidClientId: API_CONFIG.GOOGLE_ANDROID_CLIENT_ID || undefined,
    redirectUri,
    selectAccount: true,
  })

  const handleToken = useCallback(
    async (token: string) => {
      try {
        setIsSubmitting(true)
        setGoogleError(null)
        await socialLogin({
          provider: 'GOOGLE',
          token,
        })
        router.replace('/(tabs)')
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Đăng nhập bằng tài khoản Google không thành công'
        setGoogleError(msg)
      } finally {
        setIsSubmitting(false)
      }
    },
    [socialLogin, router],
  )

  useEffect(() => {
    if (response?.type === 'success') {
      const idToken = response.params.id_token || response.authentication?.idToken
      if (idToken && !hasHandledTokenRef.current) {
        hasHandledTokenRef.current = true
        handleToken(idToken)
      }
    } else if (response?.type === 'error') {
      setGoogleError(response.error?.message || 'Xác thực Google bị từ chối')
      setIsSubmitting(false)
    } else if (response?.type === 'cancel' || response?.type === 'dismiss') {
      setIsSubmitting(false)
    }
  }, [response, handleToken])

  const signInWithGoogle = async () => {
    if (!activeClientId) {
      setGoogleError('Chưa tải được Google Client ID cho ứng dụng. Vui lòng kiểm tra file .env.')
      return
    }
    if (!request) return
    try {
      hasHandledTokenRef.current = false
      setGoogleError(null)
      setIsSubmitting(true)
      const res = await promptAsync()
      if (res.type === 'success') {
        const idToken = res.params.id_token || res.authentication?.idToken
        if (idToken && !hasHandledTokenRef.current) {
          hasHandledTokenRef.current = true
          await handleToken(idToken)
        }
      } else if (res.type === 'cancel' || res.type === 'dismiss') {
        setIsSubmitting(false)
      } else if (res.type === 'error') {
        setGoogleError(res.error?.message || 'Không thể mở cửa sổ đăng nhập Google')
        setIsSubmitting(false)
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Khởi động đăng nhập Google không thành công'
      setGoogleError(msg)
      setIsSubmitting(false)
    }
  }

  return {
    signInWithGoogle,
    isLoading: isSubmitting,
    isPromptReady: Boolean(request && activeClientId),
    googleError,
    clearGoogleError: () => setGoogleError(null),
  }
}
