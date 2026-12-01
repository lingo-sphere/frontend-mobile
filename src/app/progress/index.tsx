// Màn hình bảng tiến độ học tập và phân tích năng lực toàn diện của học viên
import { useState, useMemo, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import {
  ArrowLeft,
  TrendingUp,
  BookOpen,
  Award,
  Flame,
  CheckCircle2,
  Layers,
  RefreshCw,
  Clock,
  Target,
  Headphones,
  BookMarked,
  PenTool,
  Mic,
  ChevronRight,
  ChevronDown,
  Filter,
  Sparkles,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useProgressGrowthAnalytics } from '@/features/progress/hooks/use.progress.growth.analytics'
import { GrowthMobileChart } from '@/features/progress/components/growth.mobile.chart'
import { ProgressCourseFilterModal } from '@/features/progress/components/progress.course.filter.modal'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  useCoursesProgressQuery,
  useExamProfileQuery,
  useGamificationProfileQuery,
  useTestAttemptsQuery,
  useExamHistoryQuery,
  useVocabProgressQuery,
  useSkillsSummaryQuery,
  usePracticeDashboardQuery,
  useSkillsWeaknessesQuery,
  useVocabularyDashboardQuery,
} from '@/features/progress/hooks/use.progress.query'
import { SkillsOverviewTab } from '@/features/progress/components/skills-overview.tab'
import { SkillDetailTab } from '@/features/progress/components/skill-detail.tab'
import { VocabularyIntelligenceTab } from '@/features/progress/components/vocabulary-intelligence.tab'
import { PronunciationDetailTab } from '@/features/progress/components/pronunciation-detail.tab'
import { resolveSkillPracticeRoute } from '@/features/progress/utils/progress-sync.utils'
import { useMyEnrollmentsQuery, useAllCoursesQuery } from '@/features/courses/hooks/use.courses.query'
import type {
  UserCourseProgressItem,
  TestAttemptItem,
  TimePeriod,
} from '@/features/progress/types/progress.types'
import type { Course, CourseEnrollment } from '@/types/api.types'

type ProgressTab = 'COURSES' | 'SKILLS' | 'TESTS' | 'GROWTH'
type SkillsSubTab = 'overview' | 'reading' | 'listening' | 'grammar' | 'writing' | 'speaking' | 'vocabulary' | 'pronunciation'

// Cấu hình các skill tabs
const SKILLS_TABS: { key: SkillsSubTab; labelVi: string; labelEn: string; icon: React.ComponentType<{ size: number; color: string }>; color: string }[] = [
  { key: 'overview', labelVi: 'Tổng quan', labelEn: 'Overview', icon: Sparkles, color: theme.colors.primary },
  { key: 'reading', labelVi: 'Đọc', labelEn: 'Reading', icon: BookOpen, color: theme.colors.primary },
  { key: 'listening', labelVi: 'Nghe', labelEn: 'Listening', icon: Headphones, color: '#059669' },
  { key: 'grammar', labelVi: 'Ngữ pháp', labelEn: 'Grammar', icon: BookMarked, color: '#0284c7' },
  { key: 'writing', labelVi: 'Viết', labelEn: 'Writing', icon: PenTool, color: '#ea580c' },
  { key: 'speaking', labelVi: 'Nói', labelEn: 'Speaking', icon: Mic, color: '#9333ea' },
  { key: 'vocabulary', labelVi: 'Từ vựng', labelEn: 'Vocabulary', icon: Layers, color: '#d97706' },
  { key: 'pronunciation', labelVi: 'Ngữ âm', labelEn: 'Pronunciation', icon: Sparkles, color: '#4f46e5' },
]

