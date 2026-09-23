// Màn hình gửi yêu cầu và đặt lại mật khẩu mới cho học viên trên ứng dụng di động
import { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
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
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity
            style={styles.backButton}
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
            <Text style={styles.backButtonText}>Quay lại</Text>
          </TouchableOpacity>

          <View style={styles.formContainer}>
            <View style={styles.iconCircle}>
              {isResetSuccess ? (
                <CheckCircle2 size={36} color={theme.colors.success} />
              ) : isSent ? (
                <ShieldCheck size={36} color={theme.colors.primary} />
              ) : (
                <KeyRound size={36} color={theme.colors.primary} />
              )}
            </View>

            <Text style={styles.formTitle}>
              {isResetSuccess
                ? 'Đặt lại thành công!'
                : isSent
                  ? 'Nhập mã xác thực & mật khẩu mới'
                  : 'Quên mật khẩu?'}
            </Text>
            <Text style={styles.formSubtitle}>
              {isResetSuccess
                ? 'Mật khẩu tài khoản của bạn đã được cập nhật thành công. Hãy đăng nhập lại.'
                : isSent
                  ? `Mã xác thực gồm 6 số đã được gửi tới ${email}. Vui lòng kiểm tra và thiết lập mật khẩu mới.`
                  : 'Nhập email tài khoản của bạn để nhận mã xác thực đặt lại mật khẩu mới.'}
            </Text>

            {activeError && (
              <View style={styles.errorBox}>
                <AlertCircle size={18} color={theme.colors.error} />
                <Text style={styles.errorText}>{activeError}</Text>
              </View>
            )}

            {isResetSuccess ? (
              <TouchableOpacity
                style={styles.submitButton}
                onPress={() => router.replace('/(auth)/login')}
                activeOpacity={0.8}
              >
                <Text style={styles.submitButtonText}>Đăng nhập ngay</Text>
              </TouchableOpacity>
            ) : isSent ? (
              <>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Mã xác thực OTP (6 chữ số)</Text>
                  <View style={styles.inputWrapper}>
                    <ShieldCheck size={20} color={theme.colors.textTertiary} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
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

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Mật khẩu mới</Text>
                  <View style={styles.inputWrapper}>
                    <Lock size={20} color={theme.colors.textTertiary} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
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
                      style={styles.eyeButton}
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

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Xác nhận mật khẩu mới</Text>
                  <View style={styles.inputWrapper}>
                    <Lock size={20} color={theme.colors.textTertiary} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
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
                      style={styles.eyeButton}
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
                  style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
                  onPress={handleResetPassword}
                  disabled={isLoading}
                  activeOpacity={0.8}
                >
                  {isLoading ? (
                    <ActivityIndicator color={theme.colors.primaryForeground} />
                  ) : (
                    <Text style={styles.submitButtonText}>Xác nhận đổi mật khẩu</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.resendLink}
                  onPress={handleSendOtp}
                  disabled={isLoading}
                >
                  <Text style={styles.resendLinkText}>Chưa nhận được mã? Gửi lại OTP</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Địa chỉ Email</Text>
                  <View style={styles.inputWrapper}>
                    <Mail size={20} color={theme.colors.textTertiary} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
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
                  style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
                  onPress={handleSendOtp}
                  disabled={isLoading}
                  activeOpacity={0.8}
                >
                  {isLoading ? (
                    <ActivityIndicator color={theme.colors.primaryForeground} />
                  ) : (
                    <Text style={styles.submitButtonText}>Gửi mã OTP xác thực</Text>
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

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginLeft: 6,
  },
  formContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  formTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.xs,
    textAlign: 'center',
  },
  formSubtitle: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: theme.spacing.lg,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.errorSoft,
    borderWidth: 1,
    borderColor: theme.colors.error,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    width: '100%',
  },
  errorText: {
    color: theme.colors.error,
    fontSize: 13,
    marginLeft: 8,
    flex: 1,
  },
  inputGroup: {
    width: '100%',
    marginBottom: theme.spacing.md,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    height: 48,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.textPrimary,
  },
  eyeButton: {
    padding: 6,
  },
  submitButton: {
    width: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: theme.spacing.sm,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: theme.colors.primaryForeground,
    fontSize: 15,
    fontWeight: '600',
  },
  resendLink: {
    marginTop: theme.spacing.md,
    paddingVertical: 4,
  },
  resendLinkText: {
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
})
