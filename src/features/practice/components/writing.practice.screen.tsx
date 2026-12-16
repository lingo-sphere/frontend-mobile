import { PracticeDailyLimitNotice } from '@/features/practice/components/practice.daily.limit.notice'
// Màn hình Luyện viết Writing với giao diện Studio, thẻ dạng bài có icon riêng, tìm kiếm và bộ lọc độ khó thu gọn mượt mà
import { useEffect, useMemo, useState } from 'react'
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
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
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
import { hasCourseAccessPrivileges } from '@/features/auth/lib/premium.status'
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
import { PracticeGradingJobs } from '@/features/practice/components/practice.grading.jobs'
import { WritingDetailModal } from '@/features/practice/components/writing.detail.modal'
import { ContextFilter } from '@/features/practice/components/context.filter'
import { GrammarFilter } from '@/features/practice/components/grammar.filter'
import { WritingWorkspace } from '@/features/practice/components/writing.workspace'
import { WritingResultModal } from '@/features/practice/components/writing.result.modal'
import { AnimatedSegmentedControl } from '@/components/ui/motion/animated.segmented.control'
import { AnimatedSelectionChip } from '@/components/ui/motion/animated.selection.chip'
import { AnimatedCollapsible } from '@/components/ui/motion/animated.collapsible'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { showConfirm } from '@/components/ui/feedback/feedback.service'
import {
  MOTION_SPRING,
  useMotionReduced,
} from '@/components/ui/motion/motion.tokens'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const
const WRITING_TYPE_ORDER = ['DESCRIBE_PICTURE', 'WRITE_EMAIL', 'EXPRESS_OPINION'] as const
type CefrFilter = 'all' | (typeof CEFR_LEVELS)[number]

