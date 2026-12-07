import { sanitizeOtp } from '@/features/auth/lib/validation'
// Màn hình xác thực mã OTP kích hoạt tài khoản học viên qua email trên ứng dụng di động
import { useState, useEffect } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native'
import { useRouter, useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { ShieldCheck, Mail, AlertCircle, ArrowLeft, RefreshCw, CheckCircle2 } from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { AuthBackground } from '@/features/auth/components/auth.background'
import { theme } from '@/styles/theme'

export default function VerifyOtpScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const params = useLocalSearchParams<{ email?: string }>()
  const targetEmail = params.email || ''

  const { verifyEmailOtp, resendVerificationOtp, isLoading, error, clearError } = useAuthStore()

  const [otp, setOtp] = useState('')
  const [countdown, setCountdown] = useState(60)
  const [canResend, setCanResend] = useState(false)
  const [resendSuccess, setResendSuccess] = useState(false)
  const [clientError, setClientError] = useState<string | null>(null)

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown((c) => c - 1), 1000)
      return () => clearTimeout(timer)
    } else {
      setCanResend(true)
    }
  }, [countdown])

  const handleVerify = async () => {
    setClientError(null)
    clearError()

    if (!otp.trim() || otp.trim().length < 6) {
      setClientError(t('auth.enterOtpValidation'))
      return
    }

    try {
      await verifyEmailOtp({ email: targetEmail, otp: otp.trim() })
      router.replace('/(tabs)')
    } catch {}
  }

  const handleResend = async () => {
    if (!canResend || !targetEmail) return
    setClientError(null)
    clearError()
    setResendSuccess(false)

    try {
      await resendVerificationOtp({ email: targetEmail })
      setResendSuccess(true)
      setCanResend(false)
      setCountdown(60)
    } catch {}
  }

  const activeError = clientError || error

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <AuthBackground />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView
          contentContainerClassName="flex-grow px-6 py-4 justify-center"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity
            className="w-10 h-10 rounded-full bg-surface border border-border items-center justify-center shadow-xs mb-4"
            onPress={() => router.replace('/(auth)/login')}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            activeOpacity={0.7}
          >
            <ArrowLeft size={18} color={theme.colors.textPrimary} />
          </TouchableOpacity>

          <View
            className="bg-surface rounded-[32px] p-6 border border-border shadow-xl items-center"
            style={{
              shadowColor: '#0f172a',
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.05,
              shadowRadius: 20,
              elevation: 4,
            }}
          >
            <View className="w-18 h-18 rounded-3xl bg-emerald-50 border border-emerald-200/60 items-center justify-center mb-4">
              <ShieldCheck size={36} color={theme.colors.primary} />
            </View>

            <Text className="text-xl font-black text-textPrimary text-center">{t('auth.verifyOtpTitle')}</Text>
            <Text className="text-xs text-textSecondary text-center mt-1 mb-4 leading-relaxed max-w-[280px]">
              {t('auth.verifyOtpDescShort')}
            </Text>

            {targetEmail ? (
              <View className="flex-row items-center bg-emerald-50 rounded-full px-3.5 py-1.5 mb-4 border border-emerald-200/60">
                <Mail size={14} color={theme.colors.primary} />
                <Text className="text-xs font-extrabold text-emerald-800 ml-1.5">{targetEmail}</Text>
              </View>
            ) : null}

            {activeError && (
              <View className="w-full flex-row items-center bg-red-50 rounded-2xl p-3 mb-4 border border-red-200">
                <AlertCircle size={18} color={theme.colors.error} />
                <Text className="flex-1 text-xs text-red-600 font-semibold ml-2.5">{activeError}</Text>
              </View>
            )}

            {resendSuccess && (
              <View className="w-full flex-row items-center bg-primarySoft rounded-2xl p-3 mb-4 border border-primary/20">
                <CheckCircle2 size={18} color={theme.colors.primary} />
                <Text className="flex-1 text-xs text-primary font-bold ml-2.5">{t('auth.resendOtpSuccess')}</Text>
              </View>
            )}

            <View className="w-full mb-4">
              <Text className="text-xs font-bold text-textSecondary mb-2 text-center">{t('auth.otpCode')}</Text>
              <TextInput
                className="w-full h-14 bg-surfaceSubtle rounded-2xl border-2 border-primary text-2xl font-black text-textPrimary text-center tracking-[10px]"
                placeholder="123456"
                placeholderTextColor={theme.colors.textDisabled}
                keyboardType="number-pad"
                maxLength={6}
                value={otp}
                onChangeText={(val) => {
                  setOtp(sanitizeOtp(val))
                  if (activeError) setClientError(null)
                }}
              />
            </View>

            <TouchableOpacity
              className={`w-full bg-primary rounded-2xl h-14 items-center justify-center mt-1 shadow-md ${
                isLoading || otp.length < 6 ? 'opacity-60' : ''
              }`}
              onPress={handleVerify}
              disabled={isLoading || otp.length < 6}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text className="text-white text-base font-bold">{t('auth.verifyAndContinue')}</Text>
              )}
            </TouchableOpacity>

            <View className="mt-6">
              {canResend ? (
                <TouchableOpacity
                  className="flex-row items-center"
                  onPress={handleResend}
                  activeOpacity={0.7}
                >
                  <RefreshCw size={15} color={theme.colors.primary} />
                  <Text className="text-xs font-bold text-primary ml-1.5">{t('auth.resendOtp')}</Text>
                </TouchableOpacity>
              ) : (
                <Text className="text-xs text-textSecondary font-medium">
                  {t('auth.resendOtpCountdown', { seconds: countdown })}
                </Text>
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
