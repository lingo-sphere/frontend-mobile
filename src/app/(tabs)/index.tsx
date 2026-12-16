// Màn hình Trang chủ tối giản kiểu Tactile Soft Craft: tập trung vào Streak, Bảng vàng, Khóa đang học và Hoạt động hôm nay
import { notificationService } from '@/features/notifications/services/notification.service'
import { useQuery } from '@tanstack/react-query'
import { useState, useMemo, useCallback } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native'
import { useRouter, useFocusEffect } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Image as ExpoImage } from 'expo-image'
import {
  Flame,
  Bell,
  Compass,
  FileEdit,
  Languages,
  MessageCircle,
  ChevronRight,
} from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useAllCoursesQuery, useEnrolledCoursesQuery } from '@/features/courses/hooks/use.courses.query'
import { pickContinueCourse } from '@/features/courses/lib/continue.course'
import { stripHtmlTags } from '@/lib/html.utils'
import {
  useCoursesProgressQuery,
  useExamHistoryQuery,
  useGamificationProfileQuery,
  usePracticeDashboardQuery,
  useSkillsWeaknessesQuery,
  useTestAttemptsQuery,
} from '@/features/progress/hooks/use.progress.query'
import { HomePracticeMistakesCard } from '@/features/progress/components/home.practice.mistakes.card'
import {
  useTopStreakLeaderboardQuery,
  useMonthlyStudyTimeLeaderboardQuery,
} from '@/features/user/hooks/use.streak.leaderboard.query'
import { HomeStreakChampionBadge } from '@/features/user/components/home.streak.champion.badge'
import { useTheme } from '@/contexts/theme.context'
import { resolveMediaUrl } from '@/lib/media.utils'
import { useFloatingActionsStore } from '@/stores/floating.actions.store'