function InlineBanner({
  message,
  onRetry,
  retryLabel = tUi('Thử lại'),
}: {
  message: string
  onRetry?: () => void
  retryLabel?: string
}) {
  useUiLanguage()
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
  const isVi = i18n.language !== 'en'
  const tr = (viText: string, enText: string) => (isVi ? viText : enText)
  const { colors, isDark } = useTheme()
  const reducedMotion = useMotionReduced()
  const currentUser = useAuthStore((s) => s.user)
  const owner = currentUser?.user_id
  const client = useQueryClient()

  const tabOptions = useMemo(
    () =>
      [
        {
          value: 'list' as const,
          label: isVi ? 'Danh sách bài viết' : 'Exercises',
          icon: PenLine,
        },
        {
          value: 'history' as const,
          label: isVi ? 'Lịch sử làm bài' : 'History',
          icon: History,
        },
      ] as const,
    [isVi],
  )

  const routeParams = useLocalSearchParams<{
    context_id?: string | string[]
    grammar_knowledge_id?: string | string[]
    exercise_type?: string | string[]
  }>()
  const routeContext = Array.isArray(routeParams.context_id)
    ? routeParams.context_id[0]
    : routeParams.context_id
  const routeGrammar = Array.isArray(routeParams.grammar_knowledge_id)
    ? routeParams.grammar_knowledge_id[0]
    : routeParams.grammar_knowledge_id
  const routeExerciseType = Array.isArray(routeParams.exercise_type)
    ? routeParams.exercise_type[0]
    : routeParams.exercise_type

  const [tab, setTab] = useState<'list' | 'history'>('list')
  const [search, setSearch] = useState('')
  const [type, setType] = useState(() => (typeof routeExerciseType === 'string' ? routeExerciseType : ''))
  const [difficulty, setDifficulty] = useState<PracticeDifficulty | 'all'>('all')
  const [cefr, setCefr] = useState<CefrFilter>('all')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [refreshing, setRefreshing] = useState(false)
  const [selected, setSelected] = useState<WritingExercise | null>(null)
  const [workspace, setWorkspace] = useState<{
    exercise: WritingExercise
    seconds: number
    parent?: string
    version?: number
    initialContent?: string
  } | null>(null)
  const [result, setResult] = useState<WritingSubmission | null>(null)
  const [queuedNotice, setQueuedNotice] = useState(false)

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

  const [selectedContext, setSelectedContext] = useState('')
  const [contextDismissed, setContextDismissed] = useState(false)
  const [selectedGrammar, setSelectedGrammar] = useState('')
  const [grammarDismissed, setGrammarDismissed] = useState(false)
  const contextId =
    selectedContext ||
    (routeContext && /^[a-f\d]{24}$/i.test(routeContext) && !contextDismissed
      ? routeContext
      : '')
  const grammarId =
    selectedGrammar ||
    (routeGrammar && /^[a-f\d]{24}$/i.test(routeGrammar) && !grammarDismissed
      ? routeGrammar
      : '')
  const [historyStandard, setHistoryStandard] = useState<
    'all' | 'TOEIC' | 'PRACTICAL'
  >('all')
  const [historyLevel, setHistoryLevel] = useState<
    'all' | 'BASIC' | 'INTERMEDIATE' | 'ADVANCED'
  >('all')
  const [historySort, setHistorySort] = useState<
    'recent' | 'highest_score' | 'lowest_score'
  >('recent')

  const writingQueryParams =
    contextId || grammarId
      ? {
          ...(contextId ? { context_id: contextId } : {}),
          ...(grammarId ? { grammar_knowledge_id: grammarId } : {}),
        }
      : undefined
  const exercises = useWritingExercisesQuery(writingQueryParams)
  const history = useMyWritingSubmissionsQuery(
    {
      page,
      limit: 20,
      grading_standard: historyStandard !== 'all' ? historyStandard : undefined,
      writing_level: historyLevel !== 'all' ? historyLevel : undefined,
      sort_by: historySort,
    },
    tab === 'history',
  )

  const drafts = useQuery({
    queryKey: ['writing-device-drafts', owner],
    enabled: !!owner && !workspace,
    queryFn: async () => {
      const prefix = `writing-draft:${owner}:`
      const keys = (await AsyncStorage.getAllKeys()).filter((key) => {
        if (!key.startsWith(prefix)) return false
        const rest = key.slice(prefix.length)
        const parts = rest.split(':')
        return parts.length >= 2 && Boolean(parts[0]) && Boolean(parts[1])
      })
      const pairs = await AsyncStorage.multiGet(keys)
      return pairs
        .flatMap(([key, text]) => {
          try {
            const value = JSON.parse(text || 'null') as MobileWritingDraft | null
            if (!value?.content?.trim()) return []
            const rest = key.slice(prefix.length)
            const [exerciseId, ...scopeParts] = rest.split(':')
            const scope = scopeParts.join(':') || 'practice'
            return [
              {
                key,
                exerciseId,
                scope,
                draft: value,
              },
            ]
          } catch {
            return []
          }
        })
        .sort((a, b) => {
          const timeB = Date.parse(b.draft.updated_at || '') || 0
          const timeA = Date.parse(a.draft.updated_at || '') || 0
          return timeB - timeA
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

  const typeToeicPart = useMemo(() => {
    const map: Record<string, number> = {}
    for (const row of exercises.data || []) {
      if (row.grading_standard === 'TOEIC' && row.toeic_part && !map[row.exercise_type]) {
        map[row.exercise_type] = row.toeic_part
      }
    }
    return map
  }, [exercises.data])

  const types = useMemo<string[]>(
    () =>
      [...new Set(exercises.data?.map((row) => String(row.exercise_type || '')).filter(Boolean) || [])].sort(
        (a, b) => {
          const idxA = WRITING_TYPE_ORDER.indexOf(a as (typeof WRITING_TYPE_ORDER)[number])
          const idxB = WRITING_TYPE_ORDER.indexOf(b as (typeof WRITING_TYPE_ORDER)[number])
          if (idxA !== -1 && idxB !== -1) return idxA - idxB
          if (idxA !== -1) return -1
          if (idxB !== -1) return 1
          return a.localeCompare(b)
        },
      ),
    [exercises.data],
  )

  const activeType = useMemo(() => {
    if (type && types.includes(type)) return type
    return types[0] ?? ''
  }, [type, types])

  const matching = useMemo(
    () =>
      (exercises.data || []).filter(
        (row) =>
          (!activeType || row.exercise_type === activeType) &&
          (!search ||
            `${row.title} ${row.title_vi || ''} ${row.description || ''}`
              .toLowerCase()
              .includes(search.trim().toLowerCase())),
      ),
    [exercises.data, activeType, search],
  )

  const matchingByCefr = useMemo(
    () =>
      cefr === 'all'
        ? matching
        : matching.filter(
            (row) => (row.cefr_level || '').toUpperCase() === cefr,
          ),
    [matching, cefr],
  )

  const counts = useMemo(
    () =>
      matchingByCefr.reduce(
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
    [matchingByCefr],
  )

  const matchingByDifficulty = useMemo(
    () =>
      difficulty === 'all'
        ? matching
        : matching.filter(
            (row) =>
              resolvePracticeDifficulty(
                row.difficulty_level,
                row.writing_level,
                row.cefr_level,
              ) === difficulty,
          ),
    [matching, difficulty],
  )

  const cefrCounts = useMemo(() => {
    const acc: Record<string, number> = {
      A1: 0,
      A2: 0,
      B1: 0,
      B2: 0,
      C1: 0,
      C2: 0,
    }
    for (const row of matchingByDifficulty) {
      const lvl = (row.cefr_level || '').toUpperCase()
      if (lvl in acc) acc[lvl]++
    }
    return acc
  }, [matchingByDifficulty])

  const rows = useMemo(
    () =>
      matchingByCefr.filter(
        (row) =>
          difficulty === 'all' ||
          resolvePracticeDifficulty(
            row.difficulty_level,
            row.writing_level,
            row.cefr_level,
          ) === difficulty,
      ),
    [matchingByCefr, difficulty],
  )

  const totalListPages = Math.max(1, Math.ceil(rows.length / 9))
  const current = Math.min(page, totalListPages)
  const pagedRows = useMemo(
    () => rows.slice((current - 1) * 9, current * 9),
    [rows, current],
  )

  const drawerFilterCount =
    (difficulty !== 'all' ? 1 : 0) +
    (cefr !== 'all' ? 1 : 0) +
    (Boolean(contextId) ? 1 : 0) +
    (Boolean(grammarId) ? 1 : 0)
  const activeFilterCount =
    drawerFilterCount + (search.trim() ? 1 : 0)
  const filterButtonActive = drawerFilterCount > 0 || filtersOpen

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
    setDifficulty('all')
    setCefr('all')
    setSelectedContext('')
    setContextDismissed(true)
    setSelectedGrammar('')
    setGrammarDismissed(true)
    setPage(1)
  }

  if (workspace) {
    return (
      <WritingWorkspace
        key={`${workspace.exercise.id}:${workspace.parent || 'practice'}`}
        exercise={workspace.exercise}
        timeLimitSeconds={workspace.seconds}
        initialContent={workspace.initialContent}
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
        onQueued={() => {
          setWorkspace(null)
          setQueuedNotice(true)
          setTab('history')
          setPage(1)
          refresh()
        }}
      />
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
        scope: string
        draft: MobileWritingDraft
        exercise: WritingExercise
      } => Boolean(item.exercise),
    )
    .sort((a, b) => {
      const timeB = Date.parse(b.draft.updated_at || '') || 0
      const timeA = Date.parse(a.draft.updated_at || '') || 0
      return timeB - timeA
    })

  const totalHeaderCount =
    tab === 'list'
      ? `${exercises.data?.length ?? 0} ${tr('bài', 'tasks')}`
      : `${history.data?.total ?? history.data?.items.length ?? 0} ${tr('bài', 'items')}`

  const totalPages =
    tab === 'list' ? totalListPages : history.data?.total_pages ?? 1
  const currentPage = tab === 'list' ? current : page

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaView
        edges={['top']}
        style={{
          backgroundColor: colors.primary,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
          shadowColor: colors.primaryActive,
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
              accessibilityLabel={tr('Quay lại', 'Back')}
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
                {tr('Luyện viết Writing', 'Writing Practice')}
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '500',
                  color: 'rgba(255, 255, 255, 0.82)',
                }}
              >
                {tr(
                  'Chấm điểm AI chi tiết & lưu bản nháp',
                  'Detailed AI grading & saved drafts',
                )}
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
        <PracticeDailyLimitNotice skill="WRITING" />
          <PracticeGradingJobs skill="WRITING" />
        {queuedNotice ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: 12,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.primary,
              backgroundColor: colors.surface,
            }}
          >
            <Text style={{ flex: 1, fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
              {tr(
                'Bài viết đã được lưu và đang được chấm. Kết quả sẽ xuất hiện trong Lịch sử, bạn không cần nộp lại.',
                'Your writing is saved and being graded. Results will appear in History — no need to resubmit.',
              )}
            </Text>
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={tr('Đóng thông báo', 'Dismiss notice')}
              onPress={() => setQueuedNotice(false)}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary }}>
                {tr('Đóng', 'Dismiss')}
              </Text>
            </AnimatedPressable>
          </View>
        ) : null}
        {contextId ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: 12,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.primary,
              backgroundColor: colors.surface,
            }}
          >
            <Text
              style={{
                flex: 1,
                fontSize: 12,
                fontWeight: '700',
                color: colors.textPrimary,
              }}
            >
              {tr(
                'Đang lọc bài theo chủ đề đã chọn',
                'Filtering tasks by selected topic',
              )}
            </Text>
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={tr('Bỏ lọc chủ đề', 'Clear topic filter')}
              onPress={() => {
                setSelectedContext('')
                setContextDismissed(true)
                setPage(1)
              }}
            >
              <Text
                style={{ fontSize: 12, fontWeight: '800', color: colors.primary }}
              >
                {tr('Bỏ lọc', 'Clear')}
              </Text>
            </AnimatedPressable>
          </View>
        ) : null}
        {tab === 'history' ? (
          <>
            {owner ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                  gap: 6,
                  alignItems: 'center',
                  paddingRight: 8,
                }}
              >
                {(
                  [
                    ['all', tr('Mọi chuẩn', 'All standards')],
                    ['PRACTICAL', tr('Luyện tập', 'Practical')],
                    ['TOEIC', 'TOEIC'],
                  ] as const
                ).map(([key, label]) => (
                  <AnimatedSelectionChip
                    key={`std-${key}`}
                    label={label}
                    selected={historyStandard === key}
                    onPress={() => {
                      setHistoryStandard(key)
                      setPage(1)
                    }}
                  />
                ))}
                <View
                  style={{
                    width: 1,
                    height: 18,
                    backgroundColor: colors.border,
                    marginHorizontal: 2,
                  }}
                />
                {(
                  [
                    ['all', tr('Mọi cấp độ', 'All levels')],
                    ['BASIC', tr('Cơ bản', 'Basic')],
                    ['INTERMEDIATE', tr('Trung cấp', 'Intermediate')],
                    ['ADVANCED', tr('Nâng cao', 'Advanced')],
                  ] as const
                ).map(([key, label]) => (
                  <AnimatedSelectionChip
                    key={`lvl-${key}`}
                    label={label}
                    selected={historyLevel === key}
                    onPress={() => {
                      setHistoryLevel(key)
                      setPage(1)
                    }}
                  />
                ))}
                <View
                  style={{
                    width: 1,
                    height: 18,
                    backgroundColor: colors.border,
                    marginHorizontal: 2,
                  }}
                />
                {(
                  [
                    ['recent', tr('Mới nhất', 'Newest')],
                    ['highest_score', tr('Điểm cao', 'Highest')],
                    ['lowest_score', tr('Điểm thấp', 'Lowest')],
                  ] as const
                ).map(([key, label]) => (
                  <AnimatedSelectionChip
                    key={`sort-${key}`}
                    label={label}
                    selected={historySort === key}
                    onPress={() => {
                      setHistorySort(key)
                      setPage(1)
                    }}
                  />
                ))}
              </ScrollView>
            ) : null}
            {!owner ? (
              <InlineBanner
                message={tr(
                  'Hãy đăng nhập để xem lịch sử bài viết.',
                  'Sign in to view your writing history.',
                )}
              />
            ) : history.isPending ? (
              <WritingListSkeleton />
            ) : history.error ? (
              <InlineBanner
                message={failureText(history.error)}
                retryLabel={tr('Thử lại', 'Retry')}
                onRetry={() => void history.refetch()}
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
                  {tr('Chưa có bài viết đã nộp', 'No submissions yet')}
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    textAlign: 'center',
                    color: colors.textSecondary,
                  }}
                >
                  {tr(
                    'Hoàn thành một bài tập viết để nhận nhận xét AI và lưu lại lịch sử tiến bộ.',
                    'Complete a writing task to receive AI feedback and track your progress.',
                  )}
                </Text>
              </View>
            )}
          </>
        ) : (
          <>
            {drafts.error ? (
              <InlineBanner
                message={tr(
                  'Chưa đọc được bản nháp trên thiết bị.',
                  'Unable to read saved drafts on this device.',
                )}
                retryLabel={tr('Thử lại', 'Retry')}
                onRetry={() => void drafts.refetch()}
              />
            ) : resolvedDrafts.length ? (
              (() => {
                const maxDrafts = hasCourseAccessPrivileges(currentUser) ? 10 : 3
                const visibleDrafts = resolvedDrafts.slice(0, maxDrafts)
                return (
                  <View style={{ gap: 8 }}>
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
                          fontSize: 11,
                          fontWeight: '700',
                          color: colors.textSecondary,
                        }}
                      >
                        {isVi
                          ? `Bản nháp trên thiết bị (${visibleDrafts.length}/${maxDrafts})`
                          : `Saved drafts (${visibleDrafts.length}/${maxDrafts})`}
                      </Text>
                      {resolvedDrafts.length > maxDrafts ? (
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '700',
                            color: colors.warning,
                          }}
                        >
                          {isVi
                            ? `Đạt giới hạn ${maxDrafts} bản nháp`
                            : `Limit of ${maxDrafts} drafts reached`}
                        </Text>
                      ) : null}
                    </View>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 10, paddingRight: 6 }}
                    >
                      {visibleDrafts.map((row) => {
                        const words = row.draft.content
                          .trim()
                          .split(/\s+/)
                          .filter(Boolean).length
                        const draftTitle = isVi
                          ? row.exercise.title_vi || row.exercise.title
                          : row.exercise.title || row.exercise.title_vi || ''
                        const scopeLabel =
                          row.scope === 'practice'
                            ? undefined
                            : row.scope === 'review'
                              ? tr('Ôn tập', 'Review')
                              : tr('Viết lại', 'Rewrite')
                        return (
                          <WritingDraftCard
                            key={row.key}
                            compactHorizontal
                            title={draftTitle}
                            wordCount={words}
                            updatedAt={row.draft.updated_at}
                            cefrLevel={row.exercise.cefr_level}
                            scopeLabel={scopeLabel}
                            onDelete={() => {
                              showConfirm({
                                title: tr('Xóa bản nháp?', 'Delete draft?'),
                                message: isVi
                                  ? `Bạn có chắc muốn xóa bản nháp "${draftTitle}"? Nội dung chưa nộp sẽ bị mất vĩnh viễn.`
                                  : `Are you sure you want to delete the draft "${draftTitle}"? Unsubmitted content will be permanently lost.`,
                                confirmText: tr('Xóa bản nháp', 'Delete draft'),
                                cancelText: tr('Hủy', 'Cancel'),
                                variant: 'destructive',
                                onConfirm: async () => {
                                  await AsyncStorage.removeItem(row.key)
                                  await drafts.refetch()
                                },
                              })
                            }}
                            onResume={() => {
                              const isParentObjectId =
                                row.scope !== 'practice' &&
                                /^[a-f\d]{24}$/i.test(row.scope)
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
                                parent: isParentObjectId ? row.scope : undefined,
                                initialContent:
                                  row.scope !== 'practice' && !isParentObjectId
                                    ? row.draft.content
                                    : undefined,
                              })
                            }}
                          />
                        )
                      })}
                    </ScrollView>
                  </View>
                )
              })()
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
                    accessibilityLabel={tr('Tìm kiếm bài viết', 'Search writing tasks')}
                    value={search}
                    onChangeText={(value) => {
                      setSearch(value)
                      setPage(1)
                    }}
                    placeholder={tr(
                      'Tìm bài viết theo chủ đề…',
                      'Search writing topics…',
                    )}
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
                      accessibilityLabel={tr(
                        'Xóa từ khóa tìm kiếm',
                        'Clear search query',
                      )}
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
                  accessibilityLabel={tr('Mở bộ lọc', 'Toggle filters')}
                  onPress={() => setFiltersOpen((prev) => !prev)}
                  style={{
                    minHeight: 46,
                    paddingHorizontal: 13,
                    borderRadius: 16,
                    backgroundColor: filterButtonActive
                      ? isDark
                        ? 'rgba(99, 102, 241, 0.22)'
                        : '#EEF2FF'
                      : colors.surface,
                    borderWidth: 1,
                    borderColor: filterButtonActive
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
                      filterButtonActive
                        ? colors.primary
                        : colors.textSecondary
                    }
                  />
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '700',
                      color: filterButtonActive
                        ? colors.primary
                        : colors.textPrimary,
                    }}
                  >
                    {tr('Bộ lọc', 'Filters')}
                  </Text>
                  {drawerFilterCount > 0 ? (
                    <View
                      style={{
                        minWidth: 18,
                        height: 18,
                        paddingHorizontal: 5,
                        borderRadius: 9,
                        backgroundColor: colors.primary,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 10.5,
                          fontWeight: '800',
                          color: '#FFFFFF',
                        }}
                      >
                        {drawerFilterCount}
                      </Text>
                    </View>
                  ) : null}
                  <Animated.View style={chevronStyle}>
                    <ChevronDown
                      size={15}
                      color={
                        filterButtonActive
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
                    gap: 12,
                  }}
                >
                  <ContextFilter
                    domain="WRITING"
                    value={contextId}
                    onChange={(val) => {
                      setSelectedContext(val)
                      setContextDismissed(!val)
                      setPage(1)
                    }}
                  />
                  <GrammarFilter
                    value={grammarId}
                    onChange={(val) => {
                      setSelectedGrammar(val)
                      setGrammarDismissed(!val)
                      setPage(1)
                    }}
                  />
                  <View style={{ gap: 8 }}>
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
                        {tr('Lọc theo độ khó', 'Difficulty')}
                      </Text>
                      {activeFilterCount > 0 ? (
                        <AnimatedPressable
                          accessibilityRole="button"
                          accessibilityLabel={tr('Đặt lại bộ lọc', 'Reset filters')}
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
                            {tr('Đặt lại', 'Reset')}
                          </Text>
                        </AnimatedPressable>
                      ) : null}
                    </View>

                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      <AnimatedSelectionChip
                        label={`${tr('Tất cả', 'All')} (${matchingByCefr.length})`}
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

                  <View style={{ gap: 8 }}>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: colors.textSecondary,
                      }}
                    >
                      {tr('Lọc theo trình độ CEFR', 'CEFR level')}
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      <AnimatedSelectionChip
                        label={`${tr('Tất cả', 'All')} (${matchingByDifficulty.length})`}
                        selected={cefr === 'all'}
                        onPress={() => {
                          setCefr('all')
                          setPage(1)
                        }}
                      />
                      {CEFR_LEVELS.map((lvl) => (
                        <AnimatedSelectionChip
                          key={lvl}
                          label={`${lvl} (${cefrCounts[lvl] || 0})`}
                          selected={cefr === lvl}
                          onPress={() => {
                            setCefr(lvl)
                            setPage(1)
                          }}
                        />
                      ))}
                    </View>
                  </View>
                </View>
              </AnimatedCollapsible>
            </View>

            {types.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingRight: 8 }}
              >
                {types.map((key) => {
                  const meta = getWritingFormatMeta(key, isVi)
                  const Icon = meta.icon
                  const isActive = activeType === key
                  const count = typeCounts[key] || 0
                  const pillLabel = typeToeicPart[key]
                    ? `Part ${typeToeicPart[key]} · ${meta.shortLabel} (${count})`
                    : `${meta.shortLabel} (${count})`
                  const activeBg = meta.accent

                  return (
                    <AnimatedPressable
                      key={key}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: isActive }}
                      accessibilityLabel={pillLabel}
                      onPress={() => {
                        setType(key)
                        setPage(1)
                      }}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 999,
                        backgroundColor: isActive ? activeBg : colors.surface,
                        borderWidth: 1,
                        borderColor: isActive ? activeBg : colors.border,
                      }}
                    >
                      <Icon
                        size={13}
                        color={isActive ? '#FFFFFF' : meta.accent}
                      />
                      <Text
                        numberOfLines={1}
                        style={{
                          fontSize: 12.5,
                          fontWeight: '700',
                          color: isActive ? '#FFFFFF' : colors.textPrimary,
                        }}
                      >
                        {pillLabel}
                      </Text>
                    </AnimatedPressable>
                  )
                })}
              </ScrollView>
            ) : null}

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
                  : `${rows.length} tasks · Showing ${rows.length ? (current - 1) * 9 + 1 : 0}–${Math.min(current * 9, rows.length)}`}
              </Text>
              {activeFilterCount > 0 ? (
                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={tr('Xóa bộ lọc', 'Clear filters')}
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
                    {tr('Đặt lại', 'Reset')}
                  </Text>
                </AnimatedPressable>
              ) : null}
            </View>

            {exercises.isPending ? (
              <WritingListSkeleton />
            ) : exercises.error ? (
              <InlineBanner
                message={failureText(exercises.error)}
                retryLabel={tr('Thử lại', 'Retry')}
                onRetry={() => void exercises.refetch()}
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
                  {tr('Không tìm thấy bài viết phù hợp', 'No matching tasks found')}
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    textAlign: 'center',
                    color: colors.textSecondary,
                  }}
                >
                  {tr(
                    'Hãy thử đổi từ khóa tìm kiếm, dạng bài hoặc mức độ khó khác.',
                    'Try changing your search keyword, format, or difficulty level.',
                  )}
                </Text>
                {activeFilterCount > 0 ? (
                  <AnimatedPressable
                    accessibilityRole="button"
                    accessibilityLabel={tr('Đặt lại bộ lọc', 'Reset filters')}
                    onPress={handleResetFilters}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 9,
                      borderRadius: 12,
                      backgroundColor: colors.primary,
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>
                      {tr('Đặt lại bộ lọc', 'Reset filters')}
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
              accessibilityLabel={tr('Trang trước', 'Previous page')}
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
                {tr('Trang', 'Page')} {currentPage} / {totalPages}
              </Text>
            </View>

            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={tr('Trang tiếp', 'Next page')}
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
        onNextExercise={(() => {
          if (!result) return undefined
          const pool = rows.length ? rows : exercises.data || []
          const idx = pool.findIndex((row) => row.id === result.exercise_id)
          const next = idx >= 0 && idx + 1 < pool.length ? pool[idx + 1] : null
          if (!next) return undefined
          return () => {
            setResult(null)
            setWorkspace({
              exercise: next,
              seconds: writingTimeOptions(
                next.exercise_type,
                next.estimated_minutes,
              ).normal,
            })
          }
        })()}
        onTryAgain={() => {
          const exercise =
            result?.exercise ||
            exercises.data?.find((row) => row.id === result?.exercise_id)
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
        onReviewMistakes={() => {
          setResult(null)
          router.push({
            pathname: '/practice/mistakes',
            params: { section: 'WRITING' },
          })
        }}
      />
    </View>
  )
}
