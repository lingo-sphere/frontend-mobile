// Màn hình xác thực tài khoản học viên qua liên kết token gửi về email
import { useState, useEffect } from 'react'
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useRouter, useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react-native'
import { authService } from '@/features/auth/services/auth.service'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { theme } from '@/styles/theme'

export default function VerifyEmailScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const params = useLocalSearchParams<{ token?: string; email?: string }>()
  const token = params.token || ''
  const email = params.email || ''

  const { setUser } = useAuthStore()
  const [status, setStatus] = useState<'LOADING' | 'SUCCESS' | 'ERROR'>('LOADING')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    const executeVerify = async () => {
      if (!token || !email) {
        setStatus('ERROR')
        setErrorMessage(t('auth.verifyEmailInvalidLink'))
        return
      }

      try {
        const res = await authService.verifyEmailToken({ email, token })
        if (!isMounted) return
        if (res.user) {
          setUser(res.user)
        }
        setStatus('SUCCESS')
      } catch (err: unknown) {
        if (!isMounted) return
        setStatus('ERROR')
        setErrorMessage(err instanceof Error ? err.message : t('auth.verifyEmailExpiredToken'))
      }
    }

    executeVerify()

    return () => {
      isMounted = false
    }
  }, [token, email, setUser, t])

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-1 px-5 justify-center items-center">
        {status === 'LOADING' && (
          <View className="w-full bg-surface rounded-3xl p-8 border border-primary/10 items-center shadow-sm">
            <ActivityIndicator size="large" color={theme.colors.primary} className="mb-4" />
            <Text className="text-xl font-black text-textPrimary mb-1.5 text-center">{t('auth.verifyEmailVerifyingTitle')}</Text>
            <Text className="text-xs text-textSecondary text-center leading-relaxed mb-6 max-w-[280px]">
              {t('auth.verifyEmailVerifyingDesc', { email })}
            </Text>
          </View>
        )}

        {status === 'SUCCESS' && (
          <View className="w-full bg-surface rounded-3xl p-8 border border-primary/10 items-center shadow-sm">
            <View className="w-20 h-20 rounded-full items-center justify-center mb-4 bg-primarySoft">
              <CheckCircle2 size={40} color={theme.colors.primary} />
            </View>
            <Text className="text-xl font-black text-textPrimary mb-1.5 text-center">{t('auth.verifyEmailSuccessTitle')}</Text>
            <Text className="text-xs text-textSecondary text-center leading-relaxed mb-6 max-w-[280px]">
              {t('auth.verifyEmailSuccessDesc')}
            </Text>
            <TouchableOpacity
              className="flex-row items-center justify-center bg-primary rounded-2xl h-14 w-full shadow-md active:scale-95"
              onPress={() => router.replace('/(tabs)')}
              activeOpacity={0.8}
            >
              <Text className="text-white text-base font-bold">{t('auth.verifyEmailStartLearning')}</Text>
              <ArrowRight size={18} color="#ffffff" style={{ marginLeft: 6 }} />
            </TouchableOpacity>
          </View>
        )}

        {status === 'ERROR' && (
          <View className="w-full bg-surface rounded-3xl p-8 border border-primary/10 items-center shadow-sm">
            <View className="w-20 h-20 rounded-full items-center justify-center mb-4 bg-error/10">
              <AlertCircle size={40} color={theme.colors.error} />
            </View>
            <Text className="text-xl font-black text-textPrimary mb-1.5 text-center">{t('auth.verifyEmailErrorTitle')}</Text>
            <Text className="text-xs text-error font-medium text-center mb-6 max-w-[280px]">{errorMessage || t('common.error')}</Text>
            <TouchableOpacity
              className="flex-row items-center justify-center bg-primary rounded-2xl h-14 w-full shadow-md active:scale-95"
              onPress={() => router.replace('/(auth)/login')}
              activeOpacity={0.8}
            >
              <Text className="text-white text-base font-bold">{t('auth.backToLogin')}</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </SafeAreaView>
  )
}
