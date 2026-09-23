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
import { ShieldCheck, Mail, AlertCircle, ArrowLeft, RefreshCw, CheckCircle2 } from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { theme } from '@/styles/theme'

export default function VerifyOtpScreen() {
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
      setClientError('Vui lòng nhập đầy đủ mã OTP 6 chữ số')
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
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView
          contentContainerClassName="flex-grow px-6 py-4"
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity
            className="flex-row items-center mb-4"
            onPress={() => router.replace('/(auth)/login')}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <ArrowLeft size={22} color={theme.colors.textPrimary} />
            <Text className="text-sm font-semibold text-textPrimary ml-1.5">Quay lại Đăng nhập</Text>
          </TouchableOpacity>

          <View className="bg-surface rounded-2xl p-6 border border-border items-center">
            <View className="w-[68px] h-[68px] rounded-full bg-primarySoft items-center justify-center mb-4">
              <ShieldCheck size={36} color={theme.colors.primary} />
            </View>

            <Text className="text-[22px] font-bold text-textPrimary text-center">Xác thực mã OTP</Text>
            <Text className="text-[13px] text-textSecondary text-center mt-1 mb-4 leading-[18px]">
              Mã xác nhận gồm 6 chữ số đã được gửi tới địa chỉ email của bạn
            </Text>

            {targetEmail ? (
              <View className="flex-row items-center bg-surfaceSubtle rounded-full px-3 py-1.5 mb-4">
                <Mail size={16} color={theme.colors.primary} />
                <Text className="text-[13px] font-semibold text-primary ml-1.5">{targetEmail}</Text>
              </View>
            ) : null}

            {activeError && (
              <View className="w-full flex-row items-center bg-errorSoft rounded-md p-2 mb-4 border border-error">
                <AlertCircle size={18} color={theme.colors.error} />
                <Text className="flex-1 text-[13px] text-error ml-2">{activeError}</Text>
              </View>
            )}

            {resendSuccess && (
              <View className="w-full flex-row items-center bg-successSoft rounded-md p-2 mb-4 border border-success">
                <CheckCircle2 size={18} color={theme.colors.success} />
                <Text className="flex-1 text-[13px] text-success ml-2">Đã gửi lại mã OTP thành công!</Text>
              </View>
            )}

            <View className="w-full mb-4">
              <Text className="text-[13px] font-semibold text-textSecondary mb-1.5 text-center">Mã xác nhận 6 chữ số</Text>
              <TextInput
                className="w-full h-[52px] bg-surfaceSubtle rounded-lg border-[1.5px] border-primary text-2xl font-bold text-textPrimary text-center tracking-[8px]"
                placeholder="123456"
                placeholderTextColor={theme.colors.textDisabled}
                keyboardType="number-pad"
                maxLength={6}
                value={otp}
                onChangeText={(val) => {
                  setOtp(val)
                  if (activeError) setClientError(null)
                }}
              />
            </View>

            <TouchableOpacity
              className={`w-full bg-primary rounded-lg h-12 items-center justify-center mt-1 ${
                isLoading || otp.length < 6 ? 'opacity-60' : ''
              }`}
              onPress={handleVerify}
              disabled={isLoading || otp.length < 6}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator color={theme.colors.primaryForeground} />
              ) : (
                <Text className="text-primaryForeground text-[15px] font-semibold">Xác nhận & Kích hoạt</Text>
              )}
            </TouchableOpacity>

            <View className="mt-6">
              {canResend ? (
                <TouchableOpacity
                  className="flex-row items-center"
                  onPress={handleResend}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <RefreshCw size={16} color={theme.colors.primary} />
                  <Text className="text-sm font-semibold text-primary ml-1.5">Gửi lại mã OTP</Text>
                </TouchableOpacity>
              ) : (
                <Text className="text-[13px] text-textTertiary">
                  Gửi lại mã sau <Text className="font-bold text-textPrimary">{countdown}s</Text>
                </Text>
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
