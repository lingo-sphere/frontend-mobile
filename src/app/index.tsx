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
      <View className="flex-1 px-6 py-8 justify-between">
        <View className="items-center mt-4">
          <View className="w-[76px] h-[76px] rounded-2xl bg-surface border border-border items-center justify-center mb-4">
            <Sparkles size={40} color={theme.colors.primary} />
          </View>
          <Text className="text-[30px] font-extrabold text-textPrimary tracking-tight">LingoSphere</Text>
          <Text className="text-sm text-textSecondary text-center mt-2 leading-5 px-4">
            Hệ sinh thái luyện thi TOEIC & nâng cao 4 kỹ năng tiếng Anh cá nhân hóa với Gia sư AI
          </Text>
        </View>

        <View className="my-6">
          <View className="flex-row items-center bg-surface p-4 rounded-xl border border-border mb-3">
            <View className="w-11 h-11 rounded-lg items-center justify-center mr-4 bg-primarySoft">
              <BookOpen size={20} color={theme.colors.primary} />
            </View>
            <View className="flex-1">
              <Text className="text-[15px] font-bold text-textPrimary">Đề thi TOEIC chuẩn ETS</Text>
              <Text className="text-xs text-textSecondary mt-0.5 leading-4">7 Parts đầy đủ kèm bảng điểm 990 & giải thích chi tiết</Text>
            </View>
          </View>

          <View className="flex-row items-center bg-surface p-4 rounded-xl border border-border mb-3">
            <View className="w-11 h-11 rounded-lg items-center justify-center mr-4 bg-streakSoft">
              <Flame size={20} color={theme.colors.streak} />
            </View>
            <View className="flex-1">
              <Text className="text-[15px] font-bold text-textPrimary">Thẻ từ vựng SRS thông minh</Text>
              <Text className="text-xs text-textSecondary mt-0.5 leading-4">Thuật toán lặp lại ngắt quãng giúp nhớ từ vựng dài lâu</Text>
            </View>
          </View>

          <View className="flex-row items-center bg-surface p-4 rounded-xl border border-border mb-3">
            <View className="w-11 h-11 rounded-lg items-center justify-center mr-4 bg-aiSoft">
              <Award size={20} color={theme.colors.ai} />
            </View>
            <View className="flex-1">
              <Text className="text-[15px] font-bold text-textPrimary">Luyện Nói & Viết cùng AI</Text>
              <Text className="text-xs text-textSecondary mt-0.5 leading-4">Chấm phát âm và gợi ý sửa lỗi ngữ pháp tức thì</Text>
            </View>
          </View>
        </View>

        <View className="mb-3">
          <TouchableOpacity
            className="bg-primary h-[50px] rounded-lg flex-row items-center justify-center mb-3"
            onPress={() => router.push('/(auth)/register')}
            activeOpacity={0.85}
          >
            <Text className="text-primaryForeground text-[15px] font-bold mr-2">Bắt đầu học ngay</Text>
            <ArrowRight size={18} color={theme.colors.primaryForeground} />
          </TouchableOpacity>

          <TouchableOpacity
            className="h-[46px] rounded-lg items-center justify-center bg-surfaceSubtle border border-border"
            onPress={() => router.push('/(auth)/login')}
            activeOpacity={0.8}
          >
            <Text className="text-textPrimary text-sm font-semibold">Đã có tài khoản? Đăng nhập</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  )
}
