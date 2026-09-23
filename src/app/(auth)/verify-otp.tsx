// Màn hình xác thực mã OTP kích hoạt tài khoản học viên qua email trên ứng dụng di động
import { useState, useEffect } from 'react'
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
            onPress={() => router.replace('/(auth)/login')}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <ArrowLeft size={22} color={theme.colors.textPrimary} />
            <Text style={styles.backButtonText}>Quay lại Đăng nhập</Text>
          </TouchableOpacity>

          <View style={styles.formContainer}>
            <View style={styles.iconCircle}>
              <ShieldCheck size={36} color={theme.colors.primary} />
            </View>

            <Text style={styles.formTitle}>Xác thực mã OTP</Text>
            <Text style={styles.formSubtitle}>
              Mã xác nhận gồm 6 chữ số đã được gửi tới địa chỉ email của bạn
            </Text>

            {targetEmail ? (
              <View style={styles.emailBadge}>
                <Mail size={16} color={theme.colors.primary} />
                <Text style={styles.emailBadgeText}>{targetEmail}</Text>
              </View>
            ) : null}

            {activeError && (
              <View style={styles.errorBox}>
                <AlertCircle size={18} color={theme.colors.error} />
                <Text style={styles.errorText}>{activeError}</Text>
              </View>
            )}

            {resendSuccess && (
              <View style={styles.successBox}>
                <CheckCircle2 size={18} color={theme.colors.success} />
                <Text style={styles.successText}>Đã gửi lại mã OTP thành công!</Text>
              </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Mã xác nhận 6 chữ số</Text>
              <TextInput
                style={styles.otpInput}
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
              style={[styles.submitButton, (isLoading || otp.length < 6) && styles.submitButtonDisabled]}
              onPress={handleVerify}
              disabled={isLoading || otp.length < 6}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator color={theme.colors.primaryForeground} />
              ) : (
                <Text style={styles.submitButtonText}>Xác nhận & Kích hoạt</Text>
              )}
            </TouchableOpacity>

            <View style={styles.resendContainer}>
              {canResend ? (
                <TouchableOpacity
                  style={styles.resendButton}
                  onPress={handleResend}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <RefreshCw size={16} color={theme.colors.primary} />
                  <Text style={styles.resendButtonText}>Gửi lại mã OTP</Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.countdownText}>
                  Gửi lại mã sau <Text style={styles.countdownHighlight}>{countdown}s</Text>
                </Text>
              )}
            </View>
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
    fontSize: 22,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    textAlign: 'center',
  },
  formSubtitle: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: theme.spacing.md,
    lineHeight: 18,
  },
  emailBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceSubtle,
    borderRadius: theme.radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: theme.spacing.md,
  },
  emailBadgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.primary,
    marginLeft: 6,
  },
  errorBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.errorSoft,
    borderRadius: theme.radius.sm,
    padding: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.error,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.error,
    marginLeft: 8,
  },
  successBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.successSoft,
    borderRadius: theme.radius.sm,
    padding: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.success,
  },
  successText: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.success,
    marginLeft: 8,
  },
  inputGroup: {
    width: '100%',
    marginBottom: theme.spacing.md,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginBottom: 6,
    textAlign: 'center',
  },
  otpInput: {
    width: '100%',
    height: 52,
    backgroundColor: theme.colors.surfaceSubtle,
    borderRadius: theme.radius.md,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    fontSize: 24,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    textAlign: 'center',
    letterSpacing: 8,
  },
  submitButton: {
    width: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: theme.spacing.xs,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: theme.colors.primaryForeground,
    fontSize: 15,
    fontWeight: '600',
  },
  resendContainer: {
    marginTop: theme.spacing.lg,
  },
  resendButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  resendButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.primary,
    marginLeft: 6,
  },
  countdownText: {
    fontSize: 13,
    color: theme.colors.textTertiary,
  },
  countdownHighlight: {
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
})
