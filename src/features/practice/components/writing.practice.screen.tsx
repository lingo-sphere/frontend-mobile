// Màn hình Luyện viết Writing với giao diện Studio, thẻ dạng bài có icon riêng, tìm kiếm và bộ lọc độ khó thu gọn mượt mà
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { router, useLocalSearchParams, type Href } from 'expo-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  History,
  PenLine,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useTheme } from '@/contexts/theme.context'
import {
  useMyWritingSubmissionsQuery,
  useWritingExercisesQuery,
} from '@/features/practice/hooks/use.writing.query'
import type {
  WritingExercise,
  WritingSubmission,
} from '@/features/practice/types/writing.practice'
import type { MobileWritingDraft } from '@/features/practice/lib/writing.mobile'
import {
  PRACTICE_DIFFICULTIES,
  practiceDifficultyLabel,
  resolvePracticeDifficulty,
  type PracticeDifficulty,
} from '@/features/practice/lib/practice.difficulty'
import { writingTimeOptions } from '@/features/practice/lib/writing.time.mode'
import { failureText } from '@/features/practice/components/practice.ui'
import {
  WritingDraftCard,
  WritingExerciseCard,
  WritingHistoryCard,
  WritingListSkeleton,
  getWritingFormatMeta,
} from '@/features/practice/components/writing.exercise.card'
import { WritingDetailModal } from '@/features/practice/components/writing.detail.modal'
import { WritingWorkspace } from '@/features/practice/components/writing.workspace'
import { WritingResultModal } from '@/features/practice/components/writing.result.modal'
import { AnimatedSegmentedControl } from '@/components/ui/motion/animated.segmented.control'
import { AnimatedSelectionChip } from '@/components/ui/motion/animated.selection.chip'
import { AnimatedCollapsible } from '@/components/ui/motion/animated.collapsible'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import {
  MOTION_SPRING,
  useMotionReduced,
} from '@/components/ui/motion/motion.tokens'

function InlineBanner({
  message,
  onRetry,
  retryLabel = 'Thử lại',
}: {
  message: string
  onRetry?: () => void
  retryLabel?: string
}) {
  const { colors, isDark } = useTheme()
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        padding: 13,
        borderRadius: 16,
        backgroundColor: isDark ? 'rgba(244, 63, 94, 0.14)' : '#FFF1F2',
        borderWidth: 1,
        borderColor: isDark ? 'rgba(244, 63, 94, 0.3)' : '#FECDD3',
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
        <AlertCircle size={17} color={colors.error} />
        <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: colors.error }}>
          {message}
        </Text>
      </View>
      {onRetry ? (
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel={retryLabel}
          onPress={onRetry}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 10,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <RefreshCw size={12} color={colors.textPrimary} />
          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
            {retryLabel}
          </Text>
        </AnimatedPressable>
      ) : null}
    </View>
  )
}

