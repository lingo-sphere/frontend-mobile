// Màn hình tổng quan trang chủ hiển thị chuỗi streak, điểm XP và tiến độ học tập của học viên
import { useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  Flame,
  Zap,
  Award,
  Sparkles,
  BookOpen,
  Layers,
  ShieldCheck,
  ChevronRight,
  Crown,
  FileText,
  Bell,
  ShoppingCart,
  TrendingUp,
  Compass,
  FileEdit,
  Languages,
  MessageCircle,
} from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useAllCoursesQuery } from '@/features/courses/hooks/use.courses.query'
import { useLeaderboardQuery } from '@/features/leaderboard/hooks/use.leaderboard.query'
import { userService } from '@/features/user/services/user.service'
import { theme } from '@/styles/theme'

export default function DashboardScreen() {
  const router = useRouter()
  const { user, checkAuth } = useAuthStore()

  const { data: courses = [], isLoading: coursesLoading, refetch: refetchCourses } = useAllCoursesQuery({ limit: 4 })
  const { data: leaderboard = [], isLoading: lbLoading, refetch: refetchLb } = useLeaderboardQuery('weekly')

  const [refreshing, setRefreshing] = useState(false)
  const [freezeLoading, setFreezeLoading] = useState(false)
  const [freezeSuccess, setFreezeSuccess] = useState<string | null>(null)

  const onRefresh = async () => {
    setRefreshing(true)
    await Promise.all([checkAuth(), refetchCourses(), refetchLb()])
    setRefreshing(false)
  }

  const handleStreakFreeze = async () => {
    setFreezeLoading(true)
    try {
      await userService.useStreakFreeze()
      setFreezeSuccess('Đã kích hoạt bảo vệ chuỗi ngày học thành công!')
      await checkAuth()
    } catch {
      setFreezeSuccess('Không thể kích hoạt bảo vệ chuỗi lúc này')
    } finally {
      setFreezeLoading(false)
    }
  }

  const streakCount = user?.streak_count ?? 0
  const xpCount = user?.xp ?? 0
  const isPremium = Boolean(user?.is_premium)

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView
        contentContainerClassName="px-6 pt-4 pb-12"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
        }
      >
        <View className="flex-row justify-between items-center mb-6">
          <View className="flex-1">
            <Text className="text-[13px] text-textSecondary">Hôm nay bạn muốn học gì?</Text>
            <Text className="text-[22px] font-bold text-textPrimary tracking-tight">
              {user?.full_name ? `Chào, ${user.full_name}` : 'Chào mừng bạn'}
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={() => router.push('/community')}
              className="w-[38px] h-[38px] rounded-full bg-card border border-border items-center justify-center"
              activeOpacity={0.7}
            >
              <MessageCircle size={20} color={theme.colors.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/notifications')}
              className="w-[38px] h-[38px] rounded-full bg-card border border-border items-center justify-center"
              activeOpacity={0.7}
            >
              <Bell size={20} color={theme.colors.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/cart')}
              className="w-[38px] h-[38px] rounded-full bg-card border border-border items-center justify-center"
              activeOpacity={0.7}
            >
              <ShoppingCart size={20} color={theme.colors.textPrimary} />
            </TouchableOpacity>
            {isPremium && (
              <View className="flex-row items-center bg-[#eab308] px-2.5 py-1 rounded-full">
                <Crown size={14} color="#ffffff" />
                <Text className="text-[11px] font-bold text-white ml-1">VIP PRO</Text>
              </View>
            )}
          </View>
        </View>

        <View className="flex-row bg-surface rounded-xl p-4 border border-border items-center justify-around mb-4">
          <View className="items-center">
            <View className="w-11 h-11 rounded-lg items-center justify-center mb-1.5 bg-streakSoft">
              <Flame size={24} color={theme.colors.streak} />
            </View>
            <Text className="text-[17px] font-bold text-textPrimary">{streakCount}</Text>
            <Text className="text-[11px] text-textSecondary mt-0.5">Chuỗi ngày 🔥</Text>
          </View>

          <View className="w-[1px] h-10 bg-border" />

          <View className="items-center">
            <View className="w-11 h-11 rounded-lg items-center justify-center mb-1.5 bg-warningSoft">
              <Zap size={24} color={theme.colors.warning} />
            </View>
            <Text className="text-[17px] font-bold text-textPrimary">{xpCount}</Text>
            <Text className="text-[11px] text-textSecondary mt-0.5">Điểm kinh nghiệm</Text>
          </View>

          <View className="w-[1px] h-10 bg-border" />

          <View className="items-center">
            <View className="w-11 h-11 rounded-lg items-center justify-center mb-1.5 bg-primarySoft">
              <Award size={24} color={theme.colors.primary} />
            </View>
            <Text className="text-[17px] font-bold text-textPrimary">{user?.level || 'A1'}</Text>
            <Text className="text-[11px] text-textSecondary mt-0.5">Trình độ</Text>
          </View>
        </View>

        <View className="flex-row items-center justify-between bg-infoSoft rounded-lg px-4 py-2.5 mb-6 border border-[#d0e1f9]">
          <View className="flex-row items-center flex-1">
            <ShieldCheck size={20} color={theme.colors.info} />
            <Text className="text-xs text-info font-semibold ml-2">Bảo vệ chuỗi Streak khi bận rộn</Text>
          </View>
          <TouchableOpacity
            className="bg-surface px-2.5 py-1.5 rounded border border-[#b9d5f7]"
            onPress={handleStreakFreeze}
            disabled={freezeLoading}
          >
            {freezeLoading ? (
              <ActivityIndicator size="small" color={theme.colors.primary} />
            ) : (
              <Text className="text-xs font-bold text-info">Đóng băng chuỗi</Text>
            )}
          </TouchableOpacity>
        </View>

        {freezeSuccess && (
          <Text className="text-xs text-success text-center -mt-2 mb-3">{freezeSuccess}</Text>
        )}

        <View className="flex-row justify-between items-center mt-4 mb-2">
          <Text className="text-[17px] font-bold text-textPrimary">Lộ trình & Tiện ích</Text>
        </View>

        <View className="flex-row justify-between mb-6">
          <TouchableOpacity
            className="flex-1 items-center bg-surface py-3 mx-[3px] rounded-xl border border-border"
            onPress={() => router.push('/progress')}
            activeOpacity={0.8}
          >
            <View className="w-10 h-10 rounded-full items-center justify-center mb-1.5 bg-primaryLight">
              <TrendingUp size={20} color={theme.colors.primary} />
            </View>
            <Text className="text-xs font-bold text-textPrimary">Tiến độ</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 items-center bg-surface py-3 mx-[3px] rounded-xl border border-border"
            onPress={() => router.push('/roadmap')}
            activeOpacity={0.8}
          >
            <View className="w-10 h-10 rounded-full items-center justify-center mb-1.5 bg-[#ecfdf5]">
              <Compass size={20} color="#059669" />
            </View>
            <Text className="text-xs font-bold text-textPrimary">Lộ trình</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 items-center bg-surface py-3 mx-[3px] rounded-xl border border-border"
            onPress={() => router.push('/notes')}
            activeOpacity={0.8}
          >
            <View className="w-10 h-10 rounded-full items-center justify-center mb-1.5 bg-[#fff7ed]">
              <FileEdit size={20} color="#ea580c" />
            </View>
            <Text className="text-xs font-bold text-textPrimary">Ghi chú</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 items-center bg-surface py-3 mx-[3px] rounded-xl border border-border"
            onPress={() => router.push('/ai/translate')}
            activeOpacity={0.8}
          >
            <View className="w-10 h-10 rounded-full items-center justify-center mb-1.5 bg-[#f5f3ff]">
              <Languages size={20} color="#7c3aed" />
            </View>
            <Text className="text-xs font-bold text-textPrimary">Dịch AI</Text>
          </TouchableOpacity>
        </View>

        <View className="flex-row justify-between items-center mt-4 mb-2">
          <Text className="text-[17px] font-bold text-textPrimary">Luyện tập thông minh</Text>
        </View>

        <View className="gap-2.5 mb-4">
          <TouchableOpacity
            className="p-4 rounded-xl border border-border bg-streakSoft"
            onPress={() => router.push('/(tabs)/vocabulary')}
            activeOpacity={0.8}
          >
            <Layers size={28} color={theme.colors.streak} />
            <Text className="text-base font-bold text-textPrimary mt-1.5">Học Từ vựng</Text>
            <Text className="text-xs text-textSecondary mt-0.5">Flashcard SRS lặp lại ngắt quãng</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="p-4 rounded-xl border border-border bg-primarySoft"
            onPress={() => router.push('/(tabs)/courses')}
            activeOpacity={0.8}
          >
            <BookOpen size={28} color={theme.colors.primary} />
            <Text className="text-base font-bold text-textPrimary mt-1.5">Khóa học TOEIC</Text>
            <Text className="text-xs text-textSecondary mt-0.5">Bài giảng & Đề kiểm tra chuẩn</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="p-4 rounded-xl border border-border bg-aiSoft"
            onPress={() => router.push('/(tabs)/practice')}
            activeOpacity={0.8}
          >
            <Sparkles size={28} color={theme.colors.ai} />
            <Text className="text-base font-bold text-textPrimary mt-1.5">Luyện 4 Kỹ năng</Text>
            <Text className="text-xs text-textSecondary mt-0.5">Nghe, Nói, Viết & Chấm AI</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="p-4 rounded-xl border border-border bg-warningSoft"
            onPress={() => router.push('/toeic/index')}
            activeOpacity={0.8}
          >
            <FileText size={28} color={theme.colors.warning} />
            <Text className="text-base font-bold text-textPrimary mt-1.5">Thi thử TOEIC</Text>
            <Text className="text-xs text-textSecondary mt-0.5">Đề thi ETS 200 câu • 120 phút</Text>
          </TouchableOpacity>
        </View>

        <View className="flex-row justify-between items-center mt-4 mb-2">
          <Text className="text-[17px] font-bold text-textPrimary">Khóa học đề xuất</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/courses')}>
            <Text className="text-[13px] font-semibold text-primary">Xem tất cả</Text>
          </TouchableOpacity>
        </View>

        {coursesLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : courses.length > 0 ? (
          courses.slice(0, 3).map((item) => (
            <TouchableOpacity
              key={item._id || item.id}
              className="flex-row items-center bg-surface p-4 rounded-lg border border-border mb-2"
              activeOpacity={0.7}
              onPress={() => {
                const cId = item._id || item.id
                if (cId) {
                  router.push({
                    pathname: '/course/[courseId]',
                    params: { courseId: cId },
                  })
                }
              }}
            >
              <View className="flex-1 mr-2">
                <Text className="text-[11px] font-bold text-primary mb-0.5">{item.category || 'TOEIC'}</Text>
                <Text className="text-sm font-semibold text-textPrimary leading-[18px]" numberOfLines={2}>
                  {item.title}
                </Text>
                <Text className="text-xs text-textTertiary mt-1">
                  {item.total_lessons} bài học • {item.rating_avg || 5} ★ ({item.students_count || 0} học viên)
                </Text>
              </View>
              <ChevronRight size={20} color={theme.colors.textTertiary} />
            </TouchableOpacity>
          ))
        ) : (
          <Text className="text-[13px] text-textTertiary text-center my-3">Chưa có khóa học nào hiển thị</Text>
        )}

        <View className="flex-row justify-between items-center mt-4 mb-2">
          <Text className="text-[17px] font-bold text-textPrimary">Bảng xếp hạng tuần</Text>
          <TouchableOpacity onPress={() => router.push('/leaderboard')}>
            <Text className="text-[13px] font-semibold text-primary">Xem tất cả</Text>
          </TouchableOpacity>
        </View>

        {lbLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : leaderboard.length > 0 ? (
          leaderboard.slice(0, 3).map((entry, idx) => (
            <TouchableOpacity
              key={entry.user_id || `lb-${idx}`}
              className="flex-row items-center bg-surface p-4 rounded-lg border border-border mb-1.5"
              activeOpacity={0.8}
              onPress={() => router.push('/leaderboard')}
            >
              <View
                className={`w-[26px] h-[26px] rounded-full items-center justify-center mr-2.5 ${
                  idx === 0 ? 'bg-[#facc15]' : idx === 1 ? 'bg-[#cbd5e1]' : idx === 2 ? 'bg-[#f97316]' : 'bg-surfaceSubtle'
                }`}
              >
                <Text className="text-xs font-bold text-textPrimary">{idx + 1}</Text>
              </View>
              <Text className="flex-1 text-sm font-semibold text-textPrimary" numberOfLines={1}>
                {entry.full_name}
              </Text>
              <Text className="text-[13px] font-bold text-warning">{entry.xp} XP</Text>
            </TouchableOpacity>
          ))
        ) : (
          <Text className="text-[13px] text-textTertiary text-center my-3">Chưa có dữ liệu bảng xếp hạng</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
