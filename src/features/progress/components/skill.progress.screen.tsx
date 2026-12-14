// Màn hình Tiến độ học tập gọn gàng: 3 tab (Khóa học · Kỹ năng · Từ vựng), Kỹ năng dạng Tổng quan trước (Overview-first), chuẩn ETS & Dark Mode.
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  Award,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Layers,
  Sparkles,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { api } from '@/services/api.client'
import { pronunciationService } from '@/features/practice/services/pronunciation.service'
import { useAllCoursesQuery } from '@/features/courses/hooks/use.courses.query'
import { currentPlacementScores } from '@/features/toeic/lib/score.upgrade'
import { progressService } from '../services/progress.service'
import {
  useCoursesProgressQuery,
  useVocabularyDashboardQuery,
} from '../hooks/use.progress.query'
import {
  SKILL_FILTER_OPTIONS,
  formatSkillLabel,
  getWeaknessTitle,
  resolveSkillPracticeRoute,
  sortWeaknessesByWrongCount,
} from '../utils/progress.sync.utils'
import type {
  SkillsSummary,
  SkillType,
  TimePeriod,
  WeaknessAnalysis,
} from '../types/progress.types'
import { tUi } from '@/i18n/ui.text'

export type ProgressTabKey =
  | 'OVERVIEW'
  | 'SKILLS'
  | 'RECENT_TESTS'
  | 'GROWTH_ANALYTICS'
  | 'VOCABULARY'

type VisibleTabKey = 'OVERVIEW' | 'SKILLS' | 'VOCABULARY'
type SkillFocusKey = 'overview' | SkillType

const VISIBLE_TABS: Array<{ key: VisibleTabKey; labelVi: string; labelEn: string }> = [
  { key: 'OVERVIEW', labelVi: 'Khóa học', labelEn: 'Courses' },
  { key: 'SKILLS', labelVi: 'Kỹ năng', labelEn: 'Skills' },
  { key: 'VOCABULARY', labelVi: 'Từ vựng', labelEn: 'Vocab' },
]

const PERIOD_OPTIONS: Array<{ value: TimePeriod; labelVi: string; labelEn: string }> = [
  { value: 'today', labelVi: 'Hôm nay', labelEn: 'Today' },
  { value: '7d', labelVi: '7 ngày', labelEn: '7d' },
  { value: '30d', labelVi: '30 ngày', labelEn: '30d' },
  { value: '90d', labelVi: '90 ngày', labelEn: '90d' },
  { value: 'all', labelVi: 'Tất cả', labelEn: 'All' },
]

const DIMENSION_LABELS_VI: Record<string, string> = {
  get task_achievement() { return tUi('Hoàn thành yêu cầu') },
  get grammatical_accuracy() { return tUi('Ngữ pháp') },
  get grammar() { return tUi('Ngữ pháp') },
  get lexical_resource() { return tUi('Từ vựng') },
  get vocabulary() { return tUi('Từ vựng') },
  get coherence() { return tUi('Mạch lạc') },
  get pronunciation() { return tUi('Phát âm') },
  get fluency() { return tUi('Lưu loát') },
  get naturalness() { return tUi('Tự nhiên') },
  get register() { return tUi('Văn phong') },
  get main_idea() { return tUi('Ý chính') },
  get detail() { return tUi('Chi tiết') },
  get inference() { return tUi('Suy luận') },
  get vocabulary_in_context() { return tUi('Từ vựng ngữ cảnh') },
  get purpose() { return tUi('Mục đích') },
  get dictation() { return tUi('Nghe chép chính tả') },
  get comprehension() { return tUi('Nghe hiểu') },
}

const coreSkills = SKILL_FILTER_OPTIONS.filter((item) => item.key !== 'all') as Array<{
  key: SkillType
  labelVi: string
  labelEn: string
}>

