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
      const courseId = enrollment.course_id || courseObj?._id || ''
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
        id: course._id,
        title: course.title,
        description: course.description || 'Lộ trình bài giảng và luyện tập chuyên sâu',
        progress: 0,
      }
    }
    return null
  }, [enrolledCourses, courses])

  const calendarData = useMemo(() => {
    const now = new Date()
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    const currentDayOfWeek = (now.getDay() + 6) % 7
    const currentWeekMonday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - currentDayOfWeek)
    const startDate = new Date(currentWeekMonday.getFullYear(), currentWeekMonday.getMonth(), currentWeekMonday.getDate() - 28)

    const days = []
    let activeDaysCount = 0

    for (let i = 0; i < 35; i++) {
      const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i)
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      const isToday = dateStr === todayStr
      const isFuture = d.getTime() > now.getTime() && !isToday

      const hasAct = dailyActivities.some((a) => {
        const aDate = (a.activity_date || a.date || a.created_at || '') as string
        return aDate.startsWith(dateStr)
      })

      const daysDiffFromToday = Math.round((new Date(todayStr).getTime() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24))
      const isStreakDay = streakCount > 0 && daysDiffFromToday >= 0 && daysDiffFromToday < streakCount
      const active = !isFuture && (hasAct || isStreakDay)
      if (active) activeDaysCount++

      days.push({
        date: dateStr,
        dayNum: d.getDate(),
        isToday,
        isFuture,
        active,
      })
    }

    const elapsedDays = Math.max(1, 35 - (6 - currentDayOfWeek))
    const completionRate = Math.min(100, Math.round((activeDaysCount / elapsedDays) * 100))
    const todayStudied = Boolean(days.find((d) => d.isToday)?.active)

    return {
      days,
      activeDaysCount,
      completionRate,
      todayStudied,
    }
  }, [dailyActivities, streakCount])

  const completedGoalsCount = Object.values(completedTasks).filter(Boolean).length

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerClassName="px-5 pt-3 pb-36"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
        }
      >
        <View className="flex-row justify-between items-center mb-5">
          <View className="flex-1 pr-3">
            <View className="flex-row items-center gap-1.5 mb-1">
              <View className="w-2 h-2 rounded-full bg-success" />
              <Text className="text-[11px] font-bold text-textTertiary tracking-wider uppercase">
                Sẵn sàng học tập hôm nay
              </Text>
            </View>
            <Text className="text-2xl font-black text-textPrimary tracking-tight" numberOfLines={1}>
              {user?.full_name ? `Chào, ${user.full_name} 👋` : 'Chào mừng bạn 👋'}
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={() => router.push('/community')}
              className="w-10 h-10 rounded-full bg-surface border border-border items-center justify-center shadow-xs"
              activeOpacity={0.7}
            >
              <MessageCircle size={18} color={theme.colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/notifications')}
              className="w-10 h-10 rounded-full bg-surface border border-border items-center justify-center shadow-xs"
              activeOpacity={0.7}
            >
              <Bell size={18} color={theme.colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push(user ? '/cart' : '/(auth)/login')}
              className="w-10 h-10 rounded-full bg-surface border border-border items-center justify-center shadow-xs"
              activeOpacity={0.7}
            >
              <ShoppingCart size={18} color={theme.colors.textSecondary} />
            </TouchableOpacity>
            {isPremium && (
              <View className="flex-row items-center bg-amber-500 px-2.5 py-1.5 rounded-full shadow-xs">
                <Crown size={12} color="#ffffff" />
                <Text className="text-[10px] font-black text-white ml-1 tracking-wider">VIP</Text>
              </View>
            )}
          </View>
        </View>

        <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs mb-5 flex-row items-center justify-between">
          <View className="flex-1 flex-row items-center justify-center gap-2.5">
            <View className="w-10 h-10 rounded-2xl bg-streakSoft items-center justify-center">
              <Flame size={20} color={theme.colors.streak} />
            </View>
            <View>
              <Text className="text-base font-black text-textPrimary">{streakCount}</Text>
              <Text className="text-[11px] font-bold text-textTertiary">Ngày Streak</Text>
            </View>
          </View>

          <View className="w-[1px] h-8 bg-border" />

          <View className="flex-1 flex-row items-center justify-center gap-2.5">
            <View className="w-10 h-10 rounded-2xl bg-warningSoft items-center justify-center">
              <Zap size={20} color={theme.colors.warning} />
            </View>
            <View>
              <Text className="text-base font-black text-textPrimary">{xpCount.toLocaleString('vi-VN')}</Text>
              <Text className="text-[11px] font-bold text-textTertiary">Điểm XP</Text>
            </View>
          </View>

          <View className="w-[1px] h-8 bg-border" />

          <View className="flex-1 flex-row items-center justify-center gap-2.5">
            <View className="w-10 h-10 rounded-2xl bg-primarySoft items-center justify-center">
              <Award size={20} color={theme.colors.primary} />
            </View>
            <View>
              <Text className="text-base font-black text-textPrimary">{user?.level || 'A1'}</Text>
              <Text className="text-[11px] font-bold text-textTertiary">Trình độ</Text>
            </View>
          </View>
        </View>

        <View className="mb-3">
          <Text className="text-base font-extrabold text-textPrimary tracking-tight">Tiện ích & Lộ trình</Text>
        </View>

        <View className="flex-row justify-between mb-5 gap-2.5">
          <TouchableOpacity
            className="flex-1 items-center bg-surface py-3.5 rounded-2xl border border-border/80 shadow-xs"
            onPress={() => router.push('/progress')}
            activeOpacity={0.8}
          >
            <View className="w-11 h-11 rounded-2xl items-center justify-center mb-1.5 bg-primarySoft">
              <TrendingUp size={20} color={theme.colors.primary} />
            </View>
            <Text className="text-xs font-bold text-textPrimary">Tiến độ</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 items-center bg-surface py-3.5 rounded-2xl border border-border/80 shadow-xs"
            onPress={() => router.push('/roadmap')}
            activeOpacity={0.8}
          >
            <View className="w-11 h-11 rounded-2xl items-center justify-center mb-1.5 bg-successSoft">
              <Compass size={20} color={theme.colors.success} />
            </View>
            <Text className="text-xs font-bold text-textPrimary">Lộ trình</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 items-center bg-surface py-3.5 rounded-2xl border border-border/80 shadow-xs"
            onPress={() => router.push('/notes')}
            activeOpacity={0.8}
          >
            <View className="w-11 h-11 rounded-2xl items-center justify-center mb-1.5 bg-streakSoft">
              <FileEdit size={20} color={theme.colors.streak} />
            </View>
            <Text className="text-xs font-bold text-textPrimary">Ghi chú</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 items-center bg-surface py-3.5 rounded-2xl border border-border/80 shadow-xs"
            onPress={() => router.push('/ai/translate')}
            activeOpacity={0.8}
          >
            <View className="w-11 h-11 rounded-2xl items-center justify-center mb-1.5 bg-aiSoft">
              <Languages size={20} color={theme.colors.ai} />
            </View>
            <Text className="text-xs font-bold text-textPrimary">Dịch AI</Text>
          </TouchableOpacity>
        </View>

        <View className="flex-row items-center justify-between bg-infoSoft/70 rounded-2xl px-4 py-3 mb-5 border border-info/20">
          <View className="flex-row items-center flex-1 mr-2">
            <View className="w-8 h-8 rounded-full bg-white items-center justify-center mr-2.5 shadow-xs">
              <ShieldCheck size={18} color={theme.colors.info} />
            </View>
            <View className="flex-1">
              <Text className="text-xs font-bold text-info">Bảo vệ chuỗi ngày học</Text>
              <Text className="text-[11px] text-textSecondary">Duy trì streak khi bạn bận rộn</Text>
            </View>
          </View>
          <TouchableOpacity
            className="bg-white px-3.5 py-1.5 rounded-xl border border-info/30 shadow-xs"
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
          <View className="bg-successSoft border border-success/30 rounded-2xl p-3 mb-5">
            <Text className="text-xs font-semibold text-success text-center">{freezeSuccess}</Text>
          </View>
        )}

        {!user?.placement_test_score && (
          <TouchableOpacity
            className="bg-slate-900 rounded-3xl p-5 mb-5 shadow-sm border border-emerald-500/30"
            onPress={() => router.push('/toeic')}
            activeOpacity={0.9}
          >
            <View className="flex-row items-center justify-between mb-2.5">
              <View className="flex-row items-center gap-1.5 bg-emerald-500/20 px-3 py-1 rounded-full border border-emerald-500/30">
                <Sparkles size={12} color="#34d399" />
                <Text className="text-[10px] font-black text-emerald-300 tracking-wider uppercase">
                  ĐÁNH GIÁ ĐẦU VÀO
                </Text>
              </View>
              <View className="flex-row items-center gap-1">
                <Clock size={12} color="#94a3b8" />
                <Text className="text-xs font-medium text-slate-300">60 phút • Chuẩn ETS</Text>
              </View>
            </View>
            <Text className="text-lg font-black text-white mb-1.5 leading-6">
              Khám phá trình độ TOEIC hiện tại của bạn
            </Text>
            <Text className="text-xs text-slate-300 leading-4 mb-4">
              Làm bài kiểm tra phân loại nhanh để AI gợi ý lộ trình học tập tối ưu hóa điểm số.
            </Text>
            <View className="flex-row items-center justify-between pt-3 border-t border-slate-800">
              <Text className="text-xs font-bold text-emerald-400">
                Phân tích Listening & Reading
              </Text>
              <View className="flex-row items-center gap-1.5 bg-primary px-4 py-2 rounded-xl shadow-xs">
                <Text className="text-xs font-bold text-white">Bắt đầu thi</Text>
                <ArrowRight size={14} color="#ffffff" />
              </View>
            </View>
          </TouchableOpacity>
        )}

        {continueCourseData && (
          <View className="bg-surface rounded-3xl p-5 border border-border/80 mb-5 shadow-xs">
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center gap-2">
                <View className="w-8 h-8 rounded-full bg-primarySoft items-center justify-center">
                  <Play size={14} color={theme.colors.primary} />
                </View>
                <Text className="text-xs font-bold text-primary uppercase tracking-wider">Tiếp tục bài học</Text>
              </View>
              <View className="bg-successSoft px-2.5 py-1 rounded-full border border-success/20">
                <Text className="text-[11px] font-extrabold text-success">
                  {continueCourseData.progress}% hoàn thành
                </Text>
              </View>
            </View>

            <Text className="text-base font-extrabold text-textPrimary mb-1" numberOfLines={1}>
              {continueCourseData.title}
            </Text>
            <Text className="text-xs text-textSecondary mb-4 leading-5" numberOfLines={2}>
              {continueCourseData.description}
            </Text>

            <View className="w-full h-2 rounded-full bg-surfaceSubtle overflow-hidden mb-4">
              <View
                className="h-full bg-primary rounded-full"
                style={{ width: `${Math.max(continueCourseData.progress, 4)}%` }}
              />
            </View>

            <TouchableOpacity
              className="flex-row items-center justify-center gap-2 bg-primary py-3 rounded-2xl shadow-xs"
              onPress={() => {
                if (continueCourseData.id) {
                  router.push({ pathname: '/course/[courseId]', params: { courseId: continueCourseData.id } })
                }
              }}
              activeOpacity={0.88}
            >
              <Text className="text-sm font-bold text-white">Vào học ngay</Text>
              <ArrowRight size={16} color="#ffffff" />
            </TouchableOpacity>
          </View>
        )}

        <View className="bg-surface rounded-3xl p-5 border border-border/80 mb-5 shadow-xs">
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center gap-2">
              <View className="w-8 h-8 rounded-xl bg-successSoft items-center justify-center">
                <CheckCircle2 size={18} color={theme.colors.success} />
              </View>
              <Text className="text-base font-extrabold text-textPrimary">Mục tiêu học hôm nay</Text>
            </View>
            <View className="bg-primarySoft px-3 py-1 rounded-full">
              <Text className="text-xs font-bold text-primary">
                {completedGoalsCount}/3 xong
              </Text>
            </View>
          </View>

          <View className="gap-2.5">
            {[
              { key: 'vocab', title: 'Học 10 từ vựng Flashcard SRS', route: '/(tabs)/vocabulary', time: '10 phút' },
              { key: 'listening', title: 'Luyện nghe TOEIC Part 1 & Part 2', route: '/toeic', time: '15 phút' },
              { key: 'quiz', title: 'Bài tập trắc nghiệm ngữ pháp', route: '/(tabs)/practice', time: '10 phút' },
            ].map((task) => {
              const isDone = completedTasks[task.key]
              return (
                <View
                  key={task.key}
                  className={`flex-row items-center justify-between p-3.5 rounded-2xl border transition-all ${
                    isDone ? 'bg-successSoft/50 border-success/30' : 'bg-surfaceSubtle/50 border-border/60'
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
                    className="bg-white px-3 py-1.5 rounded-xl border border-border shadow-xs"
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

        <View className="mb-3">
          <Text className="text-base font-extrabold text-textPrimary tracking-tight">Luyện tập thông minh</Text>
        </View>

        <View className="gap-2.5 mb-5">
          <TouchableOpacity
            className="flex-row items-center bg-surface p-4 rounded-3xl border border-border/80 shadow-xs"
            onPress={() => router.push('/(tabs)/vocabulary')}
            activeOpacity={0.8}
          >
            <View className="w-12 h-12 rounded-2xl bg-streakSoft items-center justify-center mr-3.5">
              <Layers size={22} color={theme.colors.streak} />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-extrabold text-textPrimary">Học Từ vựng Flashcard</Text>
              <Text className="text-xs text-textSecondary mt-0.5">Hệ thống lặp lại ngắt quãng SRS</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center bg-surface p-4 rounded-3xl border border-border/80 shadow-xs"
            onPress={() => router.push('/(tabs)/courses')}
            activeOpacity={0.8}
          >
            <View className="w-12 h-12 rounded-2xl bg-primarySoft items-center justify-center mr-3.5">
              <BookOpen size={22} color={theme.colors.primary} />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-extrabold text-textPrimary">Khóa học Luyện thi TOEIC</Text>
              <Text className="text-xs text-textSecondary mt-0.5">Bài giảng theo kỹ năng & cấp độ</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center bg-surface p-4 rounded-3xl border border-border/80 shadow-xs"
            onPress={() => router.push('/(tabs)/practice')}
            activeOpacity={0.8}
          >
            <View className="w-12 h-12 rounded-2xl bg-aiSoft items-center justify-center mr-3.5">
              <Sparkles size={22} color={theme.colors.ai} />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-extrabold text-textPrimary">Luyện 4 Kỹ năng cùng AI</Text>
              <Text className="text-xs text-textSecondary mt-0.5">Phản hồi phát âm & sửa bài viết tức thì</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center bg-surface p-4 rounded-3xl border border-border/80 shadow-xs"
            onPress={() => router.push('/toeic')}
            activeOpacity={0.8}
          >
            <View className="w-12 h-12 rounded-2xl bg-warningSoft items-center justify-center mr-3.5">
              <FileText size={22} color={theme.colors.warning} />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-extrabold text-textPrimary">Phòng thi thử TOEIC Online</Text>
              <Text className="text-xs text-textSecondary mt-0.5">Đề thi 200 câu chuẩn cấu trúc ETS</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>
        </View>

        <View className="bg-surface rounded-3xl p-5 border border-border/80 mb-5 shadow-xs">
          <View className="flex-row items-center justify-between mb-3.5">
            <View className="flex-row items-center gap-2.5">
              <View className="w-10 h-10 rounded-2xl bg-streakSoft items-center justify-center border border-streak/20">
                <Flame size={20} color={theme.colors.streak} />
              </View>
              <View>
                <Text className="text-base font-extrabold text-textPrimary">Lịch học tập & Chuỗi ngày</Text>
                <Text className="text-[11px] text-textTertiary">5 tuần gần đây • Tần suất hoạt động</Text>
              </View>
            </View>
            <View className="flex-row items-center gap-1.5 bg-streakSoft px-3 py-1.5 rounded-full border border-streak/20 shadow-xs">
              <Flame size={13} color={theme.colors.streak} />
              <Text className="text-xs font-black text-streak">{streakCount} ngày</Text>
            </View>
          </View>

          <View className="flex-row items-center justify-between bg-surfaceSubtle/70 rounded-2xl p-3 mb-4 border border-border/50">
            <View className="flex-1 items-center">
              <Text className="text-[10px] font-bold text-textTertiary uppercase">Đã học</Text>
              <Text className="text-sm font-black text-textPrimary mt-0.5">{calendarData.activeDaysCount} ngày</Text>
            </View>
            <View className="w-[1px] h-6 bg-border/70" />
            <View className="flex-1 items-center">
              <Text className="text-[10px] font-bold text-textTertiary uppercase">Chuyên cần</Text>
              <Text className="text-sm font-black text-primary mt-0.5">{calendarData.completionRate}%</Text>
            </View>
            <View className="w-[1px] h-6 bg-border/70" />
            <View className="flex-1 items-center">
              <Text className="text-[10px] font-bold text-textTertiary uppercase">Hôm nay</Text>
              <Text
                className={`text-sm font-black mt-0.5 ${
                  calendarData.todayStudied ? 'text-success' : 'text-streak'
                }`}
              >
                {calendarData.todayStudied ? 'Đã học' : 'Chưa học'}
              </Text>
            </View>
          </View>

          <View className="flex-row justify-between mb-2 px-1">
            {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((label, idx) => {
              const isTodayCol = (new Date().getDay() + 6) % 7 === idx
              return (
                <View key={label} className="w-[12%] items-center">
                  <Text
                    className={`text-[11px] ${
                      isTodayCol ? 'font-black text-primary' : 'font-semibold text-textTertiary'
                    }`}
                  >
                    {label}
                  </Text>
                </View>
              )
            })}
          </View>

          <View className="gap-1.5">
            {[0, 1, 2, 3, 4].map((weekIdx) => (
              <View key={weekIdx} className="flex-row justify-between">
                {calendarData.days.slice(weekIdx * 7, weekIdx * 7 + 7).map((item) => (
                  <View
                    key={item.date}
                    className={`w-[12%] aspect-square rounded-xl items-center justify-center ${
                      item.isToday
                        ? item.active
                          ? 'bg-primary border-2 border-primary shadow-xs'
                          : 'bg-primarySoft border-2 border-primary shadow-xs'
                        : item.active
                          ? 'bg-success border border-success/40 shadow-xs'
                          : item.isFuture
                            ? 'bg-surface border border-dashed border-border/70 opacity-40'
                            : 'bg-surfaceSubtle border border-border/50'
                    }`}
                  >
                    <Text
                      className={`text-xs ${
                        item.isToday
                          ? item.active
                            ? 'font-black text-white'
                            : 'font-black text-primary'
                          : item.active
                            ? 'font-bold text-white'
                            : item.isFuture
                              ? 'font-medium text-textTertiary'
                              : 'font-semibold text-textSecondary'
                      }`}
                    >
                      {item.dayNum}
                    </Text>
                    {item.active && (
                      <View
                        className={`w-1 h-1 rounded-full mt-0.5 ${
                          item.isToday && !item.active ? 'bg-primary' : 'bg-white/80'
                        }`}
                      />
                    )}
                    {item.isToday && !item.active && (
                      <View className="w-1.5 h-1.5 rounded-full bg-primary mt-0.5" />
                    )}
                  </View>
                ))}
              </View>
            ))}
          </View>

          <View className="flex-row items-center justify-between mt-4 pt-3 border-t border-surfaceSubtle flex-wrap gap-y-2">
            <View className="flex-row items-center gap-1.5">
              <View className="w-2.5 h-2.5 rounded-full bg-success" />
              <Text className="text-[10px] font-medium text-textTertiary">Đã học</Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View className="w-2.5 h-2.5 rounded-full bg-primarySoft border border-primary" />
              <Text className="text-[10px] font-medium text-textTertiary">Hôm nay</Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View className="w-2.5 h-2.5 rounded-full bg-surfaceSubtle border border-border" />
              <Text className="text-[10px] font-medium text-textTertiary">Chưa học</Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View className="w-2.5 h-2.5 rounded-full border border-dashed border-border" />
              <Text className="text-[10px] font-medium text-textTertiary">Sắp tới</Text>
            </View>
          </View>

          <View className="mt-3.5 pt-3 border-t border-border/60 flex-row items-center justify-between">
            {calendarData.todayStudied ? (
              <>
                <View className="flex-row items-center gap-2 flex-1 mr-2">
                  <View className="w-7 h-7 rounded-full bg-successSoft items-center justify-center">
                    <CheckCircle2 size={15} color={theme.colors.success} />
                  </View>
                  <Text className="text-xs font-bold text-success flex-1" numberOfLines={1}>
                    Đã hoàn thành mục tiêu học hôm nay!
                  </Text>
                </View>
                <View className="bg-successSoft px-2.5 py-1 rounded-lg border border-success/20">
                  <Text className="text-[10px] font-extrabold text-success">Đã thắp sáng</Text>
                </View>
              </>
            ) : (
              <>
                <View className="flex-row items-center gap-2 flex-1 mr-2">
                  <View className="w-7 h-7 rounded-full bg-streakSoft items-center justify-center">
                    <Flame size={15} color={theme.colors.streak} />
                  </View>
                  <Text className="text-xs font-bold text-streak flex-1" numberOfLines={1}>
                    Học ngay để duy trì ngọn lửa!
                  </Text>
                </View>
                <TouchableOpacity
                  className="bg-primary px-3 py-1.5 rounded-xl shadow-xs"
                  onPress={() => {
                    if (continueCourseData?.id) {
                      router.push({
                        pathname: '/course/[courseId]',
                        params: { courseId: continueCourseData.id },
                      })
                    } else {
                      router.push('/(tabs)/courses')
                    }
                  }}
                  activeOpacity={0.8}
                >
                  <Text className="text-xs font-bold text-white">Học ngay</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>

        <View className="flex-row justify-between items-center mb-3">
          <Text className="text-base font-extrabold text-textPrimary tracking-tight">Khóa học đề xuất</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/courses')}>
            <Text className="text-xs font-bold text-primary">Xem tất cả</Text>
          </TouchableOpacity>
        </View>

        {coursesLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : courses.length > 0 ? (
          courses.slice(0, 3).map((item) => (
            <TouchableOpacity
              key={item._id}
              className="flex-row items-center bg-surface p-4 rounded-3xl border border-border/80 mb-2.5 shadow-xs"
              activeOpacity={0.7}
              onPress={() => {
                const cId = item._id
                if (cId) {
                  router.push({
                    pathname: '/course/[courseId]',
                    params: { courseId: cId },
                  })
                }
              }}
            >
              <View className="flex-1 mr-2">
                <View className="flex-row items-center gap-2 mb-1.5">
                  <View className="bg-primarySoft px-2.5 py-0.5 rounded-lg">
                    <Text className="text-[10px] font-extrabold text-primary">{item.category || 'TOEIC'}</Text>
                  </View>
                  {item.target_score ? (
                    <Text className="text-[10px] font-bold text-success">
                      Mục tiêu {item.target_score}+
                    </Text>
                  ) : null}
                </View>
                <Text className="text-sm font-extrabold text-textPrimary leading-5 mb-1.5" numberOfLines={2}>
                  {item.title}
                </Text>
                <View className="flex-row items-center gap-3">
                  <Text className="text-xs text-textTertiary">
                    {item.total_lessons} bài học
                  </Text>
                  <View className="flex-row items-center gap-1">
                    <Star size={12} color={theme.colors.warning} fill={theme.colors.warning} />
                    <Text className="text-xs font-bold text-textPrimary">{item.rating_avg || 5}</Text>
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

        <View className="flex-row justify-between items-center mt-3 mb-3">
          <Text className="text-base font-extrabold text-textPrimary tracking-tight">Bảng xếp hạng tuần</Text>
          <TouchableOpacity onPress={() => router.push('/leaderboard')}>
            <Text className="text-xs font-bold text-primary">Xem tất cả</Text>
          </TouchableOpacity>
        </View>

        {lbLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : leaderboard.length > 0 ? (
          <View className="bg-surface rounded-3xl border border-border/80 p-2 mb-4 shadow-xs">
            {leaderboard.slice(0, 3).map((entry, idx) => (
              <TouchableOpacity
                key={entry.user_id}
                className={`flex-row items-center p-3 rounded-2xl ${idx !== 0 ? 'border-t border-surfaceSubtle' : ''}`}
                activeOpacity={0.8}
                onPress={() => router.push('/leaderboard')}
              >
                <View
                  className={`w-7 h-7 rounded-full items-center justify-center mr-3 ${
                    idx === 0
                      ? 'bg-amber-100 border border-amber-300'
                      : idx === 1
                        ? 'bg-slate-100 border border-slate-300'
                        : idx === 2
                          ? 'bg-orange-100 border border-orange-300'
                          : 'bg-surfaceSubtle'
                  }`}
                >
                  <Text
                    className={`text-xs font-black ${
                      idx === 0 ? 'text-amber-800' : idx === 1 ? 'text-slate-700' : 'text-orange-800'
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
