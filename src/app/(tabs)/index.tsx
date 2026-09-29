// Màn hình tổng quan trang chủ hiển thị chuỗi streak, điểm XP và tiến độ học tập của học viên
import { useState, useMemo } from 'react'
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
  Play,
  CheckCircle2,
  Calendar,
  ArrowRight,
  Star,
  Clock,
} from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useAllCoursesQuery, useEnrolledCoursesQuery } from '@/features/courses/hooks/use.courses.query'
import { useLeaderboardQuery } from '@/features/leaderboard/hooks/use.leaderboard.query'
import { useMyDailyActivitiesQuery } from '@/features/user/hooks/use.user.query'
import { userService } from '@/features/user/services/user.service'
import { theme } from '@/styles/theme'

export default function DashboardScreen() {
  const router = useRouter()
  const { user, isAuthenticated, checkAuth } = useAuthStore()

  const { data: courses = [], isLoading: coursesLoading, refetch: refetchCourses } = useAllCoursesQuery({ limit: 4 })
  const { data: enrolledCourses = [], refetch: refetchEnrolled } = useEnrolledCoursesQuery(isAuthenticated)
  const { data: dailyActivities = [], refetch: refetchActivities } = useMyDailyActivitiesQuery(isAuthenticated)
  const { data: leaderboard = [], isLoading: lbLoading, refetch: refetchLb } = useLeaderboardQuery('weekly')

  const [refreshing, setRefreshing] = useState(false)
  const [freezeLoading, setFreezeLoading] = useState(false)
  const [freezeSuccess, setFreezeSuccess] = useState<string | null>(null)
  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean>>({
    vocab: false,
    listening: false,
    quiz: false,
  })

  const onRefresh = async () => {
    setRefreshing(true)
    await Promise.all([checkAuth(), refetchCourses(), refetchEnrolled(), refetchActivities(), refetchLb()])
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

  const continueCourseData = useMemo(() => {
    if (enrolledCourses && enrolledCourses.length > 0) {
      const enrollment = enrolledCourses[0]
      const courseObj = enrollment.course
      const courseId = enrollment.course_id || courseObj?._id || courseObj?.id || ''
      return {
        id: courseId,
        title: courseObj?.title || 'Khóa học đang tiếp tục',
        description: courseObj?.description || 'Tiếp tục bài học gần nhất để giữ vững tiến độ',
        progress: enrollment.progress_percent ?? 0,
      }
    }
    if (courses && courses.length > 0) {
      const course = courses[0]
      return {
        id: course._id || course.id || '',
        title: course.title,
        description: course.description || 'Lộ trình bài giảng và luyện tập chuyên sâu',
        progress: 0,
      }
    }
    return null
  }, [enrolledCourses, courses])

  const heatmapDays = useMemo(() => {
    const list = []
    const now = new Date()
    for (let i = 34; i >= 0; i--) {
      const d = new Date(now)
      d.setDate(d.getDate() - i)
      const dateStr = d.toISOString().split('T')[0]
      const hasAct = dailyActivities.some((a) => {
        const aDate = (a.date || a.created_at || '') as string
        return aDate.startsWith(dateStr)
      })
      const isStreakDay = streakCount > 0 && i < streakCount
      const active = hasAct || isStreakDay
      list.push({
        date: dateStr,
        dayNum: d.getDate(),
        active,
        isToday: i === 0,
      })
    }
    return list
  }, [dailyActivities, streakCount])

  const completedGoalsCount = Object.values(completedTasks).filter(Boolean).length

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView
        contentContainerClassName="px-5 pt-3 pb-12"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
        }
      >
        <View className="flex-row justify-between items-center mb-5">
          <View className="flex-1 pr-3">
            <View className="flex-row items-center gap-1.5 mb-0.5">
              <Text className="text-xs font-medium text-textTertiary">Hôm nay bạn muốn học gì?</Text>
            </View>
            <Text className="text-xl font-extrabold text-textPrimary tracking-tight" numberOfLines={1}>
              {user?.full_name ? `Chào, ${user.full_name} 👋` : 'Chào mừng bạn 👋'}
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={() => router.push('/community')}
              className="w-10 h-10 rounded-full bg-surface border border-border items-center justify-center shadow-sm"
              activeOpacity={0.7}
            >
              <MessageCircle size={18} color={theme.colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/notifications')}
              className="w-10 h-10 rounded-full bg-surface border border-border items-center justify-center shadow-sm"
              activeOpacity={0.7}
            >
              <Bell size={18} color={theme.colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/cart')}
              className="w-10 h-10 rounded-full bg-surface border border-border items-center justify-center shadow-sm"
              activeOpacity={0.7}
            >
              <ShoppingCart size={18} color={theme.colors.textSecondary} />
            </TouchableOpacity>
            {isPremium && (
              <View className="flex-row items-center bg-[#f59e0b] px-2.5 py-1.5 rounded-full shadow-sm">
                <Crown size={12} color="#ffffff" />
                <Text className="text-[10px] font-extrabold text-white ml-1 tracking-wider">VIP</Text>
              </View>
            )}
          </View>
        </View>

        <View className="flex-row gap-2.5 mb-3">
          <View className="flex-1 bg-surface rounded-2xl p-3.5 border border-[#fed7aa] shadow-sm items-center">
            <View className="w-10 h-10 rounded-full bg-streakSoft items-center justify-center mb-2">
              <Flame size={22} color={theme.colors.streak} />
            </View>
            <Text className="text-lg font-black text-textPrimary">{streakCount}</Text>
            <Text className="text-[11px] font-semibold text-streak mt-0.5">Ngày Streak</Text>
          </View>

          <View className="flex-1 bg-surface rounded-2xl p-3.5 border border-[#fef08a] shadow-sm items-center">
            <View className="w-10 h-10 rounded-full bg-warningSoft items-center justify-center mb-2">
              <Zap size={22} color={theme.colors.warning} />
            </View>
            <Text className="text-lg font-black text-textPrimary">{xpCount}</Text>
            <Text className="text-[11px] font-semibold text-warning mt-0.5">Điểm XP</Text>
          </View>

          <View className="flex-1 bg-surface rounded-2xl p-3.5 border border-[#ccfbf1] shadow-sm items-center">
            <View className="w-10 h-10 rounded-full bg-primarySoft items-center justify-center mb-2">
              <Award size={22} color={theme.colors.primary} />
            </View>
            <Text className="text-lg font-black text-textPrimary">{user?.level || 'A1'}</Text>
            <Text className="text-[11px] font-semibold text-primary mt-0.5">Trình độ</Text>
          </View>
        </View>

        <View className="flex-row items-center justify-between bg-infoSoft rounded-2xl px-4 py-3 mb-4 border border-[#bae6fd]">
          <View className="flex-row items-center flex-1 mr-2">
            <View className="w-8 h-8 rounded-full bg-white items-center justify-center mr-2.5">
              <ShieldCheck size={18} color={theme.colors.info} />
            </View>
            <View className="flex-1">
              <Text className="text-xs font-bold text-info">Bảo vệ chuỗi ngày học</Text>
              <Text className="text-[11px] text-textSecondary">Giữ streak khi bạn bận rộn</Text>
            </View>
          </View>
          <TouchableOpacity
            className="bg-white px-3 py-1.5 rounded-xl border border-[#bae6fd] shadow-sm"
            onPress={handleStreakFreeze}
            disabled={freezeLoading}
            activeOpacity={0.8}
          >
            {freezeLoading ? (
              <ActivityIndicator size="small" color={theme.colors.info} />
            ) : (
              <Text className="text-xs font-bold text-info">Đóng băng</Text>
            )}
          </TouchableOpacity>
        </View>

        {freezeSuccess && (
          <View className="bg-successSoft border border-[#bbf7d0] rounded-xl p-2.5 mb-4">
            <Text className="text-xs font-medium text-success text-center">{freezeSuccess}</Text>
          </View>
        )}

        {!user?.placement_test_score && (
          <TouchableOpacity
            className="bg-[#3730a3] rounded-3xl p-5 mb-5 shadow-sm border border-[#312e81]"
            onPress={() => router.push('/toeic')}
            activeOpacity={0.9}
          >
            <View className="flex-row items-center justify-between mb-2">
              <View className="flex-row items-center gap-1.5 bg-white/20 px-2.5 py-1 rounded-full">
                <Sparkles size={12} color="#ffffff" />
                <Text className="text-[10px] font-extrabold text-white tracking-wider">ĐÁNH GIÁ ĐẦU VÀO</Text>
              </View>
              <View className="flex-row items-center gap-1">
                <Clock size={12} color="#c7d2fe" />
                <Text className="text-xs font-medium text-[#c7d2fe]">60 phút • Chuẩn ETS</Text>
              </View>
            </View>
            <Text className="text-lg font-bold text-white mb-1.5 leading-6">
              Khám phá trình độ TOEIC hiện tại của bạn
            </Text>
            <Text className="text-xs text-[#e0e7ff] leading-4 mb-4">
              Làm bài kiểm tra phân loại nhanh để AI gợi ý lộ trình học tập tối ưu hóa điểm số.
            </Text>
            <View className="flex-row items-center justify-between pt-3 border-t border-white/15">
              <Text className="text-xs font-bold text-[#86efac]">
                Phân tích Listening & Reading
              </Text>
              <View className="flex-row items-center gap-1 bg-white px-3.5 py-2 rounded-xl shadow-sm">
                <Text className="text-xs font-bold text-[#3730a3]">Bắt đầu thi</Text>
                <ArrowRight size={14} color="#3730a3" />
              </View>
            </View>
          </TouchableOpacity>
        )}

        {continueCourseData && (
          <View className="bg-surface rounded-3xl p-5 border border-border mb-5 shadow-sm">
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center gap-2">
                <View className="w-8 h-8 rounded-full bg-primarySoft items-center justify-center">
                  <Play size={14} color={theme.colors.primary} />
                </View>
                <Text className="text-xs font-bold text-textPrimary uppercase tracking-wider">Tiếp tục bài học</Text>
              </View>
              <View className="bg-successSoft px-2.5 py-1 rounded-full border border-[#bbf7d0]">
                <Text className="text-[11px] font-bold text-success">
                  {continueCourseData.progress}% hoàn thành
                </Text>
              </View>
            </View>

            <Text className="text-base font-extrabold text-textPrimary mb-1" numberOfLines={1}>
              {continueCourseData.title}
            </Text>
            <Text className="text-xs text-textSecondary mb-3.5 leading-4" numberOfLines={2}>
              {continueCourseData.description}
            </Text>

            <View className="w-full h-2.5 rounded-full bg-surfaceSubtle overflow-hidden mb-4 border border-borderLight">
              <View
                className="h-full bg-primary rounded-full"
                style={{ width: `${Math.max(continueCourseData.progress, 4)}%` }}
              />
            </View>

            <TouchableOpacity
              className="flex-row items-center justify-center gap-2 bg-primary py-3 rounded-2xl shadow-sm"
              onPress={() => {
                if (continueCourseData.id) {
                  router.push({ pathname: '/course/[courseId]', params: { courseId: continueCourseData.id } })
                }
              }}
              activeOpacity={0.85}
            >
              <Text className="text-sm font-bold text-white">Vào học ngay</Text>
              <ArrowRight size={16} color="#ffffff" />
            </TouchableOpacity>
          </View>
        )}

        <View className="bg-surface rounded-3xl p-5 border border-border mb-5 shadow-sm">
          <View className="flex-row items-center justify-between mb-3.5">
            <View className="flex-row items-center gap-2.5">
              <View className="w-8 h-8 rounded-xl bg-successSoft items-center justify-center">
                <CheckCircle2 size={18} color={theme.colors.success} />
              </View>
              <Text className="text-sm font-extrabold text-textPrimary">Mục tiêu học hôm nay</Text>
            </View>
            <View className="bg-surfaceSubtle px-2.5 py-1 rounded-full border border-borderLight">
              <Text className="text-xs font-bold text-primary">
                {completedGoalsCount}/3 xong
              </Text>
            </View>
          </View>

          <View className="gap-2.5">
            {[
              { key: 'vocab', title: 'Học 10 từ vựng Flashcard SRS', route: '/(tabs)/vocabulary', time: '10 phút' },
              { key: 'listening', title: 'Luyện nghe TOEIC Part 1 & Part 2', route: '/toeic/index', time: '15 phút' },
              { key: 'quiz', title: 'Bài tập trắc nghiệm ngữ pháp', route: '/(tabs)/practice', time: '10 phút' },
            ].map((task) => {
              const isDone = completedTasks[task.key]
              return (
                <View
                  key={task.key}
                  className={`flex-row items-center justify-between p-3.5 rounded-2xl border transition-all ${
                    isDone ? 'bg-successSoft/60 border-[#bbf7d0]' : 'bg-surfaceSubtle/50 border-borderLight'
                  }`}
                >
                  <TouchableOpacity
                    className="flex-row items-center flex-1 mr-2"
                    onPress={() => setCompletedTasks((prev) => ({ ...prev, [task.key]: !prev[task.key] }))}
                    activeOpacity={0.7}
                  >
                    <View
                      className={`w-5 h-5 rounded-full items-center justify-center mr-3 border ${
                        isDone ? 'bg-success border-success' : 'border-border bg-white'
                      }`}
                    >
                      {isDone && <CheckCircle2 size={14} color="#ffffff" />}
                    </View>
                    <View className="flex-1">
                      <Text
                        className={`text-xs font-bold ${
                          isDone ? 'line-through text-textTertiary' : 'text-textPrimary'
                        }`}
                      >
                        {task.title}
                      </Text>
                      <Text className="text-[11px] text-textTertiary mt-0.5">{task.time}</Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    className="bg-white px-3 py-1.5 rounded-xl border border-borderLight shadow-xs"
                    onPress={() => {
                      if (task.key === 'vocab') {
                        router.push('/(tabs)/vocabulary')
                      } else if (task.key === 'listening') {
                        router.push('/toeic')
                      } else {
                        router.push('/(tabs)/practice')
                      }
                    }}
                    activeOpacity={0.7}
                  >
                    <Text className="text-xs font-bold text-primary">Làm ngay</Text>
                  </TouchableOpacity>
                </View>
              )
            })}
          </View>
        </View>

        <View className="bg-surface rounded-3xl p-5 border border-border mb-5 shadow-sm">
          <View className="flex-row items-center justify-between mb-3.5">
            <View className="flex-row items-center gap-2.5">
              <View className="w-8 h-8 rounded-xl bg-streakSoft items-center justify-center">
                <Calendar size={18} color={theme.colors.streak} />
              </View>
              <View>
                <Text className="text-sm font-extrabold text-textPrimary">Chuỗi 35 ngày hoạt động</Text>
                <Text className="text-[11px] text-textTertiary">Tần suất học tập tích cực gần đây</Text>
              </View>
            </View>
            <View className="flex-row items-center gap-1 bg-streakSoft px-2.5 py-1 rounded-full border border-[#fed7aa]">
              <Flame size={12} color={theme.colors.streak} />
              <Text className="text-xs font-bold text-streak">{streakCount} ngày</Text>
            </View>
          </View>

          <View className="flex-row flex-wrap gap-1.5 justify-between py-1">
            {heatmapDays.map((item) => (
              <View
                key={item.date}
                className={`w-[11.5%] aspect-square rounded-lg items-center justify-center border ${
                  item.isToday
                    ? 'border-2 border-primary bg-primary'
                    : item.active
                      ? 'bg-[#10b981] border-[#059669]'
                      : 'bg-surfaceSubtle border-borderLight'
                }`}
              >
                <Text
                  className={`text-[9px] font-bold ${
                    item.active || item.isToday ? 'text-white' : 'text-textTertiary'
                  }`}
                >
                  {item.dayNum}
                </Text>
              </View>
            ))}
          </View>

          <View className="flex-row items-center justify-end gap-3 mt-3.5 pt-2.5 border-t border-surfaceSubtle">
            <View className="flex-row items-center gap-1.5">
              <View className="w-2.5 h-2.5 rounded-sm bg-surfaceSubtle border border-border" />
              <Text className="text-[10px] font-medium text-textTertiary">Chưa học</Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View className="w-2.5 h-2.5 rounded-sm bg-[#10b981]" />
              <Text className="text-[10px] font-medium text-textTertiary">Đã học</Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View className="w-2.5 h-2.5 rounded-sm bg-primary" />
              <Text className="text-[10px] font-medium text-textTertiary">Hôm nay</Text>
            </View>
          </View>
        </View>

        <View className="mb-2">
          <Text className="text-base font-extrabold text-textPrimary">Lộ trình & Tiện ích</Text>
        </View>

        <View className="flex-row justify-between mb-5 gap-2">
          <TouchableOpacity
            className="flex-1 items-center bg-surface py-3.5 rounded-2xl border border-border shadow-xs"
            onPress={() => router.push('/progress')}
            activeOpacity={0.8}
          >
            <View className="w-10 h-10 rounded-full items-center justify-center mb-1.5 bg-primarySoft">
              <TrendingUp size={20} color={theme.colors.primary} />
            </View>
            <Text className="text-xs font-bold text-textPrimary">Tiến độ</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 items-center bg-surface py-3.5 rounded-2xl border border-border shadow-xs"
            onPress={() => router.push('/roadmap')}
            activeOpacity={0.8}
          >
            <View className="w-10 h-10 rounded-full items-center justify-center mb-1.5 bg-successSoft">
              <Compass size={20} color={theme.colors.success} />
            </View>
            <Text className="text-xs font-bold text-textPrimary">Lộ trình</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 items-center bg-surface py-3.5 rounded-2xl border border-border shadow-xs"
            onPress={() => router.push('/notes')}
            activeOpacity={0.8}
          >
            <View className="w-10 h-10 rounded-full items-center justify-center mb-1.5 bg-streakSoft">
              <FileEdit size={20} color={theme.colors.streak} />
            </View>
            <Text className="text-xs font-bold text-textPrimary">Ghi chú</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 items-center bg-surface py-3.5 rounded-2xl border border-border shadow-xs"
            onPress={() => router.push('/ai/translate')}
            activeOpacity={0.8}
          >
            <View className="w-10 h-10 rounded-full items-center justify-center mb-1.5 bg-aiSoft">
              <Languages size={20} color={theme.colors.ai} />
            </View>
            <Text className="text-xs font-bold text-textPrimary">Dịch AI</Text>
          </TouchableOpacity>
        </View>

        <View className="mb-2">
          <Text className="text-base font-extrabold text-textPrimary">Luyện tập thông minh</Text>
        </View>

        <View className="gap-2.5 mb-5">
          <TouchableOpacity
            className="flex-row items-center bg-surface p-4 rounded-2xl border border-border shadow-xs"
            onPress={() => router.push('/(tabs)/vocabulary')}
            activeOpacity={0.8}
          >
            <View className="w-12 h-12 rounded-xl bg-streakSoft items-center justify-center mr-3.5">
              <Layers size={24} color={theme.colors.streak} />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-bold text-textPrimary">Học Từ vựng Flashcard</Text>
              <Text className="text-xs text-textSecondary mt-0.5">Hệ thống lặp lại ngắt quãng SRS</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center bg-surface p-4 rounded-2xl border border-border shadow-xs"
            onPress={() => router.push('/(tabs)/courses')}
            activeOpacity={0.8}
          >
            <View className="w-12 h-12 rounded-xl bg-primarySoft items-center justify-center mr-3.5">
              <BookOpen size={24} color={theme.colors.primary} />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-bold text-textPrimary">Khóa học Luyện thi TOEIC</Text>
              <Text className="text-xs text-textSecondary mt-0.5">Bài giảng theo kỹ năng & cấp độ</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center bg-surface p-4 rounded-2xl border border-border shadow-xs"
            onPress={() => router.push('/(tabs)/practice')}
            activeOpacity={0.8}
          >
            <View className="w-12 h-12 rounded-xl bg-aiSoft items-center justify-center mr-3.5">
              <Sparkles size={24} color={theme.colors.ai} />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-bold text-textPrimary">Luyện 4 Kỹ năng cùng AI</Text>
              <Text className="text-xs text-textSecondary mt-0.5">Phản hồi phát âm & sửa bài viết tức thì</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center bg-surface p-4 rounded-2xl border border-border shadow-xs"
            onPress={() => router.push('/toeic/index')}
            activeOpacity={0.8}
          >
            <View className="w-12 h-12 rounded-xl bg-warningSoft items-center justify-center mr-3.5">
              <FileText size={24} color={theme.colors.warning} />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-bold text-textPrimary">Phòng thi thử TOEIC Online</Text>
              <Text className="text-xs text-textSecondary mt-0.5">Đề thi 200 câu chuẩn cấu trúc ETS</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>
        </View>

        <View className="flex-row justify-between items-center mb-2.5">
          <Text className="text-base font-extrabold text-textPrimary">Khóa học đề xuất</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/courses')}>
            <Text className="text-xs font-bold text-primary">Xem tất cả</Text>
          </TouchableOpacity>
        </View>

        {coursesLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : courses.length > 0 ? (
          courses.slice(0, 3).map((item) => (
            <TouchableOpacity
              key={item._id || item.id}
              className="flex-row items-center bg-surface p-4 rounded-2xl border border-border mb-2.5 shadow-xs"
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
                <View className="flex-row items-center gap-2 mb-1">
                  <View className="bg-primarySoft px-2 py-0.5 rounded-md">
                    <Text className="text-[10px] font-bold text-primary">{item.category || 'TOEIC'}</Text>
                  </View>
                  {item.target_score ? (
                    <Text className="text-[10px] font-semibold text-textTertiary">
                      Mục tiêu {item.target_score}+
                    </Text>
                  ) : null}
                </View>
                <Text className="text-sm font-bold text-textPrimary leading-5" numberOfLines={2}>
                  {item.title}
                </Text>
                <View className="flex-row items-center gap-3 mt-1.5">
                  <Text className="text-xs text-textTertiary">
                    {item.total_lessons} bài học
                  </Text>
                  <View className="flex-row items-center gap-1">
                    <Star size={12} color="#f59e0b" fill="#f59e0b" />
                    <Text className="text-xs font-semibold text-textSecondary">{item.rating_avg || 5}</Text>
                  </View>
                  <Text className="text-xs text-textTertiary">
                    {item.students_count || 0} học viên
                  </Text>
                </View>
              </View>
              <ChevronRight size={18} color={theme.colors.textTertiary} />
            </TouchableOpacity>
          ))
        ) : (
          <Text className="text-xs text-textTertiary text-center my-3">Chưa có khóa học nào hiển thị</Text>
        )}

        <View className="flex-row justify-between items-center mt-3 mb-2.5">
          <Text className="text-base font-extrabold text-textPrimary">Bảng xếp hạng tuần</Text>
          <TouchableOpacity onPress={() => router.push('/leaderboard')}>
            <Text className="text-xs font-bold text-primary">Xem tất cả</Text>
          </TouchableOpacity>
        </View>

        {lbLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : leaderboard.length > 0 ? (
          <View className="bg-surface rounded-2xl border border-border p-2 mb-4 shadow-xs">
            {leaderboard.slice(0, 3).map((entry, idx) => (
              <TouchableOpacity
                key={entry.user_id || `lb-${idx}`}
                className={`flex-row items-center p-3 rounded-xl ${idx !== 0 ? 'border-t border-surfaceSubtle' : ''}`}
                activeOpacity={0.8}
                onPress={() => router.push('/leaderboard')}
              >
                <View
                  className={`w-7 h-7 rounded-full items-center justify-center mr-3 ${
                    idx === 0
                      ? 'bg-[#fef08a] border border-[#fde047]'
                      : idx === 1
                        ? 'bg-[#f1f5f9] border border-[#cbd5e1]'
                        : idx === 2
                          ? 'bg-[#fed7aa] border border-[#fdba74]'
                          : 'bg-surfaceSubtle'
                  }`}
                >
                  <Text
                    className={`text-xs font-black ${
                      idx === 0 ? 'text-[#854d0e]' : idx === 1 ? 'text-[#475569]' : 'text-[#9a3412]'
                    }`}
                  >
                    {idx + 1}
                  </Text>
                </View>
                <Text className="flex-1 text-xs font-bold text-textPrimary" numberOfLines={1}>
                  {entry.full_name}
                </Text>
                <View className="flex-row items-center gap-1 bg-warningSoft px-2.5 py-1 rounded-full">
                  <Zap size={12} color={theme.colors.warning} />
                  <Text className="text-xs font-bold text-warning">{entry.xp} XP</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <Text className="text-xs text-textTertiary text-center my-3">Chưa có dữ liệu bảng xếp hạng</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