function formatDimensionLabel(key: string, fallbackName: string | undefined, vi: boolean): string {
  if (fallbackName && fallbackName.trim() && !fallbackName.includes('_')) return fallbackName.trim()
  const norm = key.trim().toLowerCase()
  if (vi && DIMENSION_LABELS_VI[norm]) return DIMENSION_LABELS_VI[norm]
  return norm.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function resolveInitialState(
  tabParam?: string,
  skillParam?: string,
): { tab: VisibleTabKey; focus: SkillFocusKey } {
  const normalized = String(tabParam || '').toUpperCase()
  if (normalized === 'VOCABULARY') {
    return { tab: 'VOCABULARY', focus: 'overview' }
  }
  if (normalized === 'SKILLS' || normalized === 'GROWTH_ANALYTICS') {
    const matched = coreSkills.find((s) => s.key === skillParam)?.key ?? 'overview'
    return { tab: 'SKILLS', focus: matched }
  }
  if (skillParam && coreSkills.some((s) => s.key === skillParam)) {
    return { tab: 'SKILLS', focus: skillParam as SkillType }
  }
  return { tab: 'OVERVIEW', focus: 'overview' }
}

export function SkillProgressScreen() {
  const { colors, isDark } = useTheme()
  const { i18n } = useTranslation()
  const vi = i18n.language.startsWith('vi')
  const queryClient = useQueryClient()
  const params = useLocalSearchParams<{ skill?: string; tab?: string }>()

  const initial = useMemo(
    () => resolveInitialState(params.tab, params.skill),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const [activeTab, setActiveTab] = useState<VisibleTabKey>(initial.tab)
  const [focus, setFocus] = useState<SkillFocusKey>(initial.focus)
  const [period, setPeriod] = useState<TimePeriod>('7d')
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    if (!params.tab && !params.skill) return
    if (String(params.tab || '').toUpperCase() === 'RECENT_TESTS') {
      router.replace('/exam-history')
      return
    }
    const next = resolveInitialState(params.tab, params.skill)
    setActiveTab(next.tab)
    if (params.skill) {
      setFocus(next.focus)
    }
  }, [params.tab, params.skill])

  const user = useAuthStore((state) => state.user)
  const owner = user?.user_id || user?.id || ''

  const coursesProgressQuery = useCoursesProgressQuery(Boolean(owner))
  const allCoursesQuery = useAllCoursesQuery()
  const vocabDashboardQuery = useVocabularyDashboardQuery(
    owner,
    Boolean(owner) && activeTab === 'VOCABULARY',
    period,
  )

  const needSkillsSummary = Boolean(owner) && activeTab === 'SKILLS'

  const skillSummaryQuery = useQuery({
    queryKey: ['progress', 'compact-summary', owner, period],
    enabled: needSkillsSummary,
    staleTime: 60 * 1000,
    queryFn: async () => {
      const id = encodeURIComponent(owner)
      return api.get<SkillsSummary>(`/practice/analytics/${id}/summary`, { period })
    },
  })

  const overviewWeaknessesQuery = useQuery({
    queryKey: ['progress', 'overview-weaknesses', owner, period],
    enabled: needSkillsSummary && focus === 'overview',
    staleTime: 60 * 1000,
    queryFn: () => progressService.getAllWeaknesses(owner, 6, period),
  })

  const selectedSkill: SkillType | null = focus === 'overview' ? null : focus

  const skillDetailQuery = useQuery({
    queryKey: ['progress', 'compact-skill-detail', owner, selectedSkill, period],
    enabled: needSkillsSummary && Boolean(selectedSkill),
    staleTime: 60 * 1000,
    queryFn: async () => {
      const id = encodeURIComponent(owner)
      const target = selectedSkill!
      const [weaknesses, cefr, phonemes] = await Promise.all([
        api
          .get<WeaknessAnalysis[]>(`/practice/analytics/${id}/skill/${target}/weaknesses`, {
            period,
          })
          .catch(() => [] as WeaknessAnalysis[]),
        target === 'pronunciation'
          ? Promise.resolve(null)
          : api
              .get<{ estimated_level: string; confidence: string; recommendation?: string }>(
                `/practice/analytics/${id}/skill/${target}/cefr`,
                { period },
              )
              .catch(() => null),
        target === 'pronunciation'
          ? pronunciationService.getPhonemeMastery(owner).catch(() => null)
          : Promise.resolve(null),
      ])
      return { weaknesses, cefr, phonemes }
    },
  })

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    try {
      const tasks: Promise<unknown>[] = [allCoursesQuery.refetch()]
      if (owner) {
        tasks.push(coursesProgressQuery.refetch())
        if (activeTab === 'VOCABULARY') {
          tasks.push(vocabDashboardQuery.refetch())
        }
        if (activeTab === 'SKILLS') {
          tasks.push(skillSummaryQuery.refetch())
          if (focus === 'overview') {
            tasks.push(overviewWeaknessesQuery.refetch())
          } else if (selectedSkill) {
            tasks.push(skillDetailQuery.refetch())
          }
        }
      }
      await Promise.all(tasks)
    } finally {
      setRefreshing(false)
    }
  }, [
    owner,
    activeTab,
    focus,
    selectedSkill,
    allCoursesQuery,
    coursesProgressQuery,
    vocabDashboardQuery,
    skillSummaryQuery,
    overviewWeaknessesQuery,
    skillDetailQuery,
  ])

  const courseNameMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const course of allCoursesQuery.data || []) {
      const id = course._id || (course as unknown as { course_id?: string }).course_id
      if (id) map.set(id, course.title)
    }
    return map
  }, [allCoursesQuery.data])

  const placement = useMemo(() => currentPlacementScores(user), [user])
  const is4SkillsProfile = placement.skillsType === '4SKILLS'
  const hasPlacementScore =
    placement.lrTotal > 0 || (is4SkillsProfile && placement.swTotal > 0)

  const courseStats = useMemo(() => {
    const courses = coursesProgressQuery.data || []
    const avgProgress = courses.length
      ? Math.round(
          courses.reduce((sum, item) => sum + Number(item.progress_percentage || 0), 0) /
            courses.length,
        )
      : 0
    return { totalCourses: courses.length, avgProgress }
  }, [coursesProgressQuery.data])

  const selectedStats = selectedSkill ? skillSummaryQuery.data?.skills?.[selectedSkill] : undefined
  const isRubricSkill = selectedSkill === 'speaking' || selectedSkill === 'writing'

  const overviewWeaknesses = useMemo(
    () => sortWeaknessesByWrongCount(overviewWeaknessesQuery.data || []).slice(0, 4),
    [overviewWeaknessesQuery.data],
  )
  const skillWeaknesses = useMemo(
    () => sortWeaknessesByWrongCount(skillDetailQuery.data?.weaknesses || []).slice(0, 4),
    [skillDetailQuery.data?.weaknesses],
  )
  const dimensionEntries = useMemo(
    () =>
      Object.entries(selectedStats?.by_dimension || {}).filter(([key]) => {
        const k = key.trim().toLowerCase()
        return Boolean(k) && k !== 'general' && k !== 'unknown' && k !== 'unclassified'
      }),
    [selectedStats?.by_dimension],
  )
  const weakPhonemes = useMemo(
    () =>
      Object.values(skillDetailQuery.data?.phonemes?.phoneme_skills || {})
        .sort((a, b) => a.mastery_score - b.mastery_score)
        .slice(0, 8),
    [skillDetailQuery.data?.phonemes],
  )
  const vocabData = vocabDashboardQuery.data

  const cardStyle = {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
  } as const

  const renderPeriodFilter = () => (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary }}>
        {vi ? 'Khoảng thời gian' : 'Time range'}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {PERIOD_OPTIONS.map((item) => {
            const selected = period === item.value
            return (
              <TouchableOpacity
                key={item.value}
                onPress={() => setPeriod(item.value)}
                activeOpacity={0.8}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: selected ? colors.primary : colors.border,
                  backgroundColor: selected ? colors.primarySoft : colors.surface,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: selected ? colors.primary : colors.textSecondary,
                  }}
                >
                  {vi ? item.labelVi : item.labelEn}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>
      </ScrollView>
    </View>
  )

  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: Platform.OS === 'ios' ? colors.surface : colors.background,
      }}
      edges={['top']}
    >
      {/* Clean Header */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 16,
          paddingVertical: 12,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          backgroundColor: colors.surface,
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.75}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.surfaceSubtle,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <ChevronLeft size={20} color={colors.textPrimary} strokeWidth={2.2} />
        </TouchableOpacity>

        <Text
          style={{
            fontSize: 16,
            fontWeight: '800',
            color: colors.textPrimary,
            letterSpacing: -0.2,
          }}
        >
          {vi ? 'Tiến độ học tập' : 'Learning Progress'}
        </Text>

        <View style={{ width: 36 }} />
      </View>

      <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 14 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Compact 2-Card Summary Strip */}
        {owner ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity
              onPress={() => router.push('/placement-test')}
              activeOpacity={0.82}
              style={{
                flex: 1,
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: 18,
                padding: 14,
                gap: 4,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Award size={14} color={colors.primary} />
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.textSecondary }}>
                  {vi ? 'TOEIC hiện tại' : 'Current TOEIC'}
                </Text>
              </View>
              {hasPlacementScore ? (
                <>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: '900',
                      color: colors.textPrimary,
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    L&R {placement.lrTotal}/990
                  </Text>
                  {is4SkillsProfile ? (
                    <Text
                      style={{
                        fontSize: 11.5,
                        fontWeight: '700',
                        color: colors.primary,
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      S&W {placement.swTotal}/400
                    </Text>
                  ) : null}
                </>
              ) : (
                <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textTertiary }}>
                  {vi ? 'Chưa kiểm tra' : 'Not tested'}
                </Text>
              )}
            </TouchableOpacity>

            <View
              style={{
                flex: 1,
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: 18,
                padding: 14,
                gap: 4,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <BookOpen size={14} color={colors.primary} />
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.textSecondary }}>
                  {vi ? 'Tiến độ khóa học' : 'Course avg'}
                </Text>
              </View>
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: '900',
                  color: colors.primary,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {courseStats.avgProgress}%
              </Text>
              <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>
                {courseStats.totalCourses} {vi ? 'khóa đang học' : 'enrolled'}
              </Text>
            </View>
          </View>
        ) : null}

        {/* Clean 3-Tab Segmented Switcher (short balanced labels, zero truncation) */}
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: colors.surfaceSubtle,
            borderRadius: 14,
            padding: 4,
            borderWidth: 1,
            borderColor: colors.border,
            gap: 4,
          }}
        >
          {VISIBLE_TABS.map((tab) => {
            const active = activeTab === tab.key
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                activeOpacity={0.8}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  paddingHorizontal: 8,
                  borderRadius: 11,
                  alignItems: 'center',
                  backgroundColor: active ? colors.primary : 'transparent',
                }}
              >
                <Text
                  numberOfLines={1}
                  style={{
                    fontSize: 13,
                    fontWeight: active ? '800' : '600',
                    color: active ? colors.primaryForeground : colors.textSecondary,
                  }}
                >
                  {vi ? tab.labelVi : tab.labelEn}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>

        {!owner ? (
          <View style={cardStyle}>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
              {vi ? 'Đăng nhập để xem tiến độ học tập.' : 'Sign in to view your progress.'}
            </Text>
          </View>
        ) : null}

        {/* TAB 1: COURSES */}
        {owner && activeTab === 'OVERVIEW' ? (
          <View style={{ gap: 10 }}>
            {coursesProgressQuery.isPending ? (
              <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />
            ) : (coursesProgressQuery.data || []).length === 0 ? (
              <View style={[cardStyle, { gap: 12, alignItems: 'center' }]}>
                <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: 'center' }}>
                  {vi
                    ? 'Bạn chưa ghi danh khóa học nào.'
                    : 'You have not enrolled in any courses yet.'}
                </Text>
                <TouchableOpacity
                  onPress={() => router.push('/(tabs)/courses')}
                  activeOpacity={0.85}
                  style={{
                    backgroundColor: colors.primary,
                    paddingVertical: 11,
                    paddingHorizontal: 20,
                    borderRadius: 12,
                  }}
                >
                  <Text style={{ color: colors.primaryForeground, fontWeight: '700', fontSize: 13 }}>
                    {vi ? 'Khám phá khóa học' : 'Explore courses'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              (coursesProgressQuery.data || []).map((course, idx) => {
                const pct = Math.min(100, Math.max(0, Math.round(course.progress_percentage || 0)))
                return (
                  <TouchableOpacity
                    key={`${course.course_id || 'course'}-${idx}`}
                    onPress={() => router.push(`/course/${course.course_id}/progress` as never)}
                    activeOpacity={0.82}
                    style={[cardStyle, { gap: 10 }]}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                      }}
                    >
                      <Text
                        numberOfLines={2}
                        style={{ flex: 1, fontSize: 14, fontWeight: '800', color: colors.textPrimary }}
                      >
                        {courseNameMap.get(course.course_id) || (vi ? 'Khóa học' : 'Course')}
                      </Text>
                      <Text style={{ fontSize: 15, fontWeight: '900', color: colors.primary }}>
                        {pct}%
                      </Text>
                    </View>
                    <View
                      style={{
                        height: 7,
                        borderRadius: 999,
                        backgroundColor: colors.surfaceSubtle,
                        overflow: 'hidden',
                      }}
                    >
                      <View
                        style={{
                          height: '100%',
                          width: `${pct}%`,
                          borderRadius: 999,
                          backgroundColor: colors.primary,
                        }}
                      />
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                        {vi ? 'Bài học' : 'Lessons'}: {course.completed_lessons_count}/
                        {course.total_lessons_count} · {vi ? 'Chương' : 'Modules'}:{' '}
                        {course.completed_modules_count}/{course.total_modules_count}
                      </Text>
                      <ChevronRight size={16} color={colors.textTertiary} />
                    </View>
                  </TouchableOpacity>
                )
              })
            )}
          </View>
        ) : null}

        {/* TAB 2: SKILLS (Overview-first, drill down into each skill with zero duplication) */}
        {owner && activeTab === 'SKILLS' ? (
          <View style={{ gap: 12 }}>
            {renderPeriodFilter()}

            {/* Skill Chip Selector: Tổng quan + 6 kỹ năng */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity
                  onPress={() => setFocus('overview')}
                  activeOpacity={0.8}
                  style={{
                    paddingHorizontal: 13,
                    paddingVertical: 8,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: focus === 'overview' ? colors.primary : colors.border,
                    backgroundColor: focus === 'overview' ? colors.primary : colors.surface,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12.5,
                      fontWeight: '700',
                      color: focus === 'overview' ? colors.primaryForeground : colors.textPrimary,
                    }}
                  >
                    {vi ? 'Tổng quan' : 'Overview'}
                  </Text>
                </TouchableOpacity>

                {coreSkills.map((item) => {
                  const active = focus === item.key
                  return (
                    <TouchableOpacity
                      key={item.key}
                      onPress={() => setFocus(item.key)}
                      activeOpacity={0.8}
                      style={{
                        paddingHorizontal: 13,
                        paddingVertical: 8,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active ? colors.primary : colors.surface,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12.5,
                          fontWeight: '700',
                          color: active ? colors.primaryForeground : colors.textPrimary,
                        }}
                      >
                        {vi ? item.labelVi : item.labelEn}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>
            </ScrollView>

            {skillSummaryQuery.isPending ? (
              <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />
            ) : skillSummaryQuery.error ? (
              <View style={[cardStyle, { gap: 10 }]}>
                <Text style={{ color: colors.error, fontSize: 13 }}>
                  {skillSummaryQuery.error.message}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    void queryClient.invalidateQueries({ queryKey: ['progress', 'compact-summary', owner] })
                    void skillSummaryQuery.refetch()
                  }}
                >
                  <Text style={{ color: colors.primary, fontWeight: '700' }}>
                    {vi ? 'Thử lại' : 'Retry'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : focus === 'overview' ? (
              <View style={{ gap: 12 }}>
                {/* Overview Card: 6 Skills (tap any row to open skill detail) */}
                <View style={[cardStyle, { gap: 12 }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Layers size={15} color={colors.primary} />
                      <Text style={{ fontSize: 14.5, fontWeight: '800', color: colors.textPrimary }}>
                        {vi ? 'Tổng quan 6 kỹ năng' : '6-skill overview'}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 11, color: colors.textTertiary }}>
                      {vi ? 'Chạm để xem chi tiết' : 'Tap to inspect'}
                    </Text>
                  </View>

                  {coreSkills.map((item) => {
                    const s = skillSummaryQuery.data?.skills?.[item.key]
                    const hasData = Boolean(s?.total_questions || s?.total_attempts)
                    const pct = hasData ? Math.min(100, Math.max(0, Math.round(s?.accuracy || 0))) : 0
                    const rubric = item.key === 'speaking' || item.key === 'writing'
                    return (
                      <TouchableOpacity
                        key={item.key}
                        onPress={() => setFocus(item.key)}
                        activeOpacity={0.75}
                        style={{ gap: 5 }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary }}>
                            {vi ? item.labelVi : item.labelEn}
                          </Text>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <Text
                              style={{
                                fontSize: 12.5,
                                fontWeight: '800',
                                color: hasData ? colors.primary : colors.textTertiary,
                                fontVariant: ['tabular-nums'],
                              }}
                            >
                              {hasData ? (rubric ? `${pct}/100` : `${pct}%`) : '—'}
                            </Text>
                            <ChevronRight size={14} color={colors.textTertiary} />
                          </View>
                        </View>
                        <View
                          style={{
                            height: 6,
                            borderRadius: 999,
                            backgroundColor: colors.surfaceSubtle,
                            overflow: 'hidden',
                          }}
                        >
                          <View
                            style={{
                              height: '100%',
                              width: `${pct}%`,
                              borderRadius: 999,
                              backgroundColor: hasData
                                ? colors.primary
                                : isDark
                                  ? '#334155'
                                  : '#CBD5E1',
                            }}
                          />
                        </View>
                      </TouchableOpacity>
                    )
                  })}
                </View>

                {/* Cross-skill top weaknesses (only when present) */}
                {overviewWeaknesses.length > 0 ? (
                  <View style={[cardStyle, { gap: 10 }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Sparkles size={15} color={colors.primary} />
                      <Text style={{ fontSize: 14, fontWeight: '800', color: colors.textPrimary }}>
                        {vi ? 'Điểm cần ưu tiên cải thiện' : 'Top areas to improve'}
                      </Text>
                    </View>
                    {overviewWeaknesses.map((item, idx) => {
                      const isRubric = Boolean(item.is_rubric) || item.skill === 'writing' || item.skill === 'speaking'
                      const scoreVal = Math.round(item.accuracy_rate ?? item.accuracy ?? 0)
                      return (
                        <TouchableOpacity
                          key={`${item.skill}-${getWeaknessTitle(item, vi)}-${idx}`}
                          onPress={() => {
                            if (coreSkills.some((s) => s.key === item.skill)) {
                              setFocus(item.skill as SkillType)
                            }
                          }}
                          activeOpacity={0.78}
                          style={{
                            paddingTop: idx === 0 ? 0 : 8,
                            borderTopWidth: idx === 0 ? 0 : 1,
                            borderTopColor: colors.border,
                            gap: 3,
                          }}
                        >
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                            <Text
                              numberOfLines={1}
                              style={{ flex: 1, fontSize: 13, fontWeight: '700', color: colors.textPrimary }}
                            >
                              {getWeaknessTitle(item, vi)}
                            </Text>
                            <Text style={{ fontSize: 12, fontWeight: '800', color: colors.error }}>
                              {isRubric ? `${scoreVal}/100` : `${scoreVal}%`}
                            </Text>
                          </View>
                          <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>
                            {formatSkillLabel(item.skill, vi)}
                            {item.recommended_actions?.[0] ? ` · ${item.recommended_actions[0]}` : ''}
                          </Text>
                        </TouchableOpacity>
                      )
                    })}
                  </View>
                ) : null}
              </View>
            ) : skillDetailQuery.isPending ? (
              <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />
            ) : selectedSkill ? (
              <View style={{ gap: 12 }}>
                {/* Focused Single-Skill Card (no duplicated 6-skill card below) */}
                <View style={[cardStyle, { gap: 10 }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text style={{ fontSize: 15, fontWeight: '800', color: colors.textPrimary }}>
                      {formatSkillLabel(selectedSkill, vi)}
                    </Text>
                    {skillDetailQuery.data?.cefr &&
                    skillDetailQuery.data.cefr.confidence !== 'LOW' &&
                    skillDetailQuery.data.cefr.estimated_level ? (
                      <View
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 3,
                          borderRadius: 999,
                          backgroundColor: colors.primarySoft,
                        }}
                      >
                        <Text style={{ fontSize: 11.5, fontWeight: '800', color: colors.primary }}>
                          CEFR {skillDetailQuery.data.cefr.estimated_level}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
                    <Text
                      style={{
                        fontSize: 24,
                        fontWeight: '900',
                        color: colors.primary,
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {selectedStats?.total_questions || selectedStats?.total_attempts
                        ? isRubricSkill
                          ? `${Math.round(selectedStats.accuracy)}/100`
                          : `${Math.round(selectedStats.accuracy)}%`
                        : '—'}
                    </Text>
                    <Text style={{ fontSize: 12.5, color: colors.textSecondary }}>
                      {selectedStats?.total_attempts || selectedStats?.total_questions
                        ? vi
                          ? `${selectedStats?.total_attempts ?? 0} lượt · ${selectedStats?.total_questions ?? 0} câu`
                          : `${selectedStats?.total_attempts ?? 0} attempts · ${selectedStats?.total_questions ?? 0} items`
                        : vi
                          ? 'Chưa có bài luyện trong kỳ này'
                          : 'No practice data in this period'}
                    </Text>
                  </View>

                  {dimensionEntries.length > 0 ? (
                    <View style={{ gap: 8, paddingTop: 4 }}>
                      {dimensionEntries.slice(0, 5).map(([key, val]) => {
                        const pct = Math.min(100, Math.max(0, Math.round(val.accuracy || 0)))
                        return (
                          <View key={key} style={{ gap: 4 }}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textSecondary }}>
                                {formatDimensionLabel(key, val.name, vi)}
                              </Text>
                              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
                                {isRubricSkill ? `${pct}/100` : `${pct}%`}
                              </Text>
                            </View>
                            <View
                              style={{
                                height: 6,
                                borderRadius: 999,
                                backgroundColor: colors.surfaceSubtle,
                                overflow: 'hidden',
                              }}
                            >
                              <View
                                style={{
                                  height: '100%',
                                  width: `${pct}%`,
                                  borderRadius: 999,
                                  backgroundColor: colors.primary,
                                }}
                              />
                            </View>
                          </View>
                        )
                      })}
                    </View>
                  ) : null}

                  {selectedSkill === 'pronunciation' && weakPhonemes.length > 0 ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 4 }}>
                      {weakPhonemes.map((item) => (
                        <TouchableOpacity
                          key={item.phoneme}
                          onPress={() =>
                            router.push({
                              pathname: '/vocabulary/ipa',
                              params: { phoneme: item.phoneme, action: 'practice' },
                            })
                          }
                          style={{
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            borderRadius: 10,
                            backgroundColor: colors.surfaceSubtle,
                            borderWidth: 1,
                            borderColor: colors.border,
                          }}
                        >
                          <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary }}>
                            /{item.phoneme}/ · {Math.round(item.mastery_score)}%
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  ) : null}

                  <TouchableOpacity
                    onPress={() => router.push(resolveSkillPracticeRoute(selectedSkill) as never)}
                    activeOpacity={0.85}
                    style={{
                      marginTop: 4,
                      backgroundColor: colors.primary,
                      paddingVertical: 11,
                      borderRadius: 12,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ color: colors.primaryForeground, fontWeight: '800', fontSize: 13 }}>
                      {vi
                        ? `Luyện ${formatSkillLabel(selectedSkill, true)} ngay`
                        : `Practice ${formatSkillLabel(selectedSkill, false)}`}
                    </Text>
                  </TouchableOpacity>
                </View>

                {skillWeaknesses.length > 0 ? (
                  <View style={[cardStyle, { gap: 10 }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Sparkles size={15} color={colors.primary} />
                      <Text style={{ fontSize: 14, fontWeight: '800', color: colors.textPrimary }}>
                        {vi ? 'Điểm cần cải thiện' : 'Areas to improve'}
                      </Text>
                    </View>
                    {skillWeaknesses.map((item, idx) => (
                      <View
                        key={`${getWeaknessTitle(item, vi)}-${idx}`}
                        style={{
                          paddingTop: idx === 0 ? 0 : 8,
                          borderTopWidth: idx === 0 ? 0 : 1,
                          borderTopColor: colors.border,
                          gap: 3,
                        }}
                      >
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                          <Text
                            numberOfLines={1}
                            style={{ flex: 1, fontSize: 13, fontWeight: '700', color: colors.textPrimary }}
                          >
                            {getWeaknessTitle(item, vi)}
                          </Text>
                          <Text style={{ fontSize: 12, fontWeight: '800', color: colors.error }}>
                            {Math.round(item.accuracy_rate ?? item.accuracy ?? 0)}%
                          </Text>
                        </View>
                        {item.recommended_actions?.[0] ? (
                          <Text style={{ fontSize: 12, color: colors.textSecondary, lineHeight: 17 }}>
                            • {item.recommended_actions[0]}
                          </Text>
                        ) : null}
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* TAB 3: VOCABULARY (Dedicated clean tab) */}
        {owner && activeTab === 'VOCABULARY' ? (
          <View style={{ gap: 12 }}>
            {renderPeriodFilter()}

            {vocabDashboardQuery.isPending ? (
              <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />
            ) : !vocabData ? (
              <View style={cardStyle}>
                <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                  {vi ? 'Chưa có dữ liệu từ vựng trong kỳ này.' : 'No vocabulary data yet.'}
                </Text>
              </View>
            ) : (
              <>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  {[
                    {
                      label: vi ? 'Tổng từ đã học' : 'Learned',
                      value: String(vocabData.summary?.total_words ?? 0),
                      color: colors.textPrimary,
                    },
                    {
                      label: vi ? 'Đã thuộc vững' : 'Mastered',
                      value: String(vocabData.summary?.mastered_count ?? 0),
                      color: colors.primary,
                    },
                    {
                      label: vi ? 'Ghi nhớ 30 ngày' : '30d retention',
                      value:
                        vocabData.summary?.retention_rate_30d != null
                          ? `${Math.round(vocabData.summary.retention_rate_30d)}%`
                          : '—',
                      color: colors.textPrimary,
                    },
                    {
                      label: vi ? 'Cần ôn hôm nay' : 'Due today',
                      value: String(vocabData.summary?.due_today_count ?? 0),
                      color: colors.error,
                    },
                  ].map((stat) => (
                    <View
                      key={stat.label}
                      style={{
                        flex: 1,
                        minWidth: '45%',
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        borderWidth: 1,
                        borderRadius: 16,
                        padding: 13,
                        gap: 3,
                      }}
                    >
                      <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>{stat.label}</Text>
                      <Text style={{ fontSize: 18, fontWeight: '900', color: stat.color }}>
                        {stat.value}
                      </Text>
                    </View>
                  ))}
                </View>

                {(vocabData.top_weak_words || []).length > 0 ? (
                  <View style={[cardStyle, { gap: 8 }]}>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: colors.textPrimary }}>
                      {vi ? 'Từ hay sai gần đây' : 'Top weak words'}
                    </Text>
                    {vocabData.top_weak_words.slice(0, 6).map((item, idx) => (
                      <View
                        key={`${item.lexical_item_id || item.word}-${idx}`}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          paddingVertical: 6,
                          borderTopWidth: idx === 0 ? 0 : 1,
                          borderTopColor: colors.border,
                        }}
                      >
                        <View style={{ flex: 1, paddingRight: 10 }}>
                          <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.textPrimary }}>
                            {item.word} {item.ipa ? `(${item.ipa})` : ''}
                          </Text>
                          {item.meaning_vi ? (
                            <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                              {item.meaning_vi}
                            </Text>
                          ) : null}
                        </View>
                        <Text style={{ fontSize: 12, fontWeight: '800', color: colors.error }}>
                          {vi ? `Sai ${item.wrong_count}x` : `${item.wrong_count}x`}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                <TouchableOpacity
                  onPress={() =>
                    router.push({
                      pathname: '/vocabulary/srs-review',
                      params: { sourceType: 'DUE_SRS', sessionType: 'REVIEW' },
                    })
                  }
                  activeOpacity={0.85}
                  style={{
                    backgroundColor: colors.primary,
                    paddingVertical: 13,
                    borderRadius: 14,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: colors.primaryForeground, fontWeight: '800', fontSize: 13.5 }}>
                    {vi ? 'Ôn tập SRS' : 'Review SRS'}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        ) : null}
      </ScrollView>
      </View>
    </SafeAreaView>
  )
}