export default function DashboardScreen() {
  const router = useRouter()
  const { t, i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors, isDark } = useTheme()
  const { user, isAuthenticated, checkAuth } = useAuthStore()

  const avatarUri = resolveMediaUrl(user?.avatar_url)
  const [failedAvatarUri, setFailedAvatarUri] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const unreadNotifications = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () => notificationService.getMyNotifications({ is_read: false }),
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
  })
  const unreadNotificationCount = unreadNotifications.data?.length ?? 0

  const { data: courses = [], refetch: refetchCourses } = useAllCoursesQuery({ limit: 4 })
  const { data: enrolledCourses = [], refetch: refetchEnrolled } = useEnrolledCoursesQuery(isAuthenticated)
  const { data: coursesProgress = [], refetch: refetchCoursesProgress } = useCoursesProgressQuery(isAuthenticated)
  const {
    data: examHistory = [],
    isFetched: isExamHistoryFetched,
    refetch: refetchExamHistory,
  } = useExamHistoryQuery(isAuthenticated)
  const {
    data: courseTestAttempts = [],
    isFetched: isCourseTestAttemptsFetched,
    refetch: refetchCourseTestAttempts,
  } = useTestAttemptsQuery(isAuthenticated)
  // Điểm cần ôn tập lấy trong 30 ngày gần nhất (7 ngày quá ngắn, học viên nghỉ vài hôm là trống)
  const { data: practiceDashboard, refetch: refetchPracticeDashboard } = usePracticeDashboardQuery(
    '30d',
    isAuthenticated,
  )
  const { data: allWeaknesses = [], refetch: refetchWeaknesses } = useSkillsWeaknessesQuery(
    12,
    isAuthenticated,
    '30d',
  )
  const { data: gamificationProfile, refetch: refetchGamification } =
    useGamificationProfileQuery(isAuthenticated)
  const {
    champion: streakChampion,
    leaders: streakLeaders,
    refetch: refetchStreakLeaderboard,
  } = useTopStreakLeaderboardQuery(50)
  const {
    leaders: studyTimeLeaders,
    refetch: refetchStudyTimeLeaderboard,
  } = useMonthlyStudyTimeLeaderboardQuery(50)

  useFocusEffect(
    useCallback(() => {
      if (!isAuthenticated) return
      void refetchPracticeDashboard()
      void refetchExamHistory()
      void refetchCourseTestAttempts()
    }, [isAuthenticated, refetchPracticeDashboard, refetchExamHistory, refetchCourseTestAttempts]),
  )

  const onRefresh = async () => {
    setRefreshing(true)
    useFloatingActionsStore.getState().restoreAll()
    await Promise.all([
      checkAuth(),
      refetchCourses(),
      refetchEnrolled(),
      refetchCoursesProgress(),
      refetchPracticeDashboard(),
      refetchExamHistory(),
      refetchCourseTestAttempts(),
      refetchWeaknesses(),
      refetchGamification(),
      refetchStreakLeaderboard(),
      refetchStudyTimeLeaderboard(),
    ])
    setRefreshing(false)
  }

  const streakCount = gamificationProfile?.current_streak ?? user?.streak_count ?? 0
  const isPremium = Boolean(user?.is_premium)
  const heroBgColor = isDark ? '#171C36' : '#14192E'

  const continueCourseData = useMemo(() => {
    const picked = pickContinueCourse(enrolledCourses ?? [], coursesProgress)
    if (picked) {
      return {
        id: picked.id,
        title: picked.title || t('dashboard.studyContinue'),
        description: stripHtmlTags(picked.description) || t('dashboard.continueCourseTitle'),
        progress: picked.progress,
      }
    }
    if (courses && courses.length > 0) {
      const course = courses[0]
      return {
        id: course._id,
        title: course.title,
        description: stripHtmlTags(course.description) || t('courses.screenSubtitle'),
        progress: 0,
      }
    }
    return null
  }, [enrolledCourses, coursesProgress, courses, t])

  const subtitleParts: string[] = []
  if (isPremium) subtitleParts.push('VIP')
  if (user?.placement_test_score) {
    subtitleParts.push(
      isVi ? `Đầu vào ${user.placement_test_score} TOEIC` : `${user.placement_test_score} TOEIC`,
    )
  }
  const headerSubtitle = subtitleParts.length > 0 ? subtitleParts.join(' · ') : null

  const utilities = [
    {
      key: 'roadmap',
      label: t('dashboard.roadmap'),
      icon: Compass,
      tint: colors.primary,
      route: '/roadmap',
    },
    {
      key: 'translate',
      label: t('dashboard.aiTranslate'),
      icon: Languages,
      tint: '#7C3AED',
      route: '/ai/translate',
    },
    {
      key: 'notes',
      label: t('dashboard.notes'),
      icon: FileEdit,
      tint: '#D97706',
      route: '/notes',
    },
  ] as const

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 12, paddingBottom: 30, gap: 18 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/profile')}
            activeOpacity={0.82}
            style={{ flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: 0, gap: 11 }}
          >
            {avatarUri && failedAvatarUri !== avatarUri ? (
              <ExpoImage
                source={{ uri: avatarUri }}
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
                contentFit="cover"
                onError={() => setFailedAvatarUri(avatarUri)}
              />
            ) : (
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  backgroundColor: colors.primarySoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: 16, fontWeight: '800', color: colors.primary }}>
                  {user?.full_name ? user.full_name.charAt(0).toUpperCase() : 'L'}
                </Text>
              </View>
            )}

            <View style={{ flex: 1, minWidth: 0 }}>
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: '800',
                  color: colors.textPrimary,
                  letterSpacing: -0.3,
                }}
                numberOfLines={1}
              >
                {user?.full_name
                  ? t('dashboard.greetingWithUser', { name: user.full_name })
                  : t('dashboard.greetingDefault')}
              </Text>
              {headerSubtitle ? (
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '500',
                    color: colors.textSecondary,
                    marginTop: 1,
                    fontVariant: ['tabular-nums'],
                  }}
                  numberOfLines={1}
                >
                  {headerSubtitle}
                </Text>
              ) : null}
            </View>
          </TouchableOpacity>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <TouchableOpacity
              onPress={() => router.push('/community')}
              activeOpacity={0.75}
              accessibilityLabel={t('nav.community')}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MessageCircle size={18} color={colors.textPrimary} strokeWidth={1.9} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.push('/notifications')}
              activeOpacity={0.75}
              accessibilityLabel={isVi ? 'Thông báo' : 'Notifications'}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}
            >
              <Bell size={18} color={colors.textPrimary} strokeWidth={1.9} />
              {unreadNotificationCount > 0 ? (
                <View
                  style={{
                    position: 'absolute',
                    top: 9,
                    right: 10,
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: '#E11D48',
                    borderWidth: 1.5,
                    borderColor: colors.surface,
                  }}
                />
              ) : null}
            </TouchableOpacity>
          </View>
        </View>

        <View
          style={{
            backgroundColor: heroBgColor,
            borderRadius: 24,
            borderCurve: 'continuous',
            paddingHorizontal: 10,
            paddingVertical: 16,
            borderWidth: 1,
            borderColor: isDark ? 'rgba(129, 140, 248, 0.25)' : 'rgba(255, 255, 255, 0.08)',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                paddingHorizontal: 4,
              }}
            >
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 13,
                  borderCurve: 'continuous',
                  backgroundColor: 'rgba(249, 115, 22, 0.16)',
                  borderWidth: 1,
                  borderColor: 'rgba(251, 146, 60, 0.28)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Flame size={20} color="#FB923C" strokeWidth={2.1} />
              </View>
              <View style={{ flexShrink: 1 }}>
                <Text
                  style={{
                    fontSize: 22,
                    fontWeight: '900',
                    color: '#ffffff',
                    letterSpacing: -0.5,
                    lineHeight: 25,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {streakCount}
                </Text>
                <Text
                  style={{ fontSize: 10.5, fontWeight: '700', color: '#FDBA74' }}
                  numberOfLines={1}
                >
                  {t('dashboard.dayStreakTitle')}
                </Text>
              </View>
            </View>

            <HomeStreakChampionBadge
              champion={streakChampion}
              leaders={streakLeaders}
              studyTimeLeaders={studyTimeLeaders}
              currentUserId={user?.user_id}
              cardBackgroundColor={heroBgColor}
            />
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          {utilities.map((item) => {
            const Icon = item.icon
            return (
              <TouchableOpacity
                key={item.key}
                onPress={() => router.push(item.route as never)}
                activeOpacity={0.78}
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  backgroundColor: colors.surface,
                  paddingVertical: 11,
                  paddingHorizontal: 8,
                  borderRadius: 14,
                  borderCurve: 'continuous',
                  borderWidth: 1,
                  borderColor: isDark ? colors.border : '#E6EAF2',
                }}
              >
                <Icon size={16} color={item.tint} strokeWidth={2} />
                <Text
                  style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>

        {!user?.placement_test_score ? (
          <TouchableOpacity
            onPress={() => router.push('/placement-test' as never)}
            activeOpacity={0.85}
            style={{
              backgroundColor: colors.primarySoft,
              borderRadius: 18,
              borderCurve: 'continuous',
              padding: 15,
              borderWidth: 1,
              borderColor: isDark ? 'rgba(99, 102, 241, 0.3)' : 'rgba(43, 53, 206, 0.16)',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={{ fontSize: 14.5, fontWeight: '800', color: colors.textPrimary }}
                numberOfLines={1}
              >
                {t('dashboard.diagnosticTitle')}
              </Text>
              <Text
                style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2, lineHeight: 17 }}
                numberOfLines={2}
              >
                {t('dashboard.diagnosticDesc')}
              </Text>
            </View>
            <View
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 10,
                borderCurve: 'continuous',
                backgroundColor: colors.primary,
                flexShrink: 0,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#ffffff' }}>
                {isVi ? 'Bắt đầu' : 'Start'}
              </Text>
            </View>
          </TouchableOpacity>
        ) : null}

        {continueCourseData ? (
          <View>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 10,
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: '800',
                  color: colors.textPrimary,
                  letterSpacing: -0.25,
                }}
              >
                {isVi ? 'Tiếp tục học' : 'Continue Learning'}
              </Text>
              <TouchableOpacity
                onPress={() => router.push({ pathname: '/(tabs)/courses', params: { tab: 'my-courses', at: String(Date.now()) } })}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}
                activeOpacity={0.7}
              >
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.primary }}>
                  {isVi ? 'Khóa học' : 'Courses'}
                </Text>
                <ChevronRight size={14} color={colors.primary} strokeWidth={2.2} />
              </TouchableOpacity>
            </View>

            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 20,
                borderCurve: 'continuous',
                padding: 16,
                borderWidth: 1,
                borderColor: isDark ? colors.border : '#E6EAF2',
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: 10,
                  marginBottom: 4,
                }}
              >
                <Text
                  style={{
                    flex: 1,
                    fontSize: 15.5,
                    fontWeight: '800',
                    color: colors.textPrimary,
                    lineHeight: 21,
                  }}
                  numberOfLines={2}
                >
                  {continueCourseData.title}
                </Text>
                <Text
                  style={{
                    fontSize: 13.5,
                    fontWeight: '900',
                    color: colors.primary,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {continueCourseData.progress}%
                </Text>
              </View>

              <Text
                style={{
                  fontSize: 12.5,
                  color: colors.textSecondary,
                  marginBottom: 12,
                  lineHeight: 18,
                }}
                numberOfLines={1}
              >
                {continueCourseData.description}
              </Text>

              <View
                style={{
                  width: '100%',
                  height: 6,
                  borderRadius: 999,
                  backgroundColor: colors.surfaceSubtle,
                  overflow: 'hidden',
                  marginBottom: 14,
                }}
              >
                <View
                  style={{
                    height: '100%',
                    backgroundColor: colors.primary,
                    borderRadius: 999,
                    width: `${Math.max(continueCourseData.progress, 4)}%`,
                  }}
                />
              </View>

              <TouchableOpacity
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: colors.primary,
                  paddingVertical: 12,
                  borderRadius: 13,
                  borderCurve: 'continuous',
                }}
                onPress={() => {
                  if (continueCourseData.id) {
                    router.push({
                      pathname: '/course/[courseId]',
                      params: { courseId: continueCourseData.id },
                    })
                  }
                }}
                activeOpacity={0.86}
              >
                <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#ffffff' }}>
                  {t('dashboard.studyNow')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        <HomePracticeMistakesCard
          isDailyLoaded={Boolean(practiceDashboard || isExamHistoryFetched || isCourseTestAttemptsFetched)}
          dailyBreakdown={
            practiceDashboard?.growth_analytics?.time_growth?.daily_breakdown_30d ||
            practiceDashboard?.growth_analytics?.time_growth?.daily_breakdown_7d ||
            []
          }
          examHistory={examHistory}
          courseTestAttempts={courseTestAttempts}
          weaknesses={[
            ...(practiceDashboard?.top_weaknesses || []),
            ...(practiceDashboard?.analytics?.weaknesses || []),
            ...allWeaknesses,
          ]}
          contextPerformance={practiceDashboard?.growth_analytics?.context_performance || []}
        />
      </ScrollView>
    </SafeAreaView>
  )
}