export default function WritingPracticeScreen() {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors, isDark } = useTheme()
  const reducedMotion = useMotionReduced()
  const owner = useAuthStore((s) => s.user?.user_id)
  const client = useQueryClient()
  const tabOptions = useMemo(
    () =>
      [
        { value: 'list', label: isVi ? 'Danh sách bài viết' : 'Writing Tasks', icon: PenLine },
        { value: 'history', label: isVi ? 'Lịch sử làm bài' : 'History', icon: History },
      ] as const,
    [isVi],
  )

  const params = useLocalSearchParams<{
    context_id?: string
    exercise_type?: string
  }>()
  const paramContextId = typeof params.context_id === 'string' ? params.context_id : ''
  const paramExerciseType = typeof params.exercise_type === 'string' ? params.exercise_type : ''

  const [tab, setTab] = useState<'list' | 'history'>('list')
  const [search, setSearch] = useState('')
  const [type, setType] = useState(paramExerciseType)
  const [difficulty, setDifficulty] = useState<PracticeDifficulty | 'all'>('all')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [refreshing, setRefreshing] = useState(false)
  const [selected, setSelected] = useState<WritingExercise | null>(null)
  const [workspace, setWorkspace] = useState<{
    exercise: WritingExercise
    seconds: number
    parent?: string
    version?: number
  } | null>(null)
  const [result, setResult] = useState<WritingSubmission | null>(null)

  const chevronProgress = useSharedValue(0)
  useEffect(() => {
    if (reducedMotion) {
      chevronProgress.set(filtersOpen ? 1 : 0)
      return
    }
    chevronProgress.set(withSpring(filtersOpen ? 1 : 0, MOTION_SPRING.snappy))
  }, [filtersOpen, reducedMotion, chevronProgress])

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${interpolate(chevronProgress.value, [0, 1], [0, 180])}deg` },
    ],
  }))

  const exercises = useWritingExercisesQuery()
  const history = useMyWritingSubmissionsQuery(
    { page, limit: 20 },
    tab === 'history',
  )

  const drafts = useQuery({
    queryKey: ['writing-device-drafts', owner],
    enabled: !!owner && !workspace,
    queryFn: async () => {
      const prefix = `writing-draft:${owner}:`
      const keys = (await AsyncStorage.getAllKeys()).filter(
        (key) => key.startsWith(prefix) && key.endsWith(':practice'),
      )
      const pairs = await AsyncStorage.multiGet(keys)
      return pairs.flatMap(([key, text]) => {
        try {
          const value = JSON.parse(text || 'null') as MobileWritingDraft | null
          return value?.content?.trim()
            ? [
                {
                  key,
                  exerciseId: key.slice(prefix.length).split(':')[0],
                  draft: value,
                },
              ]
            : []
        } catch {
          return []
        }
      })
    },
  })

  const typeCounts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const row of exercises.data || []) {
      map[row.exercise_type] = (map[row.exercise_type] || 0) + 1
    }
    return map
  }, [exercises.data])

  const types = useMemo(
    () => [...new Set(exercises.data?.map((row) => row.exercise_type) || [])],
    [exercises.data],
  )

  const matching = useMemo(() => {
    const base = (exercises.data || []).filter(
      (row) =>
        (!type || row.exercise_type === type) &&
        (!search ||
          `${row.title} ${row.title_vi || ''} ${row.description || ''}`
            .toLowerCase()
            .includes(search.trim().toLowerCase())),
    )
    if (!paramContextId) return base
    const byContext = base.filter((row) => {
      const meta = row as WritingExercise & { context_id?: string; topic_id?: string }
      const ctxId = meta.context_id || meta.topic_id
      return Boolean(ctxId) && ctxId === paramContextId
    })
    return byContext.length > 0 ? byContext : base
  }, [exercises.data, type, search, paramContextId])

  const counts = useMemo(
    () =>
      matching.reduce(
        (acc, row) => {
          acc[
            resolvePracticeDifficulty(
              row.difficulty_level,
              row.writing_level,
              row.cefr_level,
            )
          ]++
          return acc
        },
        { EASY: 0, MEDIUM: 0, HARD: 0 },
      ),
    [matching],
  )

  const rows = useMemo(
    () =>
      matching.filter(
        (row) =>
          difficulty === 'all' ||
          resolvePracticeDifficulty(
            row.difficulty_level,
            row.writing_level,
            row.cefr_level,
          ) === difficulty,
      ),
    [matching, difficulty],
  )

  const totalListPages = Math.max(1, Math.ceil(rows.length / 9))
  const current = Math.min(page, totalListPages)
  const pagedRows = useMemo(
    () => rows.slice((current - 1) * 9, current * 9),
    [rows, current],
  )

  const activeFilterCount =
    (difficulty !== 'all' ? 1 : 0) + (type ? 1 : 0) + (search.trim() ? 1 : 0)

  const refresh = () => {
    void client.invalidateQueries({
      queryKey: ['writing-device-drafts', owner],
    })
    void client.invalidateQueries({ queryKey: ['practice'] })
  }

  const handlePullRefresh = async () => {
    setRefreshing(true)
    try {
      if (tab === 'list') {
        await Promise.all([
          exercises.refetch(),
          owner ? drafts.refetch() : Promise.resolve(),
        ])
      } else if (owner) {
        await history.refetch()
      }
    } finally {
      setRefreshing(false)
    }
  }

  const handleResetFilters = () => {
    setSearch('')
    setType('')
    setDifficulty('all')
    setPage(1)
  }

  if (workspace) {
    return (
      <>
        <WritingWorkspace
          key={`${workspace.exercise.id}:${workspace.parent || 'practice'}`}
          exercise={workspace.exercise}
          timeLimitSeconds={workspace.seconds}
          parentSubmissionId={workspace.parent}
          versionNumber={workspace.version || 1}
          onBack={() => {
            setWorkspace(null)
            refresh()
          }}
          onFinish={(value) => {
            setWorkspace(null)
            setResult(value)
            refresh()
          }}
        />
        <WritingResultModal
          visible={!!result}
          submission={result}
          exercise={workspace.exercise}
          onClose={() => setResult(null)}
          onTryAgain={() => setResult(null)}
        />
      </>
    )
  }

  const resolvedDrafts = (drafts.data || [])
    .map((row) => ({
      ...row,
      exercise: exercises.data?.find((ex) => ex.id === row.exerciseId),
    }))
    .filter(
      (
        item,
      ): item is {
        key: string
        exerciseId: string
        draft: MobileWritingDraft
        exercise: WritingExercise
      } => Boolean(item.exercise),
    )

  const totalHeaderCount =
    tab === 'list'
      ? isVi
        ? `${exercises.data?.length ?? 0} bài`
        : `${exercises.data?.length ?? 0} tasks`
      : isVi
        ? `${history.data?.total ?? history.data?.items.length ?? 0} bài`
        : `${history.data?.total ?? history.data?.items.length ?? 0} saved`

  const totalPages =
    tab === 'list' ? totalListPages : history.data?.total_pages ?? 1
  const currentPage = tab === 'list' ? current : page

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaView
        edges={['top']}
        style={{
          backgroundColor: '#2B35CE',
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
          shadowColor: '#1E2594',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.22,
          shadowRadius: 16,
          elevation: 6,
        }}
      >
        <View style={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 16, gap: 14 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={isVi ? 'Quay lại' : 'Go back'}
              onPress={() => router.back()}
              style={{
                width: 40,
                height: 40,
                borderRadius: 14,
                backgroundColor: 'rgba(255, 255, 255, 0.16)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.22)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ChevronLeft size={22} color="#FFFFFF" />
            </AnimatedPressable>

            <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
              <Text
                accessibilityRole="header"
                style={{
                  fontSize: 18,
                  fontWeight: '800',
                  color: '#FFFFFF',
                  letterSpacing: -0.3,
                }}
              >
                {isVi ? 'Luyện viết Writing' : 'Writing Practice'}
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '500',
                  color: 'rgba(255, 255, 255, 0.82)',
                }}
              >
                {isVi
                  ? 'Chấm điểm AI chi tiết & lưu bản nháp'
                  : 'Detailed AI grading & auto-saved drafts'}
              </Text>
            </View>

            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 12,
                backgroundColor: 'rgba(255, 255, 255, 0.16)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.22)',
                minWidth: 46,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFFFFF' }}>
                {totalHeaderCount}
              </Text>
            </View>
          </View>

          <AnimatedSegmentedControl
            options={tabOptions}
            value={tab}
            onChange={(nextTab) => {
              setTab(nextTab)
              setPage(1)
            }}
            compact
          />
        </View>
      </SafeAreaView>

      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handlePullRefresh()}
            tintColor={colors.primary}
          />
        }
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 36,
          gap: 14,
        }}
      >
        {tab === 'history' ? (
          <>
            {!owner ? (
              <InlineBanner
                message={
                  isVi
                    ? 'Hãy đăng nhập để xem lịch sử bài viết.'
                    : 'Please sign in to view your writing history.'
                }
                retryLabel={isVi ? 'Thử lại' : 'Retry'}
              />
            ) : history.isPending ? (
              <WritingListSkeleton />
            ) : history.error ? (
              <InlineBanner
                message={failureText(history.error)}
                onRetry={() => void history.refetch()}
                retryLabel={isVi ? 'Thử lại' : 'Retry'}
              />
            ) : history.data?.items.length ? (
              <View style={{ gap: 10 }}>
                {history.data.items.map((row) => (
                  <WritingHistoryCard
                    key={row.id}
                    row={row}
                    onOpen={() =>
                      router.push(
                        `/practice/writing-result?submission_id=${row.id}&from=history` as Href,
                      )
                    }
                  />
                ))}
              </View>
            ) : (
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 22,
                  borderWidth: 1,
                  borderColor: colors.border,
                  padding: 28,
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <View
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 16,
                    backgroundColor: colors.surfaceSubtle,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <History size={24} color={colors.textTertiary} />
                </View>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: '700',
                    color: colors.textPrimary,
                  }}
                >
                  {isVi ? 'Chưa có bài viết đã nộp' : 'No submitted essays yet'}
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    textAlign: 'center',
                    color: colors.textSecondary,
                  }}
                >
                  {isVi
                    ? 'Hoàn thành một bài tập viết để nhận nhận xét AI và lưu lại lịch sử tiến bộ.'
                    : 'Complete a writing task to receive AI feedback and track your progress.'}
                </Text>
              </View>
            )}
          </>
        ) : (
          <>
            {drafts.error ? (
              <InlineBanner
                message={
                  isVi
                    ? 'Chưa đọc được bản nháp trên thiết bị.'
                    : 'Could not load drafts from this device.'
                }
                onRetry={() => void drafts.refetch()}
                retryLabel={isVi ? 'Thử lại' : 'Retry'}
              />
            ) : resolvedDrafts.length ? (
              <View style={{ gap: 8 }}>
                {resolvedDrafts.map((row) => {
                  const words = row.draft.content.trim().split(/\s+/).filter(Boolean).length
                  return (
                    <WritingDraftCard
                      key={row.key}
                      title={
                        (isVi
                          ? row.exercise.title_vi || row.exercise.title
                          : row.exercise.title || row.exercise.title_vi) || ''
                      }
                      wordCount={words}
                      onResume={() =>
                        setWorkspace({
                          exercise: row.exercise,
                          seconds:
                            row.draft.time_limit_seconds &&
                            row.draft.time_limit_seconds > 0
                              ? row.draft.time_limit_seconds
                              : writingTimeOptions(
                                  row.exercise.exercise_type,
                                  row.exercise.estimated_minutes,
                                ).normal,
                        })
                      }
                    />
                  )
                })}
              </View>
            ) : null}

            <View style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 9,
                    minHeight: 46,
                    paddingHorizontal: 13,
                    borderRadius: 16,
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  <Search size={17} color={colors.textTertiary} />
                  <TextInput
                    accessibilityLabel={isVi ? 'Tìm kiếm bài viết' : 'Search writing tasks'}
                    value={search}
                    onChangeText={(value) => {
                      setSearch(value)
                      setPage(1)
                    }}
                    placeholder={
                      isVi ? 'Tìm bài viết theo chủ đề…' : 'Search tasks by topic…'
                    }
                    placeholderTextColor={colors.textTertiary}
                    style={{
                      flex: 1,
                      fontSize: 14,
                      color: colors.textPrimary,
                      paddingVertical: 8,
                    }}
                  />
                  {search.length > 0 ? (
                    <AnimatedPressable
                      accessibilityRole="button"
                      accessibilityLabel={isVi ? 'Xóa từ khóa tìm kiếm' : 'Clear search'}
                      onPress={() => {
                        setSearch('')
                        setPage(1)
                      }}
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        backgroundColor: colors.surfaceSubtle,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <X size={13} color={colors.textSecondary} />
                    </AnimatedPressable>
                  ) : null}
                </View>

                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={isVi ? 'Mở bộ lọc độ khó' : 'Toggle difficulty filter'}
                  onPress={() => setFiltersOpen((prev) => !prev)}
                  style={{
                    minHeight: 46,
                    paddingHorizontal: 13,
                    borderRadius: 16,
                    backgroundColor:
                      difficulty !== 'all' || filtersOpen
                        ? isDark
                          ? 'rgba(99, 102, 241, 0.22)'
                          : '#EEF2FF'
                        : colors.surface,
                    borderWidth: 1,
                    borderColor:
                      difficulty !== 'all' || filtersOpen
                        ? colors.primary
                        : colors.border,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <SlidersHorizontal
                    size={16}
                    color={
                      difficulty !== 'all' || filtersOpen
                        ? colors.primary
                        : colors.textSecondary
                    }
                  />
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '700',
                      color:
                        difficulty !== 'all' || filtersOpen
                          ? colors.primary
                          : colors.textPrimary,
                    }}
                  >
                    {isVi ? 'Độ khó' : 'Difficulty'}
                  </Text>
                  <Animated.View style={chevronStyle}>
                    <ChevronDown
                      size={15}
                      color={
                        difficulty !== 'all' || filtersOpen
                          ? colors.primary
                          : colors.textSecondary
                      }
                    />
                  </Animated.View>
                </AnimatedPressable>
              </View>

              <AnimatedCollapsible expanded={filtersOpen}>
                <View
                  style={{
                    backgroundColor: colors.surface,
                    borderRadius: 18,
                    borderWidth: 1,
                    borderColor: colors.border,
                    padding: 13,
                    gap: 10,
                  }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: colors.textSecondary,
                      }}
                    >
                      {isVi ? 'Lọc theo độ khó' : 'Filter by difficulty'}
                    </Text>
                    {activeFilterCount > 0 ? (
                      <AnimatedPressable
                        accessibilityRole="button"
                        accessibilityLabel={isVi ? 'Đặt lại bộ lọc' : 'Reset filters'}
                        onPress={handleResetFilters}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <RotateCcw size={11} color={colors.primary} />
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '700',
                            color: colors.primary,
                          }}
                        >
                          {isVi ? 'Đặt lại' : 'Reset'}
                        </Text>
                      </AnimatedPressable>
                    ) : null}
                  </View>

                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    <AnimatedSelectionChip
                      label={isVi ? `Tất cả (${matching.length})` : `All (${matching.length})`}
                      selected={difficulty === 'all'}
                      onPress={() => {
                        setDifficulty('all')
                        setPage(1)
                      }}
                    />
                    {PRACTICE_DIFFICULTIES.map((level) => (
                      <AnimatedSelectionChip
                        key={level}
                        label={`${practiceDifficultyLabel(level, isVi)} (${counts[level]})`}
                        selected={difficulty === level}
                        onPress={() => {
                          setDifficulty(level)
                          setPage(1)
                        }}
                      />
                    ))}
                  </View>
                </View>
              </AnimatedCollapsible>
            </View>

            <View style={{ gap: 8 }}>
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '800',
                  letterSpacing: 0.5,
                  color: colors.textSecondary,
                  paddingHorizontal: 2,
                }}
              >
                {isVi ? 'DẠNG BÀI VIẾT' : 'TASK TYPES'}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 10, paddingRight: 8 }}
              >
                {['', ...types].map((key) => {
                  const meta = getWritingFormatMeta(key, isVi)
                  const Icon = meta.icon
                  const isActive = type === key
                  const count = key
                    ? typeCounts[key] || 0
                    : exercises.data?.length || 0

                  return (
                    <AnimatedPressable
                      key={key || 'all'}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: isActive }}
                      accessibilityLabel={meta.label}
                      onPress={() => {
                        setType(key)
                        setPage(1)
                      }}
                      style={{
                        minWidth: 126,
                        paddingHorizontal: 12,
                        paddingVertical: 11,
                        borderRadius: 18,
                        backgroundColor: isActive
                          ? isDark
                            ? meta.softDark
                            : meta.softLight
                          : colors.surface,
                        borderWidth: 1.5,
                        borderColor: isActive ? meta.accent : colors.border,
                        gap: 8,
                        shadowColor: isActive ? meta.accent : '#0F172A',
                        shadowOffset: { width: 0, height: 3 },
                        shadowOpacity: isActive ? 0.16 : isDark ? 0.16 : 0.04,
                        shadowRadius: 8,
                        elevation: isActive ? 2 : 1,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                        }}
                      >
                        <View
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: 10,
                            backgroundColor: isActive
                              ? meta.accent
                              : isDark
                                ? meta.softDark
                                : meta.softLight,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Icon
                            size={15}
                            color={isActive ? '#FFFFFF' : meta.accent}
                          />
                        </View>
                        {isActive ? (
                          <View
                            style={{
                              width: 18,
                              height: 18,
                              borderRadius: 9,
                              backgroundColor: meta.accent,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Check size={11} color="#FFFFFF" strokeWidth={3} />
                          </View>
                        ) : (
                          <Text
                            style={{
                              fontSize: 11,
                              fontWeight: '700',
                              color: colors.textTertiary,
                            }}
                          >
                            {count}
                          </Text>
                        )}
                      </View>
                      <View style={{ gap: 1 }}>
                        <Text
                          numberOfLines={1}
                          style={{
                            fontSize: 12,
                            fontWeight: '800',
                            color: isActive ? meta.accent : colors.textPrimary,
                          }}
                        >
                          {meta.shortLabel}
                        </Text>
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '600',
                            color: colors.textSecondary,
                          }}
                        >
                          {count} {isVi ? 'bài tập' : 'tasks'}
                        </Text>
                      </View>
                    </AnimatedPressable>
                  )
                })}
              </ScrollView>
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 2,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: colors.textSecondary,
                }}
              >
                {isVi
                  ? `Tìm thấy ${rows.length} bài · Hiển thị ${rows.length ? (current - 1) * 9 + 1 : 0}–${Math.min(current * 9, rows.length)}`
                  : `Found ${rows.length} tasks · Showing ${rows.length ? (current - 1) * 9 + 1 : 0}–${Math.min(current * 9, rows.length)}`}
              </Text>
              {activeFilterCount > 0 ? (
                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={isVi ? 'Xóa bộ lọc' : 'Clear filters'}
                  onPress={handleResetFilters}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                >
                  <RotateCcw size={11} color={colors.primary} />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: colors.primary,
                    }}
                  >
                    {isVi ? 'Đặt lại' : 'Reset'}
                  </Text>
                </AnimatedPressable>
              ) : null}
            </View>

            {exercises.isPending ? (
              <WritingListSkeleton />
            ) : exercises.error ? (
              <InlineBanner
                message={failureText(exercises.error)}
                onRetry={() => void exercises.refetch()}
                retryLabel={isVi ? 'Thử lại' : 'Retry'}
              />
            ) : pagedRows.length ? (
              <View style={{ gap: 12 }}>
                {pagedRows.map((row) => (
                  <WritingExerciseCard
                    key={row.id}
                    exercise={row}
                    onSelect={setSelected}
                  />
                ))}
              </View>
            ) : (
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 22,
                  borderWidth: 1,
                  borderColor: colors.border,
                  padding: 28,
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <View
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 16,
                    backgroundColor: colors.surfaceSubtle,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <PenLine size={24} color={colors.textTertiary} />
                </View>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: '700',
                    color: colors.textPrimary,
                  }}
                >
                  {isVi ? 'Không tìm thấy bài viết phù hợp' : 'No matching writing tasks'}
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    textAlign: 'center',
                    color: colors.textSecondary,
                  }}
                >
                  {isVi
                    ? 'Hãy thử đổi từ khóa tìm kiếm, dạng bài hoặc mức độ khó khác.'
                    : 'Try changing your search keyword, task type, or difficulty.'}
                </Text>
                {activeFilterCount > 0 ? (
                  <AnimatedPressable
                    accessibilityRole="button"
                    accessibilityLabel={isVi ? 'Đặt lại bộ lọc' : 'Reset filters'}
                    onPress={handleResetFilters}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 9,
                      borderRadius: 12,
                      backgroundColor: colors.primary,
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>
                      {isVi ? 'Đặt lại bộ lọc' : 'Reset filters'}
                    </Text>
                  </AnimatedPressable>
                ) : null}
              </View>
            )}
          </>
        )}

        {totalPages > 1 ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
              paddingTop: 4,
            }}
          >
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={isVi ? 'Trang trước' : 'Previous page'}
              disabled={currentPage <= 1}
              onPress={() => setPage((prev) => Math.max(1, prev - 1))}
              style={{
                width: 40,
                height: 40,
                borderRadius: 13,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: currentPage <= 1 ? 0.4 : 1,
              }}
            >
              <ChevronLeft size={18} color={colors.textPrimary} />
            </AnimatedPressable>

            <View
              style={{
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 999,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '700',
                  color: colors.textPrimary,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {isVi
                  ? `Trang ${currentPage} / ${totalPages}`
                  : `Page ${currentPage} / ${totalPages}`}
              </Text>
            </View>

            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={isVi ? 'Trang tiếp' : 'Next page'}
              disabled={currentPage >= totalPages}
              onPress={() => setPage((prev) => Math.min(totalPages, prev + 1))}
              style={{
                width: 40,
                height: 40,
                borderRadius: 13,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: currentPage >= totalPages ? 0.4 : 1,
              }}
            >
              <ChevronRight size={18} color={colors.textPrimary} />
            </AnimatedPressable>
          </View>
        ) : null}
      </ScrollView>

      <WritingDetailModal
        visible={!!selected}
        exercise={selected}
        onClose={() => setSelected(null)}
        onStart={(exercise, seconds) => {
          setSelected(null)
          setWorkspace({ exercise, seconds })
        }}
      />

      <WritingResultModal
        visible={!!result}
        submission={result}
        exercise={
          result?.exercise ||
          exercises.data?.find((row) => row.id === result?.exercise_id) ||
          null
        }
        onClose={() => {
          setResult(null)
          setTab('history')
        }}
        onTryAgain={() => {
          const exercise = exercises.data?.find(
            (row) => row.id === result?.exercise_id,
          )
          if (exercise) {
            setWorkspace({
              exercise,
              seconds: writingTimeOptions(
                exercise.exercise_type,
                exercise.estimated_minutes,
              ).normal,
              parent: result?.id,
              version: (result?.version_number || 1) + 1,
            })
          }
          setResult(null)
        }}
      />
    </View>
  )
}
