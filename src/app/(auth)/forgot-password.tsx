import { isValidEmail } from '@/features/auth/lib/validation'
// Màn hình gửi yêu cầu và đặt lại mật khẩu mới cho học viên trên ứng dụng di động
import { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { KeyRound, Mail, Lock, Eye, EyeOff, AlertCircle, ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { AuthInput } from '@/features/auth/components/auth.input'
import { AuthBackground } from '@/features/auth/components/auth.background'
import { theme } from '@/styles/theme'

export default function ForgotPasswordScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const { forgotPassword, resetPassword, isLoading, error, clearError } = useAuthStore()

  const [email, setEmail] = useState('')
  const [isSent, setIsSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isResetSuccess, setIsResetSuccess] = useState(false)
  const [clientError, setClientError] = useState<string | null>(null)

  const handleSendOtp = async () => {
    setClientError(null)
    clearError()

    if (!email.trim()) {
      setClientError(t('auth.enterEmailValidation'))
      return
    }
    if (!isValidEmail(email)) {
      setClientError(t('auth.invalidEmailFormat'))
      return
    }

    try {
      await forgotPassword({ email: email.trim().toLowerCase() })
      setIsSent(true)
    } catch {}
  }

  const handleResetPassword = async () => {
    setClientError(null)
    clearError()

    if (!otp.trim() || otp.trim().length < 6) {
      setClientError(t('auth.enterOtpValidation'))
      return
    }
    if (!newPassword || newPassword.length < 6) {
      setClientError(t('auth.passwordMinLength'))
      return
    }
    if (newPassword !== confirmPassword) {
      setClientError(t('auth.confirmPasswordMismatch'))
      return
    }

    try {
      await resetPassword({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        new_password: newPassword,
      })
      setIsResetSuccess(true)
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
            onPress={() => {
              if (isSent && !isResetSuccess) {
                setIsSent(false)
              } else {
                router.back()
              }
            }}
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
              {isResetSuccess ? (
                <CheckCircle2 size={36} color={theme.colors.primary} />
              ) : isSent ? (
                <ShieldCheck size={36} color={theme.colors.primary} />
              ) : (
                <KeyRound size={36} color={theme.colors.primary} />
              )}
            </View>

            <Text className="text-xl font-black text-textPrimary mb-1.5 text-center">
              {isResetSuccess
                ? t('auth.resetPasswordSuccess')
                : isSent
                  ? t('auth.resetOtpHeader')
                  : t('auth.forgotPasswordTitle')}
            </Text>
            <Text className="text-xs text-textSecondary text-center leading-relaxed mb-6 max-w-[280px]">
              {isResetSuccess
                ? t('auth.resetPasswordSuccessDesc')
                : isSent
                  ? t('auth.resetOtpSentDesc', { email })
                  : t('auth.forgotPasswordDesc')}
            </Text>

            {activeError && (
              <View className="flex-row items-center bg-error/10 border border-error/20 rounded-2xl px-4 py-3 mb-4 w-full">
                <AlertCircle size={18} color={theme.colors.error} />
                <Text className="text-error text-xs font-medium ml-2.5 flex-1">{activeError}</Text>
              </View>
            )}

            {isResetSuccess ? (
              <TouchableOpacity
                className="w-full bg-primary rounded-2xl h-14 items-center justify-center mt-2 shadow-md active:scale-95"
                onPress={() => router.replace('/(auth)/login')}
                activeOpacity={0.8}
              >
                <Text className="text-white text-base font-bold">{t('auth.login')}</Text>
              </TouchableOpacity>
            ) : isSent ? (
              <>
                <AuthInput
                  containerClassName="w-full mb-3.5"
                  label={t('auth.otpCode')}
                  renderIcon={(color) => <ShieldCheck size={20} color={color} />}
                  placeholder="123456"
                  keyboardType="number-pad"
                  maxLength={6}
                  value={otp}
                  onChangeText={(val) => {
                    setOtp(val)
                    if (activeError) setClientError(null)
                  }}
                />

                <AuthInput
                  containerClassName="w-full mb-3.5"
                  label={t('auth.newPassword')}
                  renderIcon={(color) => <Lock size={20} color={color} />}
                  placeholder={t('auth.passwordPlaceholder')}
                  secureTextEntry={!showPassword}
                  value={newPassword}
                  onChangeText={(val) => {
                    setNewPassword(val)
                    if (activeError) setClientError(null)
                  }}
                  rightElement={
                    <TouchableOpacity
                      className="p-1.5"
                      onPress={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff size={19} color={theme.colors.textTertiary} />
                      ) : (
                        <Eye size={19} color={theme.colors.textTertiary} />
                      )}
                    </TouchableOpacity>
                  }
                />

                <AuthInput
                  containerClassName="w-full mb-4"
                  label={t('auth.confirmPassword')}
                  renderIcon={(color) => <Lock size={20} color={color} />}
                  placeholder={t('auth.confirmPasswordPlaceholder')}
                  secureTextEntry={!showConfirmPassword}
                  value={confirmPassword}
                  onChangeText={(val) => {
                    setConfirmPassword(val)
                    if (activeError) setClientError(null)
                  }}
                  rightElement={
                    <TouchableOpacity
                      className="p-1.5"
                      onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={19} color={theme.colors.textTertiary} />
                      ) : (
                        <Eye size={19} color={theme.colors.textTertiary} />
                      )}
                    </TouchableOpacity>
                  }
                />

                <TouchableOpacity
                  className={`w-full bg-primary rounded-2xl h-14 items-center justify-center mt-2 shadow-md active:scale-95 ${
                    isLoading ? 'opacity-60' : ''
                  }`}
                  onPress={handleResetPassword}
                  disabled={isLoading}
                  activeOpacity={0.8}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text className="text-white text-base font-bold">{t('auth.confirmChangePassword')}</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  className="mt-4 py-1.5"
                  onPress={handleSendOtp}
                  disabled={isLoading}
                >
                  <Text className="text-primary text-xs font-bold">{t('auth.didNotReceiveResend')}</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <AuthInput
                  containerClassName="w-full mb-4"
                  label={t('auth.email')}
                  renderIcon={(color) => <Mail size={20} color={color} />}
                  placeholder={t('auth.emailPlaceholder')}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={email}
                  onChangeText={(val) => {
                    setEmail(val)
                    if (activeError) setClientError(null)
                  }}
                />

                <TouchableOpacity
                  className={`w-full bg-primary rounded-2xl h-14 items-center justify-center mt-2 shadow-md active:scale-95 ${
                    isLoading ? 'opacity-60' : ''
                  }`}
                  onPress={handleSendOtp}
                  disabled={isLoading}
                  activeOpacity={0.8}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text className="text-white text-base font-bold">{t('auth.sendOtpButton')}</Text>
                  )}
                </TouchableOpacity>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
