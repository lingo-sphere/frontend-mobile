// Màn hình khởi đầu ứng dụng điều phối người dùng giữa luồng xác thực và bảng điều khiển học tập
import { useEffect } from 'react'
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Sparkles, ArrowRight, BookOpen, Flame, Award } from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { theme } from '@/styles/theme'

export default function IndexScreen() {
  const router = useRouter()
  const { isAuthenticated, isLoading } = useAuthStore()

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace('/(tabs)')
    }
  }, [isAuthenticated, isLoading, router])

  if (isLoading) {
    return (
      <View className="flex-1 justify-center items-center bg-background">
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 px-6 py-6 justify-between">
        <View className="items-center mt-6">
          <View className="w-20 h-20 rounded-3xl bg-surface border border-border items-center justify-center mb-4 shadow-sm">
            <Sparkles size={42} color={theme.colors.primary} />
          </View>
          <Text className="text-3xl font-black text-textPrimary tracking-tight">LingoSphere</Text>
          <Text className="text-xs text-textSecondary text-center mt-2 leading-5 px-4 font-medium">
            Hệ sinh thái luyện thi TOEIC & nâng cao 4 kỹ năng tiếng Anh cá nhân hóa cùng Gia sư AI
          </Text>
        </View>

        <View className="my-6 gap-3">
          <View className="flex-row items-center bg-surface p-4 rounded-3xl border border-border shadow-xs">
            <View className="w-12 h-12 rounded-2xl items-center justify-center mr-3.5 bg-primarySoft">
              <BookOpen size={22} color={theme.colors.primary} />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-extrabold text-textPrimary">Đề thi TOEIC chuẩn ETS</Text>
              <Text className="text-xs text-textSecondary mt-0.5 leading-4">7 Parts kèm bảng điểm 990 & lời giải chi tiết</Text>
            </View>
          </View>

          <View className="flex-row items-center bg-surface p-4 rounded-3xl border border-border shadow-xs">
            <View className="w-12 h-12 rounded-2xl items-center justify-center mr-3.5 bg-streakSoft">
              <Flame size={22} color={theme.colors.streak} />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-extrabold text-textPrimary">Thẻ từ vựng SRS thông minh</Text>
              <Text className="text-xs text-textSecondary mt-0.5 leading-4">Thuật toán lặp lại ngắt quãng ghi nhớ dài lâu</Text>
            </View>
          </View>

          <View className="flex-row items-center bg-surface p-4 rounded-3xl border border-border shadow-xs">
            <View className="w-12 h-12 rounded-2xl items-center justify-center mr-3.5 bg-aiSoft">
              <Award size={22} color={theme.colors.ai} />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-extrabold text-textPrimary">Luyện Nói & Viết cùng AI</Text>
              <Text className="text-xs text-textSecondary mt-0.5 leading-4">Chấm phát âm và phát hiện lỗi ngữ pháp tức thì</Text>
            </View>
          </View>
        </View>

        <View className="mb-2">
          <TouchableOpacity
            className="bg-primary rounded-2xl flex-row items-center justify-center mb-3 shadow-sm active:scale-95"
            style={{ height: 56 }}
            onPress={() => router.push('/(auth)/register')}
            activeOpacity={0.85}
          >
            <Text className="text-primaryForeground text-base font-extrabold mr-2">Bắt đầu học ngay</Text>
            <ArrowRight size={18} color={theme.colors.primaryForeground} />
          </TouchableOpacity>

          <TouchableOpacity
            className="rounded-2xl items-center justify-center bg-surface border border-border shadow-xs active:scale-95"
            style={{ height: 56 }}
            onPress={() => router.push('/(auth)/login')}
            activeOpacity={0.8}
          >
            <Text className="text-textPrimary text-sm font-bold">Đã có tài khoản? Đăng nhập</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  )
}
