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
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView
          contentContainerClassName="flex-grow px-5 py-4"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity
            className="flex-row items-center mb-4"
            onPress={() => router.replace('/(auth)/login')}
            activeOpacity={0.7}
          >
            <View className="w-10 h-10 rounded-full items-center justify-center bg-surfaceSubtle border border-primary/10 mr-2">
              <ArrowLeft size={20} color={theme.colors.textPrimary} />
            </View>
            <Text className="text-sm font-bold text-textPrimary">Quay lại Đăng nhập</Text>
          </TouchableOpacity>

          <View className="bg-surface rounded-3xl p-6 border border-primary/10 shadow-sm items-center">
            <View className="w-20 h-20 rounded-full bg-primarySoft items-center justify-center mb-4">
              <ShieldCheck size={40} color={theme.colors.primary} />
            </View>

            <Text className="text-xl font-black text-textPrimary text-center">Xác thực mã OTP</Text>
            <Text className="text-xs text-textSecondary text-center mt-1 mb-4 leading-relaxed max-w-[280px]">
              Mã xác nhận gồm 6 chữ số đã được gửi tới địa chỉ email của bạn
            </Text>

            {targetEmail ? (
              <View className="flex-row items-center bg-primarySoft rounded-full px-3.5 py-1.5 mb-4 border border-primary/20">
                <Mail size={15} color={theme.colors.primary} />
                <Text className="text-xs font-bold text-primary ml-1.5">{targetEmail}</Text>
              </View>
            ) : null}

            {activeError && (
              <View className="w-full flex-row items-center bg-error/10 rounded-2xl p-3 mb-4 border border-error/20">
                <AlertCircle size={18} color={theme.colors.error} />
                <Text className="flex-1 text-xs text-error font-medium ml-2.5">{activeError}</Text>
              </View>
            )}

            {resendSuccess && (
              <View className="w-full flex-row items-center bg-primarySoft rounded-2xl p-3 mb-4 border border-primary/20">
                <CheckCircle2 size={18} color={theme.colors.primary} />
                <Text className="flex-1 text-xs text-primary font-bold ml-2.5">Đã gửi lại mã OTP thành công!</Text>
              </View>
            )}

            <View className="w-full mb-4">
              <Text className="text-xs font-bold text-textSecondary mb-2 text-center">Mã xác nhận 6 chữ số</Text>
              <TextInput
                className="w-full h-14 bg-surfaceSubtle rounded-2xl border-2 border-primary text-2xl font-black text-textPrimary text-center tracking-[10px]"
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
                <Text className="text-white text-base font-bold">Xác nhận & Kích hoạt</Text>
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
                  <Text className="text-xs font-bold text-primary ml-1.5">Gửi lại mã OTP</Text>
                </TouchableOpacity>
              ) : (
                <Text className="text-xs text-textSecondary font-medium">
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
