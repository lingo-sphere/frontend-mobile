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
import { Image as ExpoImage } from 'expo-image'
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
  ArrowRight,
  Star,
  Clock,
  Headphones,
  Check,
} from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useAllCoursesQuery, useEnrolledCoursesQuery } from '@/features/courses/hooks/use.courses.query'
import { useLeaderboardQuery } from '@/features/leaderboard/hooks/use.leaderboard.query'
import { useMyDailyActivitiesQuery } from '@/features/user/hooks/use.user.query'
import { userService } from '@/features/user/services/user.service'
import { theme } from '@/styles/theme'

export default function DashboardScreen() {
  const router = useRouter()
  const { t, i18n } = useTranslation()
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
      setFreezeSuccess(t('dashboard.freezeSuccess'))
      await checkAuth()
    } catch {
      setFreezeSuccess(t('dashboard.freezeFailed'))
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
        title: courseObj?.title || t('dashboard.studyContinue'),
        description: courseObj?.description || t('dashboard.continueCourseTitle'),
        progress: enrollment.progress_percent ?? 0,
      }
    }
    if (courses && courses.length > 0) {
      const course = courses[0]
      return {
        id: course._id,
        title: course.title,
        description: course.description || t('courses.screenSubtitle'),
        progress: 0,
      }
    }
    return null
  }, [enrolledCourses, courses, t])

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
    <SafeAreaView className="flex-1 bg-emerald-600" edges={['top']}>
      <View className="flex-1 bg-background">
        <ScrollView
          contentContainerClassName="pb-36"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#ffffff" colors={[theme.colors.primary]} />
          }
        >
          <View className="bg-emerald-600 px-5 pt-3 pb-12 rounded-b-[36px] shadow-sm">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center flex-1 mr-3">
                <TouchableOpacity
                  onPress={() => router.push('/(tabs)/profile')}
                  activeOpacity={0.8}
                  className="mr-3.5 relative"
                >
                  {user?.avatar_url ? (
                    <ExpoImage
                      source={{ uri: user.avatar_url }}
                      className="w-13 h-13 rounded-full border-2 border-white/80 shadow-xs"
                      contentFit="cover"
                    />
                  ) : (
                    <View className="w-13 h-13 rounded-full bg-white/20 border-2 border-white/80 items-center justify-center shadow-xs">
                      <Text className="text-lg font-black text-white">
                        {user?.full_name ? user.full_name.charAt(0).toUpperCase() : 'L'}
                      </Text>
                    </View>
                  )}
                  <View className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-300 border-2 border-emerald-600" />
                </TouchableOpacity>

                <View className="flex-1">
                  <View className="flex-row items-center gap-1.5 mb-1 bg-white/15 self-start px-2.5 py-0.5 rounded-full border border-white/20">
                    <View className="w-1.5 h-1.5 rounded-full bg-emerald-300" />
                    <Text className="text-[10px] font-black text-white tracking-wider uppercase">
                      {t('dashboard.readyToLearn')}
                    </Text>
                  </View>
                  <Text className="text-xl font-black text-white tracking-tight" numberOfLines={1}>
                    {user?.full_name ? t('dashboard.greetingWithUser', { name: user.full_name }) : t('dashboard.greetingDefault')}
                  </Text>
                </View>
              </View>

              <View className="flex-row items-center gap-2">
                <TouchableOpacity
                  onPress={() => router.push('/community')}
                  className="w-10 h-10 rounded-2xl bg-white/20 border border-white/30 items-center justify-center shadow-xs"
                  activeOpacity={0.7}
                >
                  <MessageCircle size={19} color="#ffffff" />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => router.push('/notifications')}
                  className="w-10 h-10 rounded-2xl bg-white/20 border border-white/30 items-center justify-center shadow-xs relative"
                  activeOpacity={0.7}
                >
                  <Bell size={19} color="#ffffff" />
                  <View className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => router.push(user ? '/cart' : '/(auth)/login')}
                  className="w-10 h-10 rounded-2xl bg-white/20 border border-white/30 items-center justify-center shadow-xs"
                  activeOpacity={0.7}
                >
                  <ShoppingCart size={19} color="#ffffff" />
                </TouchableOpacity>
                {isPremium && (
                  <View className="flex-row items-center bg-amber-400 px-2.5 py-1.5 rounded-2xl shadow-xs">
                    <Crown size={12} color="#78350f" />
                    <Text className="text-[10px] font-black text-amber-950 ml-1 tracking-wider">VIP</Text>
                  </View>
                )}
              </View>
            </View>
          </View>

          <View className="px-5 -mt-8 mb-5">
            <View className="bg-surface rounded-3xl p-4 shadow-md shadow-emerald-950/10 border border-slate-100">
              <View className="flex-row items-center justify-between">
                <View className="flex-1 items-center">
                  <View className="w-11 h-11 rounded-2xl bg-orange-500/10 items-center justify-center mb-1.5 border border-orange-500/15">
                    <Flame size={22} color="#ea580c" />
                  </View>
                  <Text className="text-xl font-black text-slate-900 tracking-tight">{streakCount}</Text>
                  <Text className="text-[11px] font-bold text-orange-600 mt-0.5">{t('dashboard.dayStreakTitle')}</Text>
                </View>

                <View className="w-[1px] h-10 bg-slate-100" />

                <View className="flex-1 items-center">
                  <View className="w-11 h-11 rounded-2xl bg-amber-500/10 items-center justify-center mb-1.5 border border-amber-500/15">
                    <Zap size={22} color="#d97706" />
                  </View>
                  <Text className="text-xl font-black text-slate-900 tracking-tight">{xpCount.toLocaleString('vi-VN')}</Text>
                  <Text className="text-[11px] font-bold text-amber-600 mt-0.5">{t('dashboard.xpTitle')}</Text>
                </View>

                <View className="w-[1px] h-10 bg-slate-100" />

                <View className="flex-1 items-center">
                  <View className="w-11 h-11 rounded-2xl bg-emerald-500/10 items-center justify-center mb-1.5 border border-emerald-500/15">
                    <Award size={22} color="#059669" />
                  </View>
                  <Text className="text-xl font-black text-slate-900 tracking-tight">{user?.level || 'A1'}</Text>
                  <Text className="text-[11px] font-bold text-emerald-600 mt-0.5">{t('dashboard.levelTitle')}</Text>
                </View>
              </View>

              <View className="mt-3.5 pt-3 border-t border-slate-100 flex-row items-center justify-between">
                <View className="flex-row items-center gap-2 flex-1 mr-2">
                  <View className="w-2 h-2 rounded-full bg-emerald-500" />
                  <Text className="text-xs font-bold text-slate-600 flex-1" numberOfLines={1}>
                    {streakCount > 0 ? t('dashboard.litUp') : t('dashboard.keepStreakMsg')}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => router.push('/leaderboard')}
                  className="flex-row items-center gap-1 bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-200/60"
                  activeOpacity={0.7}
                >
                  <Text className="text-[11px] font-black text-primary">{t('dashboard.viewAllLeaderboard')}</Text>
                  <ChevronRight size={12} color={theme.colors.primary} />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View className="px-5">
            <View className="mb-2.5">
              <Text className="text-sm font-black text-slate-900 tracking-tight">{t('dashboard.quickUtilitiesTitle')}</Text>
            </View>

            <View className="flex-row justify-between mb-5 gap-2.5">
              <TouchableOpacity
                className="flex-1 items-center bg-surface py-3.5 px-2 rounded-2xl border border-slate-100 shadow-xs"
                onPress={() => router.push('/progress')}
                activeOpacity={0.8}
              >
                <View className="w-11 h-11 rounded-2xl items-center justify-center mb-2 bg-emerald-500/10 border border-emerald-500/15">
                  <TrendingUp size={20} color="#059669" />
                </View>
                <Text className="text-xs font-black text-slate-800" numberOfLines={1}>{t('nav.progress')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                className="flex-1 items-center bg-surface py-3.5 px-2 rounded-2xl border border-slate-100 shadow-xs"
                onPress={() => router.push('/roadmap')}
                activeOpacity={0.8}
              >
                <View className="w-11 h-11 rounded-2xl items-center justify-center mb-2 bg-sky-500/10 border border-sky-500/15">
                  <Compass size={20} color="#0284c7" />
                </View>
                <Text className="text-xs font-black text-slate-800" numberOfLines={1}>{t('dashboard.roadmap')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                className="flex-1 items-center bg-surface py-3.5 px-2 rounded-2xl border border-slate-100 shadow-xs"
                onPress={() => router.push('/notes')}
                activeOpacity={0.8}
              >
                <View className="w-11 h-11 rounded-2xl items-center justify-center mb-2 bg-amber-500/10 border border-amber-500/15">
                  <FileEdit size={20} color="#d97706" />
                </View>
                <Text className="text-xs font-black text-slate-800" numberOfLines={1}>{t('dashboard.notes')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                className="flex-1 items-center bg-surface py-3.5 px-2 rounded-2xl border border-slate-100 shadow-xs"
                onPress={() => router.push('/ai/translate')}
                activeOpacity={0.8}
              >
                <View className="w-11 h-11 rounded-2xl items-center justify-center mb-2 bg-purple-500/10 border border-purple-500/15 relative">
                  <Languages size={20} color="#9333ea" />
                  <View className="absolute -top-1 -right-1 bg-purple-600 px-1 py-0.2 rounded-full">
                    <Text className="text-[8px] font-black text-white">AI</Text>
                  </View>
                </View>
                <Text className="text-xs font-black text-slate-800" numberOfLines={1}>{t('dashboard.aiTranslate')}</Text>
              </TouchableOpacity>
            </View>

            <View className="bg-sky-50/70 rounded-3xl p-4 mb-5 border border-sky-200/60 shadow-xs flex-row items-center justify-between">
              <View className="flex-row items-center flex-1 mr-3">
                <View className="w-10 h-10 rounded-2xl bg-white items-center justify-center mr-3 border border-sky-200/80 shadow-xs">
                  <ShieldCheck size={22} color="#0284c7" />
                </View>
                <View className="flex-1">
                  <Text className="text-xs font-black text-sky-900">{t('dashboard.streakFreezeTitle')}</Text>
                  <Text className="text-[11px] text-sky-700 mt-0.5">{t('dashboard.streakFreezeDesc')}</Text>
                </View>
              </View>
              <TouchableOpacity
                className="bg-white px-4 py-2 rounded-xl border border-sky-300 shadow-xs"
                onPress={handleStreakFreeze}
                disabled={freezeLoading}
                activeOpacity={0.8}
              >
                {freezeLoading ? (
                  <ActivityIndicator size="small" color="#0284c7" />
                ) : (
                  <Text className="text-xs font-black text-sky-800">{t('dashboard.freezeButton')}</Text>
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
                onPress={() => router.push('/placement-test' as never)}
                activeOpacity={0.9}
              >
                <View className="flex-row items-center justify-between mb-2.5">
                  <View className="flex-row items-center gap-1.5 bg-emerald-500/20 px-3 py-1 rounded-full border border-emerald-500/30">
                    <Sparkles size={12} color="#34d399" />
                    <Text className="text-[10px] font-black text-emerald-300 tracking-wider uppercase">
                      {t('dashboard.diagnosticBadge')}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1">
                    <Clock size={12} color="#94a3b8" />
                    <Text className="text-xs font-medium text-slate-300">{t('dashboard.diagnosticTime')}</Text>
                  </View>
                </View>
                <Text className="text-lg font-black text-white mb-1.5 leading-6">
                  {t('dashboard.diagnosticTitle')}
                </Text>
                <Text className="text-xs text-slate-300 leading-4 mb-4">
                  {t('dashboard.diagnosticDesc')}
                </Text>
                <View className="flex-row items-center justify-between pt-3 border-t border-slate-800">
                  <Text className="text-xs font-bold text-emerald-400">
                    {t('dashboard.diagnosticSub')}
                  </Text>
                  <View className="flex-row items-center gap-1.5 bg-primary px-4 py-2 rounded-xl shadow-xs">
                    <Text className="text-xs font-bold text-white">{t('dashboard.startDiagnostic')}</Text>
                    <ArrowRight size={14} color="#ffffff" />
                  </View>
                </View>
              </TouchableOpacity>
            )}

            {continueCourseData && (
              <View className="bg-surface rounded-3xl p-5 border border-emerald-500/20 mb-5 shadow-sm">
                <View className="flex-row items-center justify-between mb-3.5">
                  <View className="flex-row items-center gap-2">
                    <View className="w-8 h-8 rounded-xl bg-primary/10 items-center justify-center border border-primary/20">
                      <Play size={14} color={theme.colors.primary} />
                    </View>
                    <Text className="text-xs font-black text-primary uppercase tracking-wider">{t('dashboard.continueCourseTitle')}</Text>
                  </View>
                  <View className="bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                    <Text className="text-[11px] font-black text-emerald-700">
                      {t('dashboard.percentCompleted', { percent: continueCourseData.progress })}
                    </Text>
                  </View>
                </View>

                <Text className="text-base font-black text-slate-900 mb-1 leading-6" numberOfLines={2}>
                  {continueCourseData.title}
                </Text>
                <Text className="text-xs text-slate-500 mb-4 leading-5" numberOfLines={2}>
                  {continueCourseData.description}
                </Text>

                <View className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden mb-4">
                  <View
                    className="h-full bg-primary rounded-full"
                    style={{ width: `${Math.max(continueCourseData.progress, 5)}%` }}
                  />
                </View>

                <TouchableOpacity
                  className="flex-row items-center justify-center gap-2 bg-primary py-3.5 rounded-2xl shadow-sm"
                  onPress={() => {
                    if (continueCourseData.id) {
                      router.push({ pathname: '/course/[courseId]', params: { courseId: continueCourseData.id } })
                    }
                  }}
                  activeOpacity={0.88}
                >
                  <Text className="text-sm font-black text-white">{t('dashboard.studyNow')}</Text>
                  <ArrowRight size={16} color="#ffffff" />
                </TouchableOpacity>
              </View>
            )}

            <View className="bg-surface rounded-3xl p-5 border border-slate-100 mb-5 shadow-sm">
              <View className="flex-row items-center justify-between mb-3">
                <View className="flex-row items-center gap-2">
                  <View className="w-8 h-8 rounded-xl bg-emerald-500/10 items-center justify-center border border-emerald-500/20">
                    <CheckCircle2 size={18} color="#059669" />
                  </View>
                  <Text className="text-base font-black text-slate-900">{t('dashboard.dailyTasksSub')}</Text>
                </View>
                <View className="bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                  <Text className="text-xs font-black text-emerald-700">
                    {t('dashboard.goalsCompleted', { count: completedGoalsCount, total: 3 })}
                  </Text>
                </View>
              </View>

              <View className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden mb-3.5">
                <View
                  className="h-full bg-emerald-500 rounded-full"
                  style={{ width: `${(completedGoalsCount / 3) * 100}%` }}
                />
              </View>

              <View className="gap-2.5">
                {[
                  { key: 'vocab', title: t('dashboard.taskVocab'), time: t('dashboard.minutesUnit', { count: 10 }), icon: Layers, iconColor: '#d97706', iconBg: 'bg-amber-500/10' },
                  { key: 'listening', title: t('dashboard.taskListening'), time: t('dashboard.minutesUnit', { count: 15 }), icon: Headphones, iconColor: '#0284c7', iconBg: 'bg-sky-500/10' },
                  { key: 'quiz', title: t('dashboard.taskQuiz'), time: t('dashboard.minutesUnit', { count: 10 }), icon: FileText, iconColor: '#9333ea', iconBg: 'bg-purple-500/10' },
                ].map((task) => {
                  const isDone = completedTasks[task.key]
                  const TaskIcon = task.icon
                  return (
                    <View
                      key={task.key}
                      className={`flex-row items-center justify-between p-3.5 rounded-2xl border transition-all ${
                        isDone ? 'bg-emerald-50/50 border-emerald-200/70' : 'bg-slate-50/70 border-slate-200/70'
                      }`}
                    >
                      <TouchableOpacity
                        className="flex-row items-center flex-1 mr-2"
                        onPress={() => setCompletedTasks((prev) => ({ ...prev, [task.key]: !prev[task.key] }))}
                        activeOpacity={0.7}
                      >
                        <View
                          className={`w-6 h-6 rounded-full items-center justify-center mr-3 border ${
                            isDone ? 'bg-emerald-600 border-emerald-600' : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isDone && <CheckCircle2 size={14} color="#ffffff" />}
                        </View>

                        <View className={`w-8 h-8 rounded-xl ${task.iconBg} items-center justify-center mr-2.5`}>
                          <TaskIcon size={16} color={task.iconColor} />
                        </View>

                        <View className="flex-1">
                          <Text
                            className={`text-xs font-black ${
                              isDone ? 'line-through text-slate-400' : 'text-slate-900'
                            }`}
                            numberOfLines={1}
                          >
                            {task.title}
                          </Text>
                          <Text className="text-[11px] text-slate-500 mt-0.5">{task.time}</Text>
                        </View>
                      </TouchableOpacity>

                      <TouchableOpacity
                        className={`px-3 py-1.5 rounded-xl border shadow-xs ${
                          isDone
                            ? 'bg-emerald-100 border-emerald-200'
                            : 'bg-white border-slate-200'
                        }`}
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
                        <Text className={`text-xs font-black ${isDone ? 'text-emerald-700' : 'text-primary'}`}>
                          {isDone ? '✓' : t('dashboard.doNow')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )
                })}
              </View>
            </View>

            <View className="mb-2.5">
              <Text className="text-base font-black text-slate-900 tracking-tight">{t('dashboard.smartPracticeTitle')}</Text>
            </View>

            <View className="flex-row flex-wrap justify-between gap-y-3 mb-5">
              <TouchableOpacity
                className="w-[48.5%] bg-surface rounded-2xl p-4 border border-slate-100 shadow-xs"
                onPress={() => router.push('/(tabs)/vocabulary')}
                activeOpacity={0.8}
              >
                <View className="w-10 h-10 rounded-2xl bg-amber-500/15 items-center justify-center mb-2.5">
                  <Layers size={20} color="#d97706" />
                </View>
                <Text className="text-sm font-black text-slate-900 mb-1" numberOfLines={1}>{t('dashboard.vocabFlashcardTitle')}</Text>
                <Text className="text-[11px] text-slate-500 leading-4" numberOfLines={2}>{t('dashboard.vocabFlashcardDesc')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                className="w-[48.5%] bg-surface rounded-2xl p-4 border border-slate-100 shadow-xs"
                onPress={() => router.push('/(tabs)/courses')}
                activeOpacity={0.8}
              >
                <View className="w-10 h-10 rounded-2xl bg-emerald-500/15 items-center justify-center mb-2.5">
                  <BookOpen size={20} color="#059669" />
                </View>
                <Text className="text-sm font-black text-slate-900 mb-1" numberOfLines={1}>{t('dashboard.coursesCardTitle')}</Text>
                <Text className="text-[11px] text-slate-500 leading-4" numberOfLines={2}>{t('dashboard.coursesCardDesc')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                className="w-[48.5%] bg-surface rounded-2xl p-4 border border-slate-100 shadow-xs"
                onPress={() => router.push('/(tabs)/practice')}
                activeOpacity={0.8}
              >
                <View className="w-10 h-10 rounded-2xl bg-purple-500/15 items-center justify-center mb-2.5">
                  <Sparkles size={20} color="#9333ea" />
                </View>
                <Text className="text-sm font-black text-slate-900 mb-1" numberOfLines={1}>{t('dashboard.aiSkillsTitle')}</Text>
                <Text className="text-[11px] text-slate-500 leading-4" numberOfLines={2}>{t('dashboard.aiSkillsDesc')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                className="w-[48.5%] bg-surface rounded-2xl p-4 border border-slate-100 shadow-xs"
                onPress={() => router.push('/toeic')}
                activeOpacity={0.8}
              >
                <View className="w-10 h-10 rounded-2xl bg-sky-500/15 items-center justify-center mb-2.5">
                  <FileText size={20} color="#0284c7" />
                </View>
                <Text className="text-sm font-black text-slate-900 mb-1" numberOfLines={1}>{t('dashboard.toeicRoomTitle')}</Text>
                <Text className="text-[11px] text-slate-500 leading-4" numberOfLines={2}>{t('dashboard.toeicRoomDesc')}</Text>
              </TouchableOpacity>
            </View>

            <View className="bg-surface rounded-3xl p-5 border border-slate-100 mb-5 shadow-sm">
              <View className="flex-row items-center justify-between mb-4">
                <View className="flex-row items-center gap-2.5">
                  <View className="w-11 h-11 rounded-2xl bg-orange-500/10 items-center justify-center border border-orange-500/20">
                    <Flame size={22} color="#ea580c" />
                  </View>
                  <View>
                    <Text className="text-base font-black text-slate-900">{t('dashboard.studyCalendarTitle')}</Text>
                    <Text className="text-[11px] text-slate-500">{t('dashboard.studyCalendarDesc')}</Text>
                  </View>
                </View>
                <View className="flex-row items-center gap-1.5 bg-orange-500/10 px-3 py-1.5 rounded-full border border-orange-500/20">
                  <Flame size={14} color="#ea580c" />
                  <Text className="text-xs font-black text-orange-700">{streakCount} {t('common.streakDays')}</Text>
                </View>
              </View>

              <View className="flex-row gap-2.5 mb-4">
                <View className="flex-1 bg-emerald-500/10 border border-emerald-500/15 rounded-2xl p-2.5 items-center">
                  <Text className="text-[10px] font-extrabold text-emerald-800 uppercase tracking-wider">{t('dashboard.calendarStudied')}</Text>
                  <Text className="text-sm font-black text-emerald-950 mt-0.5">{calendarData.activeDaysCount} {t('common.streakDays')}</Text>
                </View>
                <View className="flex-1 bg-sky-500/10 border border-sky-500/15 rounded-2xl p-2.5 items-center">
                  <Text className="text-[10px] font-extrabold text-sky-800 uppercase tracking-wider">{t('dashboard.calendarDiligence')}</Text>
                  <Text className="text-sm font-black text-sky-950 mt-0.5">{calendarData.completionRate}%</Text>
                </View>
                <View className={`flex-1 ${calendarData.todayStudied ? 'bg-emerald-500/10 border-emerald-500/15' : 'bg-orange-500/10 border-orange-500/15'} border rounded-2xl p-2.5 items-center`}>
                  <Text className="text-[10px] font-extrabold text-slate-600 uppercase tracking-wider">{t('dashboard.calendarToday')}</Text>
                  <Text
                    className={`text-sm font-black mt-0.5 ${
                      calendarData.todayStudied ? 'text-emerald-700' : 'text-orange-700'
                    }`}
                  >
                    {calendarData.todayStudied ? t('dashboard.calendarStudied') : t('dashboard.calendarNotStudied')}
                  </Text>
                </View>
              </View>

              <View className="flex-row justify-between mb-2.5 px-1 items-center">
                {(i18n.language === 'en' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']).map((label, idx) => {
                  const isTodayCol = (new Date().getDay() + 6) % 7 === idx
                  return (
                    <View key={label} className="w-[12%] items-center justify-center">
                      {isTodayCol ? (
                        <View className="bg-emerald-500/10 px-1.5 py-0.5 rounded-md">
                          <Text className="text-[11px] font-black text-primary">{label}</Text>
                        </View>
                      ) : (
                        <Text className="text-[11px] font-bold text-slate-400">{label}</Text>
                      )}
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
                              ? 'bg-emerald-600 border-2 border-emerald-300 shadow-sm'
                              : 'bg-orange-50 border-2 border-orange-500 shadow-xs'
                            : item.active
                              ? 'bg-emerald-500 border border-emerald-600/30 shadow-xs'
                              : item.isFuture
                                ? 'bg-surface border border-dashed border-slate-200/80 opacity-40'
                                : 'bg-slate-50 border border-slate-200/50'
                        }`}
                      >
                        <Text
                          className={`text-xs ${
                            item.isToday
                              ? item.active
                                ? 'font-black text-white'
                                : 'font-black text-orange-600'
                              : item.active
                                ? 'font-bold text-white'
                                : item.isFuture
                                  ? 'font-medium text-slate-400'
                                  : 'font-semibold text-slate-500'
                          }`}
                        >
                          {item.dayNum}
                        </Text>
                        {item.active && (
                          <View className="mt-0.5">
                            <Check size={8} color="#ffffff" strokeWidth={3.5} />
                          </View>
                        )}
                        {item.isToday && !item.active && (
                          <View className="mt-0.5">
                            <Flame size={10} color="#ea580c" />
                          </View>
                        )}
                      </View>
                    ))}
                  </View>
                ))}
              </View>

              <View className="flex-row items-center justify-between mt-4 pt-3 border-t border-slate-100 flex-wrap gap-y-2 px-1">
                <View className="flex-row items-center gap-1.5">
                  <View className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <Text className="text-[10px] font-bold text-slate-500">{t('dashboard.calendarStudied')}</Text>
                </View>
                <View className="flex-row items-center gap-1.5">
                  <View className="w-2.5 h-2.5 rounded-full bg-orange-50 border border-orange-500" />
                  <Text className="text-[10px] font-bold text-slate-500">{t('dashboard.calendarToday')}</Text>
                </View>
                <View className="flex-row items-center gap-1.5">
                  <View className="w-2.5 h-2.5 rounded-full bg-slate-100 border border-slate-300" />
                  <Text className="text-[10px] font-bold text-slate-500">{t('dashboard.calendarNotStudied')}</Text>
                </View>
                <View className="flex-row items-center gap-1.5">
                  <View className="w-2.5 h-2.5 rounded-full border border-dashed border-slate-300" />
                  <Text className="text-[10px] font-bold text-slate-500">{t('dashboard.calendarUpcoming')}</Text>
                </View>
              </View>

              <View className="mt-4 pt-3.5 border-t border-slate-100 flex-row items-center justify-between">
                {calendarData.todayStudied ? (
                  <>
                    <View className="flex-row items-center gap-2.5 flex-1 mr-2">
                      <View className="w-8 h-8 rounded-full bg-emerald-500/15 items-center justify-center">
                        <CheckCircle2 size={16} color="#059669" />
                      </View>
                      <Text className="text-xs font-black text-emerald-800 flex-1" numberOfLines={1}>
                        {t('dashboard.todayCompletedMsg')}
                      </Text>
                    </View>
                    <View className="bg-emerald-500/15 px-3 py-1.5 rounded-xl border border-emerald-500/20">
                      <Text className="text-[11px] font-black text-emerald-800">{t('dashboard.litUp')}</Text>
                    </View>
                  </>
                ) : (
                  <>
                    <View className="flex-row items-center gap-2.5 flex-1 mr-2">
                      <View className="w-8 h-8 rounded-full bg-orange-500/15 items-center justify-center">
                        <Flame size={16} color="#ea580c" />
                      </View>
                      <Text className="text-xs font-black text-orange-800 flex-1" numberOfLines={1}>
                        {t('dashboard.keepStreakMsg')}
                      </Text>
                    </View>
                    <TouchableOpacity
                      className="bg-primary px-4 py-2.5 rounded-xl shadow-xs"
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
                      <Text className="text-xs font-black text-white">{t('dashboard.studyNow')}</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </View>

            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-base font-black text-slate-900 tracking-tight">{t('dashboard.recommendedCourses')}</Text>
              <TouchableOpacity onPress={() => router.push('/(tabs)/courses')}>
                <Text className="text-xs font-black text-primary">{t('common.viewAll')}</Text>
              </TouchableOpacity>
            </View>

            {coursesLoading ? (
              <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
            ) : courses.length > 0 ? (
              courses.slice(0, 3).map((item) => (
                <TouchableOpacity
                  key={item._id}
                  className="flex-row items-center bg-surface p-4 rounded-3xl border border-slate-100 mb-2.5 shadow-xs"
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
                      <View className="bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-100">
                        <Text className="text-[10px] font-black text-primary">{item.category || 'TOEIC'}</Text>
                      </View>
                      {item.target_score ? (
                        <Text className="text-[10px] font-black text-emerald-600">
                          {t('courses.targetScoreBadge', { score: item.target_score })}
                        </Text>
                      ) : null}
                    </View>
                    <Text className="text-sm font-black text-slate-900 leading-5 mb-1.5" numberOfLines={2}>
                      {item.title}
                    </Text>
                    <View className="flex-row items-center gap-3">
                      <Text className="text-xs text-slate-500">
                        {t('courses.lessonsCount', { count: item.total_lessons })}
                      </Text>
                      <View className="flex-row items-center gap-1">
                        <Star size={12} color={theme.colors.warning} fill={theme.colors.warning} />
                        <Text className="text-xs font-black text-slate-800">{item.rating_avg || 5}</Text>
                      </View>
                      <Text className="text-xs text-slate-500">
                        {t('dashboard.studentsCount', { count: item.students_count || 0 })}
                      </Text>
                    </View>
                  </View>
                  <ChevronRight size={18} color="#94a3b8" />
                </TouchableOpacity>
              ))
            ) : (
              <Text className="text-xs text-slate-400 text-center my-3">{t('dashboard.noCourses')}</Text>
            )}

            <View className="flex-row justify-between items-center mt-3 mb-3">
              <Text className="text-base font-black text-slate-900 tracking-tight">{t('dashboard.weeklyLeaderboardTitle')}</Text>
              <TouchableOpacity onPress={() => router.push('/leaderboard')}>
                <Text className="text-xs font-black text-primary">{t('common.viewAll')}</Text>
              </TouchableOpacity>
            </View>

            {lbLoading ? (
              <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
            ) : leaderboard.length > 0 ? (
              <View className="bg-surface rounded-3xl border border-slate-100 p-2 mb-4 shadow-xs">
                {leaderboard.slice(0, 3).map((entry, idx) => (
                  <TouchableOpacity
                    key={entry.user_id}
                    className={`flex-row items-center p-3 rounded-2xl ${idx !== 0 ? 'border-t border-slate-100' : ''}`}
                    activeOpacity={0.8}
                    onPress={() => router.push('/leaderboard')}
                  >
                    <View
                      className={`w-7 h-7 rounded-xl items-center justify-center mr-3 ${
                        idx === 0
                          ? 'bg-amber-100 border border-amber-300'
                          : idx === 1
                            ? 'bg-slate-100 border border-slate-300'
                            : idx === 2
                              ? 'bg-orange-100 border border-orange-300'
                              : 'bg-slate-50'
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
                    <Text className="flex-1 text-xs font-black text-slate-900" numberOfLines={1}>
                      {entry.full_name}
                    </Text>
                    <View className="flex-row items-center gap-1 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-100">
                      <Zap size={12} color="#d97706" />
                      <Text className="text-xs font-black text-amber-700">{entry.xp} XP</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <Text className="text-xs text-slate-400 text-center my-3">{t('dashboard.noLeaderboardData')}</Text>
            )}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  )
}
