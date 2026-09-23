// Màn hình gửi yêu cầu đặt lại mật khẩu cho học viên trên ứng dụng di động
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
import { KeyRound, Mail, AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { theme } from '@/styles/theme'

export default function ForgotPasswordScreen() {
  const router = useRouter()
  const { forgotPassword, isLoading, error, clearError } = useAuthStore()

  const [email, setEmail] = useState('')
  const [isSent, setIsSent] = useState(false)
  const [clientError, setClientError] = useState<string | null>(null)

  const handleSend = async () => {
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
            onPress={() => router.back()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <ArrowLeft size={22} color={theme.colors.textPrimary} />
            <Text style={styles.backButtonText}>Quay lại</Text>
          </TouchableOpacity>

          <View style={styles.formContainer}>
            <View style={styles.iconCircle}>
              <KeyRound size={36} color={theme.colors.primary} />
            </View>

            <Text style={styles.formTitle}>Quên mật khẩu?</Text>
            <Text style={styles.formSubtitle}>
              Nhập email tài khoản của bạn để nhận hướng dẫn và mã đặt lại mật khẩu mới
            </Text>

            {activeError && (
              <View style={styles.errorBox}>
                <AlertCircle size={18} color={theme.colors.error} />
                <Text style={styles.errorText}>{activeError}</Text>
              </View>
            )}

            {isSent ? (
              <View style={styles.successBox}>
                <CheckCircle2 size={24} color={theme.colors.success} style={{ marginBottom: 6 }} />
                <Text style={styles.successTitle}>Đã gửi hướng dẫn!</Text>
                <Text style={styles.successMessage}>
                  Vui lòng kiểm tra hộp thư email của bạn để thực hiện các bước đặt lại mật khẩu.
                </Text>
                <TouchableOpacity
                  style={styles.returnButton}
                  onPress={() => router.replace('/(auth)/login')}
                >
                  <Text style={styles.returnButtonText}>Quay lại trang Đăng nhập</Text>
                </TouchableOpacity>
              </View>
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
                  onPress={handleSend}
                  disabled={isLoading}
                  activeOpacity={0.8}
                >
                  {isLoading ? (
                    <ActivityIndicator color={theme.colors.primaryForeground} />
                  ) : (
                    <Text style={styles.submitButtonText}>Gửi yêu cầu đặt lại</Text>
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
    paddingHorizontal: 8,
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
    alignItems: 'center',
    backgroundColor: theme.colors.successSoft,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    marginTop: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.success,
  },
  successTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.success,
    marginBottom: 4,
  },
  successMessage: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: theme.spacing.md,
  },
  returnButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 10,
  },
  returnButtonText: {
    color: theme.colors.primaryForeground,
    fontSize: 13,
    fontWeight: '600',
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
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceSubtle,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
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
    height: '100%',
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
})