export default function ProgressScreen() {
  const { t, i18n } = useTranslation()
  const user = useAuthStore((state) => state.user)
  const isVietnamese = i18n.language === 'vi'

  const [activeTab, setActiveTab] = useState<ProgressTab>('COURSES')
  const [skillsPeriod, setSkillsPeriod] = useState<TimePeriod>('7d')
  const [skillsSubTab, setSkillsSubTab] = useState<SkillsSubTab>('overview')

  const params = useLocalSearchParams<{ tab?: ProgressTab; subTab?: SkillsSubTab }>()

  useEffect(() => {
    if (params.tab) {
      setActiveTab(params.tab)
    }
    if (params.subTab) {
      setSkillsSubTab(params.subTab)
    }
  }, [params.tab, params.subTab])

  const coursesProgressQuery = useCoursesProgressQuery()
  const enrollmentsQuery = useMyEnrollmentsQuery()
  const allCoursesQuery = useAllCoursesQuery()
  const examProfileQuery = useExamProfileQuery()
  const gamificationQuery = useGamificationProfileQuery()
  const testAttemptsQuery = useTestAttemptsQuery()
  const examHistoryQuery = useExamHistoryQuery()
  const vocabProgressQuery = useVocabProgressQuery()

  // Skills Analytics queries (chỉ fetch khi tab SKILLS active)
  const skillsSummaryQuery = useSkillsSummaryQuery(skillsPeriod, activeTab === 'SKILLS')
  const practiceDashboardQuery = usePracticeDashboardQuery(skillsPeriod, activeTab === 'SKILLS')
  const skillsWeaknessesQuery = useSkillsWeaknessesQuery(10, activeTab === 'SKILLS')
  const vocabDashboardQuery = useVocabularyDashboardQuery(
    (user?.user_id || user?.id || '') as string,
    activeTab === 'SKILLS',
    skillsPeriod
  )

  const radarData = useMemo(() => {
    const skills = skillsSummaryQuery.data?.skills
    if (!skills) return []
    return [
      { axis: isVietnamese ? 'Đọc' : 'Reading', skill: skills.reading },
      { axis: isVietnamese ? 'Nghe' : 'Listening', skill: skills.listening },
      { axis: isVietnamese ? 'Ngữ pháp' : 'Grammar', skill: skills.grammar },
      { axis: isVietnamese ? 'Viết' : 'Writing', skill: skills.writing, graded: true },
      { axis: isVietnamese ? 'Nói' : 'Speaking', skill: skills.speaking, graded: true },
      { axis: isVietnamese ? 'Ngữ âm' : 'Pronunciation', skill: skills.pronunciation },
    ].filter(({ skill, graded }) => skill && (graded
      ? (skill.graded_attempts ?? skill.total_questions) > 0
      : skill.total_questions + (skill.dictation_words ?? 0) > 0))
      .map(({ axis, skill }) => ({ axis, value: skill?.accuracy ?? 0 }))
  }, [skillsSummaryQuery.data?.skills, isVietnamese])

  const isLoading =
    coursesProgressQuery.isLoading ||
    enrollmentsQuery.isLoading ||
    examProfileQuery.isLoading

  const handleRefreshAll = () => {
    coursesProgressQuery.refetch()
    enrollmentsQuery.refetch()
    allCoursesQuery.refetch()
    examProfileQuery.refetch()
    gamificationQuery.refetch()
    testAttemptsQuery.refetch()
    examHistoryQuery.refetch()
    vocabProgressQuery.refetch()
    // Refresh skills analytics
    if (activeTab === 'SKILLS') {
      skillsSummaryQuery.refetch()
      practiceDashboardQuery.refetch()
      skillsWeaknessesQuery.refetch()
      vocabDashboardQuery.refetch()
    }
  }

  const courseProgresses: UserCourseProgressItem[] = coursesProgressQuery.data || []
  const enrollments: CourseEnrollment[] = enrollmentsQuery.data || []
  const allCourses: Course[] = allCoursesQuery.data || []
  const testAttempts = testAttemptsQuery.data || []
  const examHistory = examHistoryQuery.data || []
  const gamification = gamificationQuery.data
  const examProfile = examProfileQuery.data

  const [isCourse2SkillsFilterModalOpen, setIsCourse2SkillsFilterModalOpen] = useState(false)
  const [isCourse4SkillsFilterModalOpen, setIsCourse4SkillsFilterModalOpen] = useState(false)

  const growth = useProgressGrowthAnalytics({
    enrollments,
    allCourses,
    testAttempts,
    examHistory,
    baselineScore:
      typeof user?.placement_test_score === 'number' && user.placement_test_score > 0
        ? user.placement_test_score
        : Number(user?.placement_listening_score || 0) + Number(user?.placement_reading_score || 0) > 0
          ? Number(user?.placement_listening_score || 0) + Number(user?.placement_reading_score || 0)
          : Number(examProfile?.profile?.estimated_score || 0),
    listeningScore: Number(user?.placement_listening_score || 0),
    readingScore: Number(user?.placement_reading_score || 0),
    speakingScore: Number(user?.placement_speaking_score || 0),
    writingScore: Number(user?.placement_writing_score || 0),
    placementSkillsType: user?.placement_skills_type || '2SKILLS',
  })

  const selected2SkillsCourseLabel = useMemo(() => {
    if (growth.selected2SkillsCourseId === 'all') return t('progressScreen.filter2SkillsAll')
    const found = growth.enrolled2SkillsList.find((c) => c.course_id === growth.selected2SkillsCourseId)
    return found?.title || t('progressScreen.filter2SkillsTitle')
  }, [growth.selected2SkillsCourseId, growth.enrolled2SkillsList])

  const selected4SkillsCourseLabel = useMemo(() => {
    if (growth.selected4SkillsCourseId === 'all') return t('progressScreen.filter4SkillsAll')
    const found = growth.enrolled4SkillsList.find((c) => c.course_id === growth.selected4SkillsCourseId)
    return found?.title || t('progressScreen.filter4SkillsTitle')
  }, [growth.selected4SkillsCourseId, growth.enrolled4SkillsList])

  const metrics = useMemo(() => {
    const totalCourses = enrollments.length
    const completedCourses = enrollments.filter(
      (e: CourseEnrollment) => (e.progress_percent || 0) >= 100 || e.status === 'COMPLETED'
    ).length
    const avgProgress = totalCourses
      ? Math.round(
          enrollments.reduce((acc: number, curr: CourseEnrollment) => acc + (curr.progress_percent || 0), 0) / totalCourses
        )
      : 0
    const totalLessons = courseProgresses.reduce(
      (acc: number, curr: UserCourseProgressItem) => acc + (curr.completed_lessons_count || 0),
      0
    )

    const totalAttempts = testAttempts.length + examHistory.length
    const passedAttempts =
      testAttempts.filter((t) => t.is_passed).length +
      examHistory.filter((t: { total_scaled_score?: number }) => (t.total_scaled_score || 0) >= 450).length
    const passRate = totalAttempts ? Math.round((passedAttempts / totalAttempts) * 100) : 0

    const currentScore = Number(
      user?.current_estimated_score ||
      examProfile?.profile?.estimated_score ||
      450
    )
    const targetScore = Number(
      user?.target_toeic_score ||
      examProfile?.profile?.target_score ||
      750
    )
    const scorePct = targetScore > 0 ? Math.min(100, Math.round((currentScore / targetScore) * 100)) : 0

    return {
      totalCourses,
      completedCourses,
      avgProgress,
      totalLessons,
      totalAttempts,
      passRate,
      currentScore,
      targetScore,
      scorePct,
      streak: gamification?.streak ?? user?.streak_count ?? 0,
      xp: gamification?.total_xp ?? user?.xp ?? 0,
      level: gamification?.level ?? user?.level ?? 1,
    }
  }, [enrollments, courseProgresses, testAttempts, examHistory, user, examProfile, gamification])


  const courseCards = useMemo(() => {
    const courseMap = new Map<string, Course>()
    allCourses.forEach((c) => {
      if (c.id) courseMap.set(c.id, c)
      if (c._id) courseMap.set(c._id, c)
    })

    const progressMap = new Map<string, UserCourseProgressItem>()
    courseProgresses.forEach((p) => {
      if (p.course_id) progressMap.set(p.course_id, p)
    })

    return enrollments.map((enr: CourseEnrollment) => {
      const courseId = enr.course_id
      const meta = courseMap.get(courseId) || enr.course
      const p = progressMap.get(courseId)
      const progressPercent = p?.progress_percentage ?? enr.progress_percent ?? 0
      const completedLessons = p?.completed_lessons_count ?? 0
      const totalLessons = p?.total_lessons_count || meta?.total_lessons || 1
      const isCompleted = progressPercent >= 100 || enr.status === 'COMPLETED'

      return {
        courseId,
        title: meta?.title || t('progressScreen.defaultCourseTitle'),
        category: meta?.category || 'TOEIC',
        targetScore: meta?.target_score,
        progressPercent,
        completedLessons,
        totalLessons,
        isCompleted,
        enrolledAt: enr.enrolled_at,
      }
    })
  }, [enrollments, allCourses, courseProgresses])

  const formatDate = (iso?: string) => {
    if (!iso) return ''
    try {
      const d = new Date(iso)
      return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`
    } catch {
      return ''
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-2.5 bg-surface border-b border-slate-100">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-slate-200/80 mr-2.5"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-base font-black text-textPrimary">{t('progressScreen.title')}</Text>
          <Text className="text-[11px] text-textTertiary font-medium">{t('progressScreen.subtitle')}</Text>
        </View>
        <TouchableOpacity
          onPress={handleRefreshAll}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-slate-200/80"
        >
          <RefreshCw size={16} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="p-4 gap-3.5">
        <View className="bg-surface rounded-3xl border border-slate-100 p-4 shadow-sm">
          <View className="flex-row items-center mb-3">
            <View className="w-10 h-10 rounded-2xl bg-primarySoft items-center justify-center mr-3 border border-primary/20">
              <Target size={20} color={theme.colors.primary} />
            </View>
            <View className="flex-1">
              <Text className="text-xs font-extrabold text-textPrimary">{t('progressScreen.targetScoreTitle')}</Text>
              <Text className="text-[11px] text-textSecondary mt-0.5 font-medium">
                {t('progressScreen.currentScoreLabel', { current: metrics.currentScore, target: metrics.targetScore })}
              </Text>
            </View>
            <View className="bg-primary px-3 py-1 rounded-xl shadow-sm">
              <Text className="text-xs font-black text-primaryForeground">{`${metrics.scorePct}%`}</Text>
            </View>
          </View>
          <View className="h-2 bg-surfaceSubtle rounded-full overflow-hidden border border-slate-100">
            <View className="h-full bg-primary rounded-full" style={{ width: `${metrics.scorePct}%` }} />
          </View>
        </View>

        <View className="flex-row gap-2">
          <View className="flex-1 bg-surface rounded-2xl border border-slate-100 p-3 items-center shadow-sm">
            <BookOpen size={16} color={theme.colors.primary} />
            <Text className="text-sm font-black text-textPrimary mt-1.5">{`${metrics.totalCourses}`}</Text>
            <Text className="text-[10px] text-textTertiary mt-0.5 text-center font-medium">{t('progressScreen.coursesLearned')}</Text>
          </View>
          <View className="flex-1 bg-surface rounded-2xl border border-slate-100 p-3 items-center shadow-sm">
            <CheckCircle2 size={16} color={theme.colors.success} />
            <Text className="text-sm font-black text-textPrimary mt-1.5">{`${metrics.completedCourses}`}</Text>
            <Text className="text-[10px] text-textTertiary mt-0.5 text-center font-medium">{t('progressScreen.completedCourses')}</Text>
          </View>
          <View className="flex-1 bg-surface rounded-2xl border border-slate-100 p-3 items-center shadow-sm">
            <Flame size={16} color={theme.colors.streak} />
            <Text className="text-sm font-black text-textPrimary mt-1.5">{`${metrics.streak} ${t('progressScreen.days')}`}</Text>
            <Text className="text-[10px] text-textTertiary mt-0.5 text-center font-medium">{t('progressScreen.streakDays')}</Text>
          </View>
        </View>

        <View className="flex-row bg-surface rounded-2xl border border-slate-100 p-1 shadow-sm">
          <TouchableOpacity
            onPress={() => setActiveTab('COURSES')}
            className={`flex-1 py-2 items-center rounded-xl ${activeTab === 'COURSES' ? 'bg-primary' : ''}`}
          >
            <Text className={`text-xs ${activeTab === 'COURSES' ? 'font-black text-primaryForeground' : 'font-semibold text-textSecondary'}`}>
              {t('progressScreen.tabCourses', { count: courseCards.length })}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('SKILLS')}
            className={`flex-1 py-2 items-center rounded-xl ${activeTab === 'SKILLS' ? 'bg-primary' : ''}`}
          >
            <Text className={`text-xs ${activeTab === 'SKILLS' ? 'font-black text-primaryForeground' : 'font-semibold text-textSecondary'}`}>
              {t('progressScreen.skillsTab')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('TESTS')}
            className={`flex-1 py-2 items-center rounded-xl ${activeTab === 'TESTS' ? 'bg-primary' : ''}`}
          >
            <Text className={`text-xs ${activeTab === 'TESTS' ? 'font-black text-primaryForeground' : 'font-semibold text-textSecondary'}`}>
              {t('progressScreen.examsTab')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('GROWTH')}
            className={`flex-1 py-2 items-center rounded-xl ${activeTab === 'GROWTH' ? 'bg-primary' : ''}`}
          >
            <Text className={`text-xs ${activeTab === 'GROWTH' ? 'font-black text-primaryForeground' : 'font-semibold text-textSecondary'}`}>
              {t('progressScreen.growthTab')}
            </Text>
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <View className="py-10 items-center justify-center">
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text className="text-xs text-textSecondary mt-2 font-medium">{t('progressScreen.loadingData')}</Text>
          </View>
        ) : (
          <>
            {activeTab === 'COURSES' ? (
              <View className="gap-3">
                {courseCards.length === 0 ? (
                  <View className="bg-surface rounded-3xl border border-slate-100 p-8 items-center gap-2 shadow-sm">
                    <Layers size={36} color={theme.colors.textTertiary} />
                    <Text className="text-sm font-bold text-textPrimary">{t('progressScreen.noCourses')}</Text>
                    <Text className="text-xs text-textSecondary text-center leading-5">
                      {t('progressScreen.noCoursesDesc')}
                    </Text>
                    <TouchableOpacity
                      onPress={() => router.push('/(tabs)/courses')}
                      className="mt-2.5 bg-primary px-5 py-2.5 rounded-xl shadow-sm"
                    >
                      <Text className="text-xs font-bold text-primaryForeground">{t('progressScreen.exploreCoursesNow')}</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  courseCards.map((course) => (
                    <TouchableOpacity
                      key={course.courseId}
                      onPress={() => router.push(`/course/${course.courseId}`)}
                      className="bg-surface rounded-2xl border border-slate-100 p-4 shadow-sm"
                      activeOpacity={0.8}
                    >
                      <View className="flex-row items-center gap-2 mb-2">
                        <View className="bg-primarySoft px-2 py-0.5 rounded-md">
                          <Text className="text-[10px] font-extrabold text-primary">{course.category}</Text>
                        </View>
                        {course.targetScore ? (
                          <View className="bg-surfaceSubtle px-2 py-0.5 rounded-md border border-slate-100">
                            <Text className="text-[10px] font-semibold text-textSecondary">{t('progressScreen.targetPlus', { score: course.targetScore })}</Text>
                          </View>
                        ) : null}
                        <View
                          className={`ml-auto px-2 py-0.5 rounded-md ${
                            course.isCompleted ? 'bg-successSoft' : 'bg-surfaceSubtle'
                          }`}
                        >
                          <Text
                            className={`text-[10px] font-bold ${
                              course.isCompleted ? 'text-success' : 'text-textTertiary'
                            }`}
                          >
                            {course.isCompleted ? t('progressScreen.completed') : t('progressScreen.studying')}
                          </Text>
                        </View>
                      </View>

                      <Text className="text-sm font-bold text-textPrimary mb-2 leading-5">{course.title}</Text>

                      <View className="flex-row justify-between mb-1.5">
                        <Text className="text-[11px] text-textTertiary font-medium">
                          {t('progressScreen.completedLessonsCount', { completed: course.completedLessons, total: course.totalLessons })}
                        </Text>
                        <Text className="text-[11px] font-black text-primary">{course.progressPercent}%</Text>
                      </View>

                      <View className="h-1.5 bg-surfaceSubtle rounded-full overflow-hidden border border-slate-100">
                        <View
                          className="h-full bg-primary rounded-full"
                          style={{ width: `${course.progressPercent}%` }}
                        />
                      </View>
                    </TouchableOpacity>
                  ))
                )}
              </View>
            ) : null}

            {activeTab === 'SKILLS' ? (
              <View className="gap-3">
                {/* Skills Sub-tabs */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
                  {SKILLS_TABS.map((tab) => {
                    const IconComp = tab.icon
                    const isActive = skillsSubTab === tab.key
                    return (
                      <TouchableOpacity
                        key={tab.key}
                        onPress={() => setSkillsSubTab(tab.key)}
                        className={`flex-row items-center gap-1.5 px-3 py-2 rounded-xl border ${
                          isActive
                            ? 'bg-primary border-primary'
                            : 'bg-surface border-slate-100'
                        }`}
                        activeOpacity={0.8}
                      >
                        <IconComp size={14} color={isActive ? '#ffffff' : tab.color} />
                        <Text className={`text-xs font-bold ${isActive ? 'text-white' : 'text-textSecondary'}`}>
                          {isVietnamese ? tab.labelVi : tab.labelEn}
                        </Text>
                      </TouchableOpacity>
                    )
                  })}
                </ScrollView>

                {/* Skills Sub-tab Content */}
                {skillsSubTab === 'overview' && (
                  <SkillsOverviewTab
                    rollingPerformance={practiceDashboardQuery.data?.growth_analytics?.rolling_performance || null}
                    activityOverview={practiceDashboardQuery.data?.growth_analytics?.activity_overview || null}
                    dailyBreakdown={
                      practiceDashboardQuery.data?.growth_analytics?.time_growth?.daily_breakdown_30d ||
                      practiceDashboardQuery.data?.growth_analytics?.time_growth?.daily_breakdown_7d ||
                      []
                    }
                    topWeaknesses={[
                      ...(practiceDashboardQuery.data?.top_weaknesses || []),
                      ...(practiceDashboardQuery.data?.analytics?.weaknesses || []),
                      ...(skillsWeaknessesQuery.data || []),
                    ]}
                    contextPerformance={practiceDashboardQuery.data?.growth_analytics?.context_performance || []}
                    grammarByContext={practiceDashboardQuery.data?.analytics?.grammar_context?.by_context}
                    period={skillsPeriod}
                    radarData={radarData}
                    advancedInsights={practiceDashboardQuery.data?.growth_analytics?.advanced_insights || null}
                    onPeriodChange={setSkillsPeriod}
                    onWeaknessPress={(weakness) => {
                      router.push(resolveSkillPracticeRoute(String(weakness.skill || '')) as never)
                    }}
                  />
                )}

                {skillsSubTab === 'vocabulary' && (
                  <VocabularyIntelligenceTab
                    period={skillsPeriod}
                    data={vocabDashboardQuery.data || null}
                    isLoading={vocabDashboardQuery.isLoading}
                    onRefresh={() => vocabDashboardQuery.refetch()}
                  />
                )}

                {skillsSubTab === 'pronunciation' && (
                  <PronunciationDetailTab
                    period={skillsPeriod}
                    userId={(user?.user_id || (user as any)?.id || '') as string}
                  />
                )}

                {['reading', 'listening', 'grammar', 'writing', 'speaking'].includes(skillsSubTab) && (
                  <SkillDetailTab
                    skill={skillsSubTab as 'reading' | 'listening' | 'grammar' | 'writing' | 'speaking'}
                    stats={skillsSummaryQuery.data?.skills?.[skillsSubTab as keyof typeof skillsSummaryQuery.data.skills] || null}
                    weaknesses={skillsWeaknessesQuery.data?.filter((w) => w.skill === skillsSubTab) || []}
                    onPracticePress={() => {
                      if (skillsSubTab === 'reading') router.push('/toeic')
                      else if (skillsSubTab === 'listening') router.push('/practice/listening')
                      else if (skillsSubTab === 'grammar') router.push('/practice/grammar')
                      else if (skillsSubTab === 'writing') router.push('/practice/writing')
                      else if (skillsSubTab === 'speaking') router.push('/practice/speaking')
                      // pronunciation handled by PronunciationDetailTab
                    }}
                  />
                )}
              </View>
            ) : null}

            {activeTab === 'TESTS' ? (
              <View className="gap-3">
                <TouchableOpacity
                  onPress={() => router.push('/exam-history')}
                  className="bg-primary/10 border border-primary/20 p-3.5 rounded-2xl flex-row items-center justify-between"
                  activeOpacity={0.8}
                >
                  <View className="flex-row items-center gap-2.5 flex-1 mr-2">
                    <View className="w-8 h-8 rounded-xl bg-primary/20 items-center justify-center">
                      <Award size={16} color={theme.colors.primary} />
                    </View>
                    <View className="flex-1">
                      <Text className="text-xs font-black text-primary">{t('progressScreen.viewAllExamHistory')}</Text>
                      <Text className="text-[10px] text-textTertiary font-medium">{t('progressScreen.viewAllExamHistoryDesc')}</Text>
                    </View>
                  </View>
                  <ChevronRight size={16} color={theme.colors.primary} />
                </TouchableOpacity>
                {testAttempts.length === 0 && examHistory.length === 0 ? (
                  <View className="bg-surface rounded-3xl border border-slate-100 p-8 items-center gap-2 shadow-sm">
                    <Clock size={36} color={theme.colors.textTertiary} />
                    <Text className="text-sm font-bold text-textPrimary">{t('progressScreen.noTests')}</Text>
                    <Text className="text-xs text-textSecondary text-center leading-5">
                      {t('progressScreen.noTestsDesc')}
                    </Text>
                  </View>
                ) : (
                  <>
                    {examHistory.slice(0, 5).map((exam: {
                      _id?: string
                      exam_title?: string
                      total_scaled_score?: number
                      correct_questions?: number
                      total_questions?: number
                      submitted_at?: string
                    }, index: number) => (
                      <View key={exam._id || `exam-${index}`} className="bg-surface rounded-2xl border border-slate-100 p-3.5 shadow-sm">
                        <View className="flex-row justify-between items-center mb-1">
                          <Text className="text-xs font-bold text-textPrimary">{exam.exam_title}</Text>
                          <View className="bg-primarySoft px-2 py-0.5 rounded-md">
                            <Text className="text-xs font-black text-primary">
                              {exam.total_scaled_score ?? 0} {t('common.points')}
                            </Text>
                          </View>
                        </View>
                        <Text className="text-xs text-textSecondary mb-1 font-medium">
                          {t('progressScreen.correctQuestionsCount', { correct: exam.correct_questions ?? 0, total: exam.total_questions })}
                        </Text>
                        <Text className="text-[10px] text-textTertiary">{formatDate(exam.submitted_at)}</Text>
                      </View>
                    ))}
                    {testAttempts.slice(0, 5).map((att: TestAttemptItem) => (
                      <View key={att.attempt_id} className="bg-surface rounded-2xl border border-slate-100 p-3.5 shadow-sm">
                        <View className="flex-row justify-between items-center mb-1">
                          <Text className="text-xs font-bold text-textPrimary">
                            {att.test_type === 'final-test' ? t('progressScreen.exitTest') : t('progressScreen.chapterTest', { chapter: att.order_index ?? '' })}
                          </Text>
                          <View
                            className={`px-2 py-0.5 rounded-md ${
                              att.is_passed ? 'bg-successSoft' : 'bg-errorSoft'
                            }`}
                          >
                            <Text className={`text-xs font-black ${att.is_passed ? 'text-success' : 'text-error'}`}>
                              {att.score}%
                            </Text>
                          </View>
                        </View>
                        <Text className="text-xs text-textSecondary mb-1 font-medium">
                          {t('progressScreen.correctCountDesc', { correct: att.correct_count, total: att.total_questions })}
                          {att.is_passed ? t('progressScreen.passed') : t('progressScreen.failed')}
                        </Text>
                        <Text className="text-[10px] text-textTertiary">{formatDate(att.submitted_at)}</Text>
                      </View>
                    ))}
                  </>
                )}
              </View>
            ) : null}

            {activeTab === 'GROWTH' ? (
              <View className="gap-4">
                <View className="bg-surface rounded-3xl border border-slate-100 p-4 shadow-xs">
                  <View className="flex-row items-center justify-between mb-2">
                    <View className="flex-row items-center gap-2 flex-1 pr-2">
                      <View className="w-8 h-8 rounded-xl bg-primarySoft items-center justify-center">
                        <BookOpen size={17} color={theme.colors.primary} />
                      </View>
                      <View className="flex-1">
                        <Text className="text-sm font-extrabold text-textPrimary">
                          {t('progressScreen.chapter2SkillsTitle')}
                        </Text>
                        <Text className="text-[11px] text-textTertiary">
                          {t('progressScreen.chapter2SkillsSub')}
                        </Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      className="flex-row items-center gap-1.5 bg-surfaceSubtle px-3 py-1.5 rounded-xl border border-slate-100"
                      onPress={() => setIsCourse2SkillsFilterModalOpen(true)}
                      activeOpacity={0.7}
                    >
                      <Filter size={12} color={theme.colors.textSecondary} />
                      <Text
                        className="text-xs font-bold text-textSecondary max-w-[90px]"
                        numberOfLines={1}
                      >
                        {selected2SkillsCourseLabel}
                      </Text>
                      <ChevronDown size={13} color={theme.colors.textSecondary} />
                    </TouchableOpacity>
                  </View>

                  <View className="flex-row gap-2 my-2.5">
                    <View className="flex-1 bg-surfaceSubtle/70 rounded-2xl p-2.5 border border-slate-100">
                      <Text className="text-[10px] font-bold text-textTertiary uppercase">
                        {t('progressScreen.highestStat')}
                      </Text>
                      <Text className="text-base font-black text-textPrimary mt-0.5">
                        {growth.chapter2SkillsStats.maxScore}%
                      </Text>
                    </View>
                    <View className="flex-1 bg-surfaceSubtle/70 rounded-2xl p-2.5 border border-slate-100">
                      <Text className="text-[10px] font-bold text-textTertiary uppercase">
                        {t('progressScreen.averageStat')}
                      </Text>
                      <Text className="text-base font-black text-textPrimary mt-0.5">
                        {growth.chapter2SkillsStats.avgScore}%
                      </Text>
                    </View>
                    <View className="flex-1 bg-surfaceSubtle/70 rounded-2xl p-2.5 border border-slate-100">
                      <Text className="text-[10px] font-bold text-textTertiary uppercase">
                        {t('progressScreen.passRateStat')}
                      </Text>
                      <Text className="text-base font-black text-emerald-600 mt-0.5">
                        {growth.chapter2SkillsStats.passRate}%
                      </Text>
                    </View>
                  </View>

                  <GrowthMobileChart
                    data={growth.chapter2SkillsPoints}
                    unit="%"
                    maxScore={100}
                    targetScore={70}
                    accentColor={theme.colors.primary}
                    emptyMessage={t('progressScreen.empty2SkillsChapter')}
                  />
                </View>

                <View className="bg-surface rounded-3xl border border-slate-100 p-4 shadow-xs">
                  <View className="flex-row items-center justify-between mb-2">
                    <View className="flex-row items-center gap-2 flex-1 pr-2">
                      <View className="w-8 h-8 rounded-xl bg-teal-500/10 items-center justify-center">
                        <BookOpen size={17} color="#0d9488" />
                      </View>
                      <View className="flex-1">
                        <Text className="text-sm font-extrabold text-textPrimary">
                          {t('progressScreen.chapter4SkillsTitle')}
                        </Text>
                        <Text className="text-[11px] text-textTertiary">
                          {t('progressScreen.chapter4SkillsSub')}
                        </Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      className="flex-row items-center gap-1.5 bg-surfaceSubtle px-3 py-1.5 rounded-xl border border-slate-100"
                      onPress={() => setIsCourse4SkillsFilterModalOpen(true)}
                      activeOpacity={0.7}
                    >
                      <Filter size={12} color={theme.colors.textSecondary} />
                      <Text
                        className="text-xs font-bold text-textSecondary max-w-[90px]"
                        numberOfLines={1}
                      >
                        {selected4SkillsCourseLabel}
                      </Text>
                      <ChevronDown size={13} color={theme.colors.textSecondary} />
                    </TouchableOpacity>
                  </View>

                  <View className="flex-row gap-2 my-2.5">
                    <View className="flex-1 bg-surfaceSubtle/70 rounded-2xl p-2.5 border border-slate-100">
                      <Text className="text-[10px] font-bold text-textTertiary uppercase">
                        {t('progressScreen.highestStat')}
                      </Text>
                      <Text className="text-base font-black text-textPrimary mt-0.5">
                        {growth.chapter4SkillsStats.maxScore}%
                      </Text>
                    </View>
                    <View className="flex-1 bg-surfaceSubtle/70 rounded-2xl p-2.5 border border-slate-100">
                      <Text className="text-[10px] font-bold text-textTertiary uppercase">
                        {t('progressScreen.averageStat')}
                      </Text>
                      <Text className="text-base font-black text-textPrimary mt-0.5">
                        {growth.chapter4SkillsStats.avgScore}%
                      </Text>
                    </View>
                    <View className="flex-1 bg-surfaceSubtle/70 rounded-2xl p-2.5 border border-slate-100">
                      <Text className="text-[10px] font-bold text-textTertiary uppercase">
                        {t('progressScreen.passRateStat')}
                      </Text>
                      <Text className="text-base font-black text-teal-600 mt-0.5">
                        {growth.chapter4SkillsStats.passRate}%
                      </Text>
                    </View>
                  </View>

                  <GrowthMobileChart
                    data={growth.chapter4SkillsPoints}
                    unit="%"
                    maxScore={100}
                    targetScore={70}
                    accentColor="#0d9488"
                    emptyMessage={t('progressScreen.empty4SkillsChapter')}
                  />
                </View>

                <View className="bg-surface rounded-3xl border border-slate-100 p-4 shadow-xs">
                  <View className="flex-row items-center gap-2 mb-1">
                    <View className="w-8 h-8 rounded-xl bg-indigo-500/10 items-center justify-center">
                      <TrendingUp size={17} color="#4f46e5" />
                    </View>
                    <View className="flex-1">
                      <Text className="text-sm font-extrabold text-textPrimary">
                        {t('progressScreen.toeic2SkillsTitle')}
                      </Text>
                      <Text className="text-[11px] text-textTertiary">
                        {t('progressScreen.toeic2SkillsScale')}
                      </Text>
                    </View>
                  </View>

                  <Text className="text-xs text-textSecondary leading-4 mb-3">
                    {t('progressScreen.toeic2SkillsDesc')}
                  </Text>

                  <View className="flex-row gap-2 mb-2.5">
                    <View className="flex-1 bg-surfaceSubtle/70 rounded-2xl p-2.5 border border-slate-100">
                      <Text className="text-[10px] font-bold text-textTertiary uppercase">
                        {t('progressScreen.baseline2Skills')}
                      </Text>
                      <Text className="text-base font-black text-textSecondary mt-0.5">
                        {growth.toeic2SkillsStats.startScore > 0 ? t('progressScreen.pointsUnit', { points: growth.toeic2SkillsStats.startScore }) : '—'}
                      </Text>
                    </View>
                    <View className="flex-1 bg-surfaceSubtle/70 rounded-2xl p-2.5 border border-slate-100">
                      <Text className="text-[10px] font-bold text-textTertiary uppercase">
                        {t('progressScreen.record')}
                      </Text>
                      <Text className="text-base font-black text-indigo-600 mt-0.5">
                        {growth.toeic2SkillsStats.bestTestScore > 0 ? t('progressScreen.pointsUnit', { points: growth.toeic2SkillsStats.bestTestScore }) : '—'}
                      </Text>
                    </View>
                    <View className="flex-1 bg-surfaceSubtle/70 rounded-2xl p-2.5 border border-slate-100">
                      <Text className="text-[10px] font-bold text-textTertiary uppercase">
                        {t('progressScreen.growth')}
                      </Text>
                      <Text className="text-base font-black text-emerald-600 mt-0.5">
                        {growth.toeic2SkillsStats.netGrowth >= 0
                          ? t('progressScreen.netGrowthPlus', { points: growth.toeic2SkillsStats.netGrowth })
                          : t('progressScreen.netGrowthNormal', { points: growth.toeic2SkillsStats.netGrowth })}
                      </Text>
                    </View>
                  </View>

                  <GrowthMobileChart
                    data={growth.toeic2SkillsPoints}
                    unit={t('progressScreen.pointsShort')}
                    maxScore={990}
                    baselineScore={growth.toeic2SkillsStats.startScore > 0 ? growth.toeic2SkillsStats.startScore : undefined}
                    targetScore={Number(user?.target_toeic_score) || 750}
                    accentColor="#4f46e5"
                    emptyMessage={t('progressScreen.empty2SkillsToeic')}
                  />

                  <View className="flex-row flex-wrap items-center gap-3 pt-3 mt-3 border-t border-slate-100">
                    <View className="flex-row items-center gap-1.5">
                      <View className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                      <Text className="text-[10px] font-medium text-textTertiary">{t('progressScreen.baselineLegend2Skills')}</Text>
                    </View>
                    <View className="flex-row items-center gap-1.5">
                      <View className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                      <Text className="text-[10px] font-medium text-textTertiary">{t('progressScreen.practiceLegend2Skills')}</Text>
                    </View>
                    <View className="flex-row items-center gap-1.5">
                      <View className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                      <Text className="text-[10px] font-medium text-textTertiary">{t('progressScreen.graduationLegend2Skills')}</Text>
                    </View>
                  </View>
                </View>

                <View className="bg-surface rounded-3xl border border-slate-100 p-4 shadow-xs">
                  <View className="flex-row items-center gap-2 mb-1">
                    <View className="w-8 h-8 rounded-xl bg-purple-500/10 items-center justify-center">
                      <TrendingUp size={17} color="#7c3aed" />
                    </View>
                    <View className="flex-1">
                      <Text className="text-sm font-extrabold text-textPrimary">
                        {t('progressScreen.toeic4SkillsTitle')}
                      </Text>
                      <Text className="text-[11px] text-textTertiary">
                        {t('progressScreen.toeic4SkillsScale')}
                      </Text>
                    </View>
                  </View>

                  <Text className="text-xs text-textSecondary leading-4 mb-3">
                    {t('progressScreen.toeic4SkillsDesc')}
                  </Text>

                  <View className="flex-row gap-2 mb-2.5">
                    <View className="flex-1 bg-surfaceSubtle/70 rounded-2xl p-2.5 border border-slate-100">
                      <Text className="text-[10px] font-bold text-textTertiary uppercase">
                        {t('progressScreen.baseline4Skills')}
                      </Text>
                      <Text className="text-base font-black text-textSecondary mt-0.5">
                        {growth.toeic4SkillsStats.startScore > 0 ? t('progressScreen.pointsUnit', { points: growth.toeic4SkillsStats.startScore }) : '—'}
                      </Text>
                    </View>
                    <View className="flex-1 bg-surfaceSubtle/70 rounded-2xl p-2.5 border border-slate-100">
                      <Text className="text-[10px] font-bold text-textTertiary uppercase">
                        {t('progressScreen.record')}
                      </Text>
                      <Text className="text-base font-black text-purple-600 mt-0.5">
                        {growth.toeic4SkillsStats.bestTestScore > 0 ? t('progressScreen.pointsUnit', { points: growth.toeic4SkillsStats.bestTestScore }) : '—'}
                      </Text>
                    </View>
                    <View className="flex-1 bg-surfaceSubtle/70 rounded-2xl p-2.5 border border-slate-100">
                      <Text className="text-[10px] font-bold text-textTertiary uppercase">
                        {t('progressScreen.growth')}
                      </Text>
                      <Text className="text-base font-black text-emerald-600 mt-0.5">
                        {growth.toeic4SkillsStats.netGrowth >= 0
                          ? t('progressScreen.netGrowthPlus', { points: growth.toeic4SkillsStats.netGrowth })
                          : t('progressScreen.netGrowthNormal', { points: growth.toeic4SkillsStats.netGrowth })}
                      </Text>
                    </View>
                  </View>

                  <GrowthMobileChart
                    data={growth.toeic4SkillsPoints}
                    unit={t('progressScreen.pointsShort')}
                    maxScore={990}
                    baselineScore={growth.toeic4SkillsStats.startScore > 0 ? growth.toeic4SkillsStats.startScore : undefined}
                    targetScore={Number(user?.target_toeic_score) || 750}
                    accentColor="#7c3aed"
                    emptyMessage={t('progressScreen.empty4SkillsToeic')}
                  />

                  <View className="flex-row flex-wrap items-center gap-3 pt-3 mt-3 border-t border-slate-100">
                    <View className="flex-row items-center gap-1.5">
                      <View className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                      <Text className="text-[10px] font-medium text-textTertiary">{t('progressScreen.baselineLegend4Skills')}</Text>
                    </View>
                    <View className="flex-row items-center gap-1.5">
                      <View className="w-2.5 h-2.5 rounded-full bg-purple-500" />
                      <Text className="text-[10px] font-medium text-textTertiary">{t('progressScreen.practiceLegend4Skills')}</Text>
                    </View>
                    <View className="flex-row items-center gap-1.5">
                      <View className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                      <Text className="text-[10px] font-medium text-textTertiary">{t('progressScreen.graduationLegend4Skills')}</Text>
                    </View>
                  </View>
                </View>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      <ProgressCourseFilterModal
        visible={isCourse2SkillsFilterModalOpen}
        onClose={() => setIsCourse2SkillsFilterModalOpen(false)}
        courses={growth.enrolled2SkillsList}
        selectedCourseId={growth.selected2SkillsCourseId}
        onSelectCourse={growth.setSelected2SkillsCourseId}
        title={t('progressScreen.filter2SkillsTitle')}
        allLabel={t('progressScreen.filter2SkillsAll')}
      />

      <ProgressCourseFilterModal
        visible={isCourse4SkillsFilterModalOpen}
        onClose={() => setIsCourse4SkillsFilterModalOpen(false)}
        courses={growth.enrolled4SkillsList}
        selectedCourseId={growth.selected4SkillsCourseId}
        onSelectCourse={growth.setSelected4SkillsCourseId}
        title={t('progressScreen.filter4SkillsTitle')}
        allLabel={t('progressScreen.filter4SkillsAll')}
      />
    </SafeAreaView>
  )
}
