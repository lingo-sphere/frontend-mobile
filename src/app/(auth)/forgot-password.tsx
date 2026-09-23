// Màn hình gửi yêu cầu và đặt lại mật khẩu mới cho học viên trên ứng dụng di động
import { useState } from 'react'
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
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { KeyRound, Mail, Lock, Eye, EyeOff, AlertCircle, ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { theme } from '@/styles/theme'

export default function ForgotPasswordScreen() {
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
      setClientError('Vui lòng nhập địa chỉ email của bạn')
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
      setClientError('Vui lòng nhập mã xác thực OTP 6 số')
      return
    }
    if (!newPassword || newPassword.length < 6) {
      setClientError('Mật khẩu mới phải có ít nhất 6 ký tự')
      return
    }
    if (newPassword !== confirmPassword) {
      setClientError('Mật khẩu xác nhận không trùng khớp')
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
            onPress={() => {
              if (isSent && !isResetSuccess) {
                setIsSent(false)
              } else {
                router.back()
              }
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <ArrowLeft size={22} color={theme.colors.textPrimary} />
            <Text className="text-sm font-semibold text-textPrimary ml-1.5">Quay lại</Text>
          </TouchableOpacity>

          <View className="bg-surface rounded-2xl p-6 border border-border items-center">
            <View className="w-[68px] h-[68px] rounded-full bg-primarySoft items-center justify-center mb-4">
              {isResetSuccess ? (
                <CheckCircle2 size={36} color={theme.colors.success} />
              ) : isSent ? (
                <ShieldCheck size={36} color={theme.colors.primary} />
              ) : (
                <KeyRound size={36} color={theme.colors.primary} />
              )}
            </View>

            <Text className="text-xl font-bold text-textPrimary mb-1 text-center">
              {isResetSuccess
                ? 'Đặt lại thành công!'
                : isSent
                  ? 'Nhập mã xác thực & mật khẩu mới'
                  : 'Quên mật khẩu?'}
            </Text>
            <Text className="text-[13px] text-textSecondary text-center leading-[18px] mb-6">
              {isResetSuccess
                ? 'Mật khẩu tài khoản của bạn đã được cập nhật thành công. Hãy đăng nhập lại.'
                : isSent
                  ? `Mã xác thực gồm 6 số đã được gửi tới ${email}. Vui lòng kiểm tra và thiết lập mật khẩu mới.`
                  : 'Nhập email tài khoản của bạn để nhận mã xác thực đặt lại mật khẩu mới.'}
            </Text>

            {activeError && (
              <View className="flex-row items-center bg-errorSoft border border-error rounded-md px-4 py-2 mb-4 w-full">
                <AlertCircle size={18} color={theme.colors.error} />
                <Text className="text-error text-[13px] ml-2 flex-1">{activeError}</Text>
              </View>
            )}

            {isResetSuccess ? (
              <TouchableOpacity
                className="w-full bg-primary rounded-lg h-12 items-center justify-center mt-2"
                onPress={() => router.replace('/(auth)/login')}
                activeOpacity={0.8}
              >
                <Text className="text-primaryForeground text-[15px] font-semibold">Đăng nhập ngay</Text>
              </TouchableOpacity>
            ) : isSent ? (
              <>
                <View className="w-full mb-4">
                  <Text className="text-[13px] font-semibold text-textPrimary mb-1.5">Mã xác thực OTP (6 chữ số)</Text>
                  <View className="flex-row items-center bg-surfaceSubtle border border-border rounded-lg px-4 h-12">
                    <ShieldCheck size={20} color={theme.colors.textTertiary} className="mr-2.5" />
                    <TextInput
                      className="flex-1 text-sm text-textPrimary"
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
                </View>

                <View className="w-full mb-4">
                  <Text className="text-[13px] font-semibold text-textPrimary mb-1.5">Mật khẩu mới</Text>
                  <View className="flex-row items-center bg-surfaceSubtle border border-border rounded-lg px-4 h-12">
                    <Lock size={20} color={theme.colors.textTertiary} className="mr-2.5" />
                    <TextInput
                      className="flex-1 text-sm text-textPrimary"
                      placeholder="Ít nhất 6 ký tự"
                      placeholderTextColor={theme.colors.textDisabled}
                      secureTextEntry={!showPassword}
                      value={newPassword}
                      onChangeText={(val) => {
                        setNewPassword(val)
                        if (activeError) setClientError(null)
                      }}
                    />
                    <TouchableOpacity
                      className="p-1.5"
                      onPress={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff size={20} color={theme.colors.textTertiary} />
                      ) : (
                        <Eye size={20} color={theme.colors.textTertiary} />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                <View className="w-full mb-4">
                  <Text className="text-[13px] font-semibold text-textPrimary mb-1.5">Xác nhận mật khẩu mới</Text>
                  <View className="flex-row items-center bg-surfaceSubtle border border-border rounded-lg px-4 h-12">
                    <Lock size={20} color={theme.colors.textTertiary} className="mr-2.5" />
                    <TextInput
                      className="flex-1 text-sm text-textPrimary"
                      placeholder="Nhập lại mật khẩu mới"
                      placeholderTextColor={theme.colors.textDisabled}
                      secureTextEntry={!showConfirmPassword}
                      value={confirmPassword}
                      onChangeText={(val) => {
                        setConfirmPassword(val)
                        if (activeError) setClientError(null)
                      }}
                    />
                    <TouchableOpacity
                      className="p-1.5"
                      onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={20} color={theme.colors.textTertiary} />
                      ) : (
                        <Eye size={20} color={theme.colors.textTertiary} />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity
                  className={`w-full bg-primary rounded-lg h-12 items-center justify-center mt-2 ${
                    isLoading ? 'opacity-60' : ''
                  }`}
                  onPress={handleResetPassword}
                  disabled={isLoading}
                  activeOpacity={0.8}
                >
                  {isLoading ? (
                    <ActivityIndicator color={theme.colors.primaryForeground} />
                  ) : (
                    <Text className="text-primaryForeground text-[15px] font-semibold">Xác nhận đổi mật khẩu</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  className="mt-4 py-1"
                  onPress={handleSendOtp}
                  disabled={isLoading}
                >
                  <Text className="text-primary text-[13px] font-semibold">Chưa nhận được mã? Gửi lại OTP</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View className="w-full mb-4">
                  <Text className="text-[13px] font-semibold text-textPrimary mb-1.5">Địa chỉ Email</Text>
                  <View className="flex-row items-center bg-surfaceSubtle border border-border rounded-lg px-4 h-12">
                    <Mail size={20} color={theme.colors.textTertiary} className="mr-2.5" />
                    <TextInput
                      className="flex-1 text-sm text-textPrimary"
                      placeholder="name@example.com"
                      placeholderTextColor={theme.colors.textDisabled}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      value={email}
                      onChangeText={(val) => {
                        setEmail(val)
                        if (activeError) setClientError(null)
                      }}
                    />
                  </View>
                </View>

                <TouchableOpacity
                  className={`w-full bg-primary rounded-lg h-12 items-center justify-center mt-2 ${
                    isLoading ? 'opacity-60' : ''
                  }`}
                  onPress={handleSendOtp}
                  disabled={isLoading}
                  activeOpacity={0.8}
                >
                  {isLoading ? (
                    <ActivityIndicator color={theme.colors.primaryForeground} />
                  ) : (
                    <Text className="text-primaryForeground text-[15px] font-semibold">Gửi mã OTP xác thực</Text>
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
