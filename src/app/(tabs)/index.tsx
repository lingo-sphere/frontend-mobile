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
  const { data: dailyActivities = [], refetch: refetchActivities } = useMyDailyActivitiesQuery()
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

        {!user?.placement_test_score && (
          <TouchableOpacity
            className="bg-[#4338ca] rounded-2xl p-4 mb-5 border border-[#3730a3]"
            onPress={() => router.push('/toeic')}
            activeOpacity={0.88}
          >
            <View className="flex-row items-center justify-between mb-1.5">
              <View className="flex-row items-center gap-1.5 bg-white/20 px-2 py-0.5 rounded-full">
                <Sparkles size={12} color="#ffffff" />
                <Text className="text-[10px] font-bold text-white">ĐÁNH GIÁ ĐẦU VÀO</Text>
              </View>
              <Text className="text-xs text-white/80">60 phút • Chuẩn ETS</Text>
            </View>
            <Text className="text-base font-bold text-white mb-1">
              Khám phá trình độ TOEIC hiện tại của bạn
            </Text>
            <Text className="text-xs text-white/80 leading-4 mb-3">
              Làm bài kiểm tra phân loại nhanh để AI gợi ý lộ trình học tập tối ưu hóa điểm số.
            </Text>
            <View className="flex-row items-center justify-between">
              <Text className="text-xs font-semibold text-[#86efac]">
                Phân tích điểm Listening & Reading
              </Text>
              <View className="flex-row items-center gap-1 bg-white px-3 py-1.5 rounded-lg">
                <Text className="text-xs font-bold text-[#4338ca]">Bắt đầu thi</Text>
                <ArrowRight size={13} color="#4338ca" />
              </View>
            </View>
          </TouchableOpacity>
        )}

        {continueCourseData && (
          <View className="bg-card rounded-2xl p-4 border border-border mb-5">
            <View className="flex-row items-center justify-between mb-2.5">
              <View className="flex-row items-center gap-2">
                <View className="w-8 h-8 rounded-lg bg-primarySoft items-center justify-center">
                  <Play size={16} color={theme.colors.primary} />
                </View>
                <Text className="text-xs font-bold text-textPrimary">Tiếp tục bài học</Text>
              </View>
              <View className="bg-[#ecfdf5] px-2 py-0.5 rounded-full">
                <Text className="text-[10px] font-bold text-[#059669]">
                  {continueCourseData.progress}% Hoàn thành
                </Text>
              </View>
            </View>
            <Text className="text-base font-bold text-textPrimary mb-1" numberOfLines={1}>
              {continueCourseData.title}
            </Text>
            <Text className="text-xs text-textSecondary mb-3" numberOfLines={1}>
              {continueCourseData.description}
            </Text>
            <View className="w-full h-2 rounded-full bg-border overflow-hidden mb-3">
              <View
                className="h-full bg-primary rounded-full"
                style={{ width: `${continueCourseData.progress}%` }}
              />
            </View>
            <TouchableOpacity
              className="flex-row items-center justify-center gap-1.5 bg-primary py-2.5 rounded-xl"
              onPress={() => {
                if (continueCourseData.id) {
                  router.push({ pathname: '/course/[courseId]', params: { courseId: continueCourseData.id } })
                }
              }}
              activeOpacity={0.85}
            >
              <Text className="text-xs font-bold text-white">Vào học ngay</Text>
              <ArrowRight size={14} color="#ffffff" />
            </TouchableOpacity>
          </View>
        )}

        <View className="bg-card rounded-2xl p-4 border border-border mb-5">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2">
              <View className="w-8 h-8 rounded-lg bg-[#ecfdf5] items-center justify-center">
                <CheckCircle2 size={18} color="#059669" />
              </View>
              <Text className="text-sm font-bold text-textPrimary">Mục tiêu học hôm nay</Text>
            </View>
            <Text className="text-xs font-semibold text-textTertiary">
              {Object.values(completedTasks).filter(Boolean).length}/3 hoàn thành
            </Text>
          </View>
          <View className="gap-2">
            {[
              { key: 'vocab', title: 'Học 10 từ vựng Flashcard SRS', route: '/(tabs)/vocabulary', time: '10 phút' },
              { key: 'listening', title: 'Luyện nghe TOEIC Part 1 & Part 2', route: '/toeic/index', time: '15 phút' },
              { key: 'quiz', title: 'Bài tập trắc nghiệm ngữ pháp', route: '/(tabs)/practice', time: '10 phút' },
            ].map((task) => {
              const isDone = completedTasks[task.key]
              return (
                <View
                  key={task.key}
                  className={`flex-row items-center justify-between p-3 rounded-xl border ${
                    isDone ? 'bg-[#f0fdf4] border-[#bbf7d0]' : 'bg-surface border-border'
                  }`}
                >
                  <TouchableOpacity
                    className="flex-row items-center flex-1 mr-2"
                    onPress={() => setCompletedTasks((prev) => ({ ...prev, [task.key]: !prev[task.key] }))}
                    activeOpacity={0.7}
                  >
                    <View
                      className={`w-5 h-5 rounded items-center justify-center mr-2.5 border ${
                        isDone ? 'bg-[#059669] border-[#059669]' : 'border-[#94a3b8]'
                      }`}
                    >
                      {isDone && <CheckCircle2 size={14} color="#ffffff" />}
                    </View>
                    <View className="flex-1">
                      <Text
                        className={`text-xs font-semibold ${
                          isDone ? 'line-through text-textTertiary' : 'text-textPrimary'
                        }`}
                      >
                        {task.title}
                      </Text>
                      <Text className="text-[10px] text-textTertiary">{task.time}</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    className="bg-primaryLight px-2.5 py-1 rounded-lg"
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
                    <Text className="text-[10px] font-bold text-primary">Làm ngay</Text>
                  </TouchableOpacity>
                </View>
              )
            })}
          </View>
        </View>

        <View className="bg-card rounded-2xl p-4 border border-border mb-6">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2">
              <View className="w-8 h-8 rounded-lg bg-[#fff7ed] items-center justify-center">
                <Calendar size={18} color="#ea580c" />
              </View>
              <View>
                <Text className="text-sm font-bold text-textPrimary">Chuỗi 35 ngày hoạt động</Text>
                <Text className="text-[10px] text-textTertiary">Tần suất học tập tích cực gần đây</Text>
              </View>
            </View>
            <View className="flex-row items-center gap-1 bg-streakSoft px-2 py-0.5 rounded-full">
              <Flame size={12} color={theme.colors.streak} />
              <Text className="text-xs font-bold text-streak">{streakCount} ngày</Text>
            </View>
          </View>

          <View className="flex-row flex-wrap gap-1.5 justify-between py-1">
            {heatmapDays.map((item, idx) => (
              <View
                key={item.date}
                className={`w-[11.5%] aspect-square rounded items-center justify-center border ${
                  item.isToday
                    ? 'border-2 border-primary bg-[#059669]'
                    : item.active
                      ? 'bg-[#10b981] border-[#059669]'
                      : 'bg-surface border-border'
                }`}
              >
                <Text
                  className={`text-[9px] font-semibold ${
                    item.active || item.isToday ? 'text-white' : 'text-textTertiary'
                  }`}
                >
                  {item.dayNum}
                </Text>
              </View>
            ))}
          </View>

          <View className="flex-row items-center justify-end gap-3 mt-3 pt-2 border-t border-border">
            <View className="flex-row items-center gap-1">
              <View className="w-2.5 h-2.5 rounded bg-surface border border-border" />
              <Text className="text-[10px] text-textTertiary">Chưa học</Text>
            </View>
            <View className="flex-row items-center gap-1">
              <View className="w-2.5 h-2.5 rounded bg-[#10b981]" />
              <Text className="text-[10px] text-textTertiary">Đã học</Text>
            </View>
            <View className="flex-row items-center gap-1">
              <View className="w-2.5 h-2.5 rounded bg-[#059669] border border-primary" />
              <Text className="text-[10px] text-textTertiary">Hôm nay</Text>
            </View>
          </View>
        </View>

        <View className="flex-row justify-between items-center mt-2 mb-2">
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
