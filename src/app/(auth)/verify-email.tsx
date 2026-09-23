// Màn hình xác thực tài khoản học viên qua liên kết token gửi về email
import { useState, useEffect } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native'
import { useRouter, useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react-native'
import { authService } from '@/features/auth/services/auth.service'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { theme } from '@/styles/theme'

export default function VerifyEmailScreen() {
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
        setErrorMessage('Liên kết xác thực không hợp lệ hoặc thiếu thông tin')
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
        setErrorMessage(err instanceof Error ? err.message : 'Mã xác thực đã hết hạn hoặc không hợp lệ')
      }
    }

    executeVerify()

    return () => {
      isMounted = false
    }
  }, [token, email, setUser])

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {status === 'LOADING' && (
          <View style={styles.card}>
            <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginBottom: theme.spacing.md }} />
            <Text style={styles.title}>Đang kích hoạt tài khoản...</Text>
            <Text style={styles.subtitle}>Vui lòng chờ trong giây lát trong khi hệ thống xác thực email của bạn.</Text>
          </View>
        )}

        {status === 'SUCCESS' && (
          <View style={styles.card}>
            <View style={[styles.iconCircle, { backgroundColor: theme.colors.successSoft }]}>
              <CheckCircle2 size={36} color={theme.colors.success} />
            </View>
            <Text style={styles.title}>Kích hoạt thành công!</Text>
            <Text style={styles.subtitle}>Email của bạn đã được xác nhận. Tài khoản LingoSphere đã sẵn sàng sử dụng.</Text>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => router.replace('/(tabs)')}
              activeOpacity={0.8}
            >
              <Text style={styles.buttonText}>Bắt đầu học ngay</Text>
              <ArrowRight size={18} color="#ffffff" style={{ marginLeft: 6 }} />
            </TouchableOpacity>
          </View>
        )}

        {status === 'ERROR' && (
          <View style={styles.card}>
            <View style={[styles.iconCircle, { backgroundColor: theme.colors.errorSoft }]}>
              <AlertCircle size={36} color={theme.colors.error} />
            </View>
            <Text style={styles.title}>Kích hoạt không thành công</Text>
            <Text style={styles.errorText}>{errorMessage || 'Đã có lỗi xảy ra'}</Text>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => router.replace('/(auth)/login')}
              activeOpacity={0.8}
            >
              <Text style={styles.buttonText}>Về trang đăng nhập</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: '100%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: theme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.xs,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: theme.spacing.lg,
  },
  errorText: {
    fontSize: 13,
    color: theme.colors.error,
    textAlign: 'center',
    marginBottom: theme.spacing.lg,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    height: 48,
    width: '100%',
  },
  buttonText: {
    color: theme.colors.primaryForeground,
    fontSize: 15,
    fontWeight: '600',
  },
})
