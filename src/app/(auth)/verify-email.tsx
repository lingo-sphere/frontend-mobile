// Màn hình xác thực tài khoản học viên qua liên kết token gửi về email
import { useState, useEffect } from 'react'
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native'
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
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 px-6 justify-center items-center">
        {status === 'LOADING' && (
          <View className="w-full bg-surface rounded-2xl p-8 border border-border items-center">
            <ActivityIndicator size="large" color={theme.colors.primary} className="mb-4" />
            <Text className="text-xl font-bold text-textPrimary mb-1 text-center">Đang kích hoạt tài khoản...</Text>
            <Text className="text-[13px] text-textSecondary text-center leading-[18px] mb-6">Vui lòng chờ trong giây lát trong khi hệ thống xác thực email của bạn.</Text>
          </View>
        )}

        {status === 'SUCCESS' && (
          <View className="w-full bg-surface rounded-2xl p-8 border border-border items-center">
            <View className="w-[68px] h-[68px] rounded-full items-center justify-center mb-4 bg-successSoft">
              <CheckCircle2 size={36} color={theme.colors.success} />
            </View>
            <Text className="text-xl font-bold text-textPrimary mb-1 text-center">Kích hoạt thành công!</Text>
            <Text className="text-[13px] text-textSecondary text-center leading-[18px] mb-6">Email của bạn đã được xác nhận. Tài khoản LingoSphere đã sẵn sàng sử dụng.</Text>
            <TouchableOpacity
              className="flex-row items-center justify-center bg-primary rounded-lg h-12 w-full"
              onPress={() => router.replace('/(tabs)')}
              activeOpacity={0.8}
            >
              <Text className="text-primaryForeground text-[15px] font-semibold">Bắt đầu học ngay</Text>
              <ArrowRight size={18} color="#ffffff" style={{ marginLeft: 6 }} />
            </TouchableOpacity>
          </View>
        )}

        {status === 'ERROR' && (
          <View className="w-full bg-surface rounded-2xl p-8 border border-border items-center">
            <View className="w-[68px] h-[68px] rounded-full items-center justify-center mb-4 bg-errorSoft">
              <AlertCircle size={36} color={theme.colors.error} />
            </View>
            <Text className="text-xl font-bold text-textPrimary mb-1 text-center">Kích hoạt không thành công</Text>
            <Text className="text-[13px] text-error text-center mb-6">{errorMessage || 'Đã có lỗi xảy ra'}</Text>
            <TouchableOpacity
              className="flex-row items-center justify-center bg-primary rounded-lg h-12 w-full"
              onPress={() => router.replace('/(auth)/login')}
              activeOpacity={0.8}
            >
              <Text className="text-primaryForeground text-[15px] font-semibold">Về trang đăng nhập</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </SafeAreaView>
  )
}
