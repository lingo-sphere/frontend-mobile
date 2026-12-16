import { PracticeDailyLimitNotice } from '@/features/practice/components/practice.daily.limit.notice'
import { readingText as rt } from '@/features/practice/lib/reading.text'
import { useTranslation } from 'react-i18next'
// Màn hình Luyện đọc Reading (Part 6, Part 7, Real-World Task & Info Matching) với bộ chọn định dạng ngang gọn nhẹ và bộ lọc thu gọn
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated'
import { router, useLocalSearchParams } from 'expo-router'
import { randomUUID } from 'expo-crypto'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  History,
  RefreshCw,
  RotateCcw,
  Search,
  BarChart3,
  SlidersHorizontal,
  X,
} from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useTheme } from '@/contexts/theme.context'
import { formatDimensionLabel } from '@/features/progress/utils/progress.sync.utils'
import { readingPracticeService as service } from '@/features/practice/services/reading.practice.service'
import type {
  ReadingAttemptResult,
  ReadingAttemptResultEnhanced,
  ReadingHistorySort,
  ReadingPassage,
  ReadingType,
} from '@/features/practice/types/reading.practice'
import {
  Action,
  Loading,
  Notice,
  PracticeScreen,
  failureText,
} from '@/features/practice/components/practice.ui'
import {
  PRACTICE_DIFFICULTIES,
  practiceDifficultyLabel,
  type PracticeDifficulty,
} from '@/features/practice/lib/practice.difficulty'
import { ContextFilter } from '@/features/practice/components/context.filter'
import { GrammarFilter } from '@/features/practice/components/grammar.filter'
import {
  READING_FORMATS,
  ReadingHistoryCard,
  ReadingListSkeleton,
  ReadingPassageCard,
} from '@/features/practice/components/reading.passage.card'
import { ReadingWorkspace } from '@/features/practice/components/reading.workspace'
import { ReadingResultModal } from '@/features/practice/components/reading.result.modal'
import { ReadingProgress } from '@/features/practice/components/reading.progress'
import { AnimatedSegmentedControl } from '@/components/ui/motion/animated.segmented.control'
import { AnimatedSelectionChip } from '@/components/ui/motion/animated.selection.chip'
import { AnimatedCollapsible } from '@/components/ui/motion/animated.collapsible'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import {
  MOTION_SPRING,
  useMotionReduced,
} from '@/components/ui/motion/motion.tokens'
import { showToast } from '@/components/ui/feedback/feedback.service'

const tabOptions = () =>
  [
    { value: 'list', label: rt('Danh sách bài đọc'), icon: BookOpen },
    { value: 'history', label: rt('Lịch sử làm bài'), icon: History },
    { value: 'progress', label: rt('Tiến độ'), icon: BarChart3 },
  ] as const

type ReadingHistoryRow = ReadingAttemptResult & { passage_title?: string }

function InlineBanner({
  message,
  onRetry,
}: {
  message: string
  onRetry?: () => void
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
          accessibilityLabel={rt('Thử lại')}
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
            {rt('Thử lại')}
          </Text>
        </AnimatedPressable>
      ) : null}
    </View>
  )
}

export default function ReadingPracticeScreen() {
  const { colors, isDark } = useTheme()
  const { i18n } = useTranslation()
  const isVi = i18n.language.toLowerCase().startsWith('vi')
  const reducedMotion = useMotionReduced()
  const owner = useAuthStore((s) => s.user?.user_id)
  const client = useQueryClient()
  const params = useLocalSearchParams<{
    session?: string
    attempt?: string
    context_id?: string
    tab?: string
    reading_type?: string
    exercise_type?: string
    cefr_level?: string
    grammar_knowledge_id?: string
    difficulty_level?: string
    topic_name?: string
  }>()

  const paramContextId = typeof params.context_id === 'string' ? params.context_id : ''
  const paramGrammarId = typeof params.grammar_knowledge_id === 'string' ? params.grammar_knowledge_id : ''
  const paramCefr = typeof params.cefr_level === 'string' ? params.cefr_level.toUpperCase() : ''
  const paramDifficulty = typeof params.difficulty_level === 'string' ? params.difficulty_level.toUpperCase() : ''
  const paramTopicName = typeof params.topic_name === 'string' ? params.topic_name : ''
  const CEFR_OPTIONS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const

  const [tab, setTab] = useState<'list' | 'history' | 'progress'>('list')
  const resolveKind = () => {
    const raw = String(params.tab || params.reading_type || params.exercise_type || '')
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, '_')
    const stripped = raw.replace(/^(?:TOEIC|READING)_/, '')
    const normalized = stripped === 'PARAGRAPH_MATCHING' ? 'INFO_MATCHING' : stripped
    return (READING_FORMATS.find((format) => format.key === normalized)?.key ?? 'PART_7') as ReadingType
  }
  const [kind, setKind] = useState<ReadingType>(resolveKind)
  const [page, setPage] = useState(1)
  const [historyPage, setHistoryPage] = useState(1)
  const [historyType, setHistoryType] = useState<ReadingType | 'all'>('all')
  const [historySort, setHistorySort] = useState<ReadingHistorySort>('recent')
  const [selectedContext, setSelectedContext] = useState<string | null>(null)
  const [selectedGrammar, setSelectedGrammar] = useState<string | null>(null)
  const readingLinkSource = `${params.tab || ''}|${params.reading_type || ''}|${params.exercise_type || ''}|${params.context_id || ''}|${params.grammar_knowledge_id || ''}`
  const [previousReadingLink, setPreviousReadingLink] = useState(readingLinkSource)
  if (readingLinkSource !== previousReadingLink) {
    setPreviousReadingLink(readingLinkSource)
    setKind(resolveKind())
    setSelectedContext(null)
    setSelectedGrammar(null)
    setPage(1)
  }
  const [difficulty, setDifficulty] = useState<PracticeDifficulty | 'all'>(() =>
    PRACTICE_DIFFICULTIES.includes(paramDifficulty as PracticeDifficulty)
      ? (paramDifficulty as PracticeDifficulty)
      : 'all',
  )
  const [cefr, setCefr] = useState<string>(() =>
    CEFR_OPTIONS.includes(paramCefr as (typeof CEFR_OPTIONS)[number]) ? paramCefr : 'all',
  )
  const [dismissedDeepLink, setDismissedDeepLink] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [result, setResult] = useState<ReadingAttemptResultEnhanced | null>(null)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  const context = selectedContext ?? paramContextId
  const grammarId = selectedGrammar ?? paramGrammarId
  const activeFilterCount =
    (context ? 1 : 0) + (grammarId ? 1 : 0) + (difficulty !== 'all' ? 1 : 0) + (cefr !== 'all' ? 1 : 0)
  const showDeepLinkBanner =
    !dismissedDeepLink && Boolean(paramContextId || paramGrammarId || paramTopicName || paramCefr || paramDifficulty)

  const keys = useRef<Record<string, string>>({})
  const startLock = useRef(false)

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

  const catalog = useQuery({
    queryKey: ['reading-catalog', kind, page, context, grammarId, difficulty, cefr],
    enabled: !params.session && !params.attempt && tab === 'list',
    queryFn: () =>
      service.getPassages({
        reading_type: kind,
        page,
        limit: 9,
        context_id: context || undefined,
        grammar_knowledge_id: grammarId || undefined,
        ...(difficulty === 'all' ? {} : { difficulty_level: difficulty }),
        ...(cefr === 'all' ? {} : { cefr_level: cefr }),
      }),
  })

  const history = useQuery({
    queryKey: ['reading-history', owner, historyType, historySort, historyPage],
    enabled: !!owner && tab === 'history' && !params.attempt,
    queryFn: () =>
      service.getAttemptHistoryPage({
        reading_type: historyType === 'all' ? undefined : historyType,
        sort: historySort,
        page: historyPage,
        limit: 10,
      }),
  })

  const session = useQuery({
    queryKey: ['reading-session', owner, params.session],
    enabled: !!owner && !!params.session,
    queryFn: () => service.getSession(params.session!),
  })

  const attempt = useQuery({
    queryKey: ['reading-attempt', owner, params.attempt],
    enabled: !!owner && !!params.attempt,
    queryFn: () => service.reviewAttempt(params.attempt!),
  })

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['reading-history'] })
    void client.invalidateQueries({ queryKey: ['practice'] })
  }

  const handlePullRefresh = async () => {
    setRefreshing(true)
    try {
      if (tab === 'list') {
        await catalog.refetch()
      } else if (owner) {
        await history.refetch()
      }
    } finally {
      setRefreshing(false)
    }
  }

  const back = () => {
    setResult(null)
    router.setParams({ session: undefined, attempt: undefined })
    refresh()
  }

  async function start(target: ReadingPassage | null) {
    if (!target || !owner || startLock.current) return
    startLock.current = true
    setStarting(true)
    setError('')
    const key = target._id + ':UNTIMED'
    keys.current[key] ||= randomUUID()
    try {
      const row = await service.startSession({
        passage_id: target._id,
        session_key: keys.current[key],
        time_mode: 'UNTIMED',
      })
      client.setQueryData(['reading-session', owner, row.session_id], row)
      delete keys.current[key]
      setResult(null)
      router.setParams({ session: row.session_id, attempt: undefined })
    } catch (e) {
      setError(failureText(e))
    } finally {
      startLock.current = false
      setStarting(false)
    }
  }

  const trimmedSearch = searchQuery.trim().toLowerCase()
  const filteredPassages = useMemo(() => {
    const list = catalog.data?.passages || []
    if (!trimmedSearch) return list
    return list.filter((row) => {
      const haystack = [row.title, row.title_vi, row.content_summary]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(trimmedSearch)
    })
  }, [catalog.data?.passages, trimmedSearch])

  const retryPassage = (passage: ReadingPassage) => {
    void start(passage)
  }

  if (params.session) {
    if (session.isPending) return <Loading />
    if (session.error || !session.data) {
      return (
        <PracticeScreen title={rt('Phiên Reading')}>
          <Notice
            error={failureText(session.error)}
            onRetry={() => void session.refetch()}
          />
          <Action label={rt('Về danh sách')} onPress={back} />
        </PracticeScreen>
      )
    }
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <ReadingWorkspace
          key={session.data.session_id}
          passage={session.data.passage}
          session={session.data}
          onBack={back}
          onFinish={(value) => {
            setResult(value)
            refresh()
          }}
        />
        <ReadingResultModal
          visible={!!result}
          result={result}
          passage={session.data.passage}
          onClose={back}
          onRetry={() => retryPassage(session.data.passage)}
        />
      </SafeAreaView>
    )
  }

  if (params.attempt) {
    if (attempt.isPending) return <Loading />
    if (attempt.error || !attempt.data) {
      return (
        <PracticeScreen title={rt('Kết quả Reading')}>
          <Notice
            error={failureText(attempt.error)}
            onRetry={() => void attempt.refetch()}
          />
          <Action label={rt('Về lịch sử')} onPress={back} />
        </PracticeScreen>
      )
    }
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <ReadingResultModal
          visible
          result={attempt.data.result}
          passage={attempt.data.passage}
          onClose={back}
          onRetry={() => retryPassage(attempt.data.passage)}
        />
      </SafeAreaView>
    )
  }

  const totalPassages = catalog.data?.pagination.total ?? 0
  const totalPages =
    tab === 'list'
      ? catalog.data?.pagination.total_pages ?? 1
      : history.data?.total_pages ?? 1
  const currentPage = tab === 'list' ? page : historyPage
  const setCurrentPage = (updater: (prev: number) => number) =>
    tab === 'list' ? setPage(updater) : setHistoryPage(updater)

  const handleResetFilters = () => {
    setSelectedContext('')
    setSelectedGrammar('')
    setDifficulty('all')
    setCefr('all')
    setSearchQuery('')
    setPage(1)
  }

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
              accessibilityLabel={rt('Quay lại')}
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
                {rt('Luyện đọc Reading')}
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '500',
                  color: 'rgba(255, 255, 255, 0.82)',
                }}
              >
                {rt('4 định dạng TOEIC & tình huống thực tế')}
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
                minWidth: 44,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFFFFF' }}>
                {tab === 'list'
                  ? rt('{{count}} bài', { count: totalPassages })
                  : tab === 'history'
                    ? rt('{{count}} lượt', { count: history.data?.total ?? 0 })
                    : rt('Tiến độ')}
              </Text>
            </View>
          </View>

          <AnimatedSegmentedControl
            options={tabOptions()}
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
        <PracticeDailyLimitNotice skill="READING" />
          {error ? <InlineBanner message={error} /> : null}

        {tab === 'progress' ? (
          <ReadingProgress owner={owner} onPractice={() => setTab('list')} />
        ) : tab === 'history' ? (
          <>
            {owner ? (
              <View style={{ gap: 8 }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  <AnimatedSelectionChip
                    label={rt('Tất cả dạng')}
                    selected={historyType === 'all'}
                    onPress={() => {
                      setHistoryType('all')
                      setHistoryPage(1)
                    }}
                  />
                  {READING_FORMATS.map((format) => (
                    <AnimatedSelectionChip
                      key={format.key}
                      label={format.label}
                      selected={historyType === format.key}
                      onPress={() => {
                        setHistoryType(format.key)
                        setHistoryPage(1)
                      }}
                    />
                  ))}
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {(
                    [
                      ['recent', rt('Mới nhất')],
                      ['highest', rt('Điểm cao nhất')],
                      ['lowest', rt('Điểm thấp nhất')],
                    ] as const
                  ).map(([value, label]) => (
                    <AnimatedSelectionChip
                      key={value}
                      label={label}
                      selected={historySort === value}
                      onPress={() => {
                        setHistorySort(value)
                        setHistoryPage(1)
                      }}
                    />
                  ))}
                </View>
              </View>
            ) : null}
            {!owner ? (
              <InlineBanner message={rt('Hãy đăng nhập để xem lịch sử làm bài đọc.')} />
            ) : history.isPending ? (
              <ReadingListSkeleton />
            ) : history.error ? (
              <InlineBanner
                message={failureText(history.error)}
                onRetry={() => void history.refetch()}
              />
            ) : history.data?.items.length ? (
              <View style={{ gap: 10 }}>
                {(history.data.items as ReadingHistoryRow[]).map((row) => (
                  <ReadingHistoryCard
                    key={row._id}
                    row={row}
                    onOpen={() => router.setParams({ attempt: row.attempt_id || row._id })}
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
                  {rt('Chưa có lịch sử làm bài')}
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    textAlign: 'center',
                    color: colors.textSecondary,
                  }}
                >
                  {rt('Hoàn thành một bài luyện đọc để xem điểm số và phân tích kỹ năng tại đây.')}
                </Text>
              </View>
            )}
          </>
        ) : (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
            >
              {READING_FORMATS.map((item) => (
                <AnimatedSelectionChip
                  key={item.key}
                  label={item.label}
                  icon={item.icon}
                  selected={kind === item.key}
                  activeColor={colors.primary}
                  onPress={() => {
                    if (kind !== item.key) {
                      setKind(item.key)
                      setPage(1)
                    }
                  }}
                />
              ))}
            </ScrollView>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                backgroundColor: colors.surface,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: colors.border,
                paddingHorizontal: 12,
                minHeight: 42,
              }}
            >
              <Search size={15} color={colors.textTertiary} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={
                  isVi
                    ? 'Tìm bài đọc theo tiêu đề…'
                    : 'Search passages by title…'
                }
                placeholderTextColor={colors.textTertiary}
                returnKeyType="search"
                autoCorrect={false}
                style={{
                  flex: 1,
                  fontSize: 13,
                  fontWeight: '500',
                  color: colors.textPrimary,
                  paddingVertical: 8,
                }}
              />
              {searchQuery.length > 0 ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isVi ? 'Xóa tìm kiếm' : 'Clear search'}
                  onPress={() => setSearchQuery('')}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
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
                </TouchableOpacity>
              ) : null}
            </View>

            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 18,
                borderWidth: 1,
                borderColor: colors.border,
                overflow: 'hidden',
              }}
            >
              <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={rt('Mở bộ lọc chủ đề và độ khó')}
                onPress={() => setFiltersOpen((prev) => !prev)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  gap: 10,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, flex: 1 }}>
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 10,
                      backgroundColor:
                        activeFilterCount > 0
                          ? isDark
                            ? 'rgba(99, 102, 241, 0.22)'
                            : '#EEF2FF'
                          : colors.surfaceSubtle,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <SlidersHorizontal
                      size={15}
                      color={activeFilterCount > 0 ? colors.primary : colors.textSecondary}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '700',
                        color: colors.textPrimary,
                      }}
                    >
                      {rt('Bộ lọc chủ đề & độ khó')}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 11,
                        color: colors.textSecondary,
                      }}
                    >
                      {activeFilterCount > 0
                        ? rt('Đang áp dụng {{count}} bộ lọc', { count: activeFilterCount })
                        : rt('Tất cả chủ đề · Mọi độ khó')}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  {activeFilterCount > 0 ? (
                    <AnimatedPressable
                      accessibilityRole="button"
                      accessibilityLabel={rt('Đặt lại bộ lọc')}
                      onPress={handleResetFilters}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                        paddingHorizontal: 9,
                        paddingVertical: 5,
                        borderRadius: 999,
                        backgroundColor: colors.surfaceSubtle,
                        borderWidth: 1,
                        borderColor: colors.border,
                      }}
                    >
                      <RotateCcw size={11} color={colors.textSecondary} />
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '700',
                          color: colors.textSecondary,
                        }}
                      >
                        {rt('Đặt lại')}
                      </Text>
                    </AnimatedPressable>
                  ) : null}

                  <Animated.View style={chevronStyle}>
                    <ChevronDown size={18} color={colors.textSecondary} />
                  </Animated.View>
                </View>
              </AnimatedPressable>

              <AnimatedCollapsible expanded={filtersOpen}>
                <View
                  style={{
                    paddingHorizontal: 14,
                    paddingBottom: 14,
                    paddingTop: 10,
                    borderTopWidth: 1,
                    borderTopColor: colors.border,
                    gap: 12,
                  }}
                >
                  <ContextFilter
                    domain="READING"
                    readingType={kind}
                    value={context}
                    onChange={(value) => {
                      setSelectedContext(value)
                      setPage(1)
                    }}
                  />

                  <GrammarFilter
                    value={grammarId}
                    onChange={(value) => {
                      setSelectedGrammar(value)
                      setPage(1)
                    }}
                  />

                  <View style={{ gap: 8 }}>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: colors.textSecondary,
                      }}
                    >
                      {rt('Độ khó bài đọc')}
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      <AnimatedSelectionChip
                        label={rt('Tất cả')}
                        selected={difficulty === 'all'}
                        onPress={() => {
                          setDifficulty('all')
                          setPage(1)
                        }}
                      />
                      {PRACTICE_DIFFICULTIES.map((level) => (
                        <AnimatedSelectionChip
                          key={level}
                          label={practiceDifficultyLabel(level, isVi)}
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
                      {isVi ? 'Trình độ CEFR' : 'CEFR Level'}
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      <AnimatedSelectionChip
                        label={rt('Tất cả')}
                        selected={cefr === 'all'}
                        onPress={() => {
                          setCefr('all')
                          setPage(1)
                        }}
                      />
                      {CEFR_OPTIONS.map((lvl) => (
                        <AnimatedSelectionChip
                          key={lvl}
                          label={lvl}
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

            {showDeepLinkBanner ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderRadius: 14,
                  backgroundColor: colors.primarySoft,
                  borderWidth: 1,
                  borderColor: colors.primary + '33',
                }}
              >
                <Text style={{ flex: 1, fontSize: 12, fontWeight: '700', color: colors.primary }}>
                  {(() => {
                    const formattedTopic = paramTopicName
                      ? formatDimensionLabel(paramTopicName, isVi) || paramTopicName
                      : ''
                    const parts = [
                      formattedTopic,
                      cefr !== 'all' ? `CEFR ${cefr}` : '',
                      difficulty !== 'all' ? difficulty : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')
                    return isVi
                      ? `Đang lọc theo gợi ý: ${parts || 'Ngữ cảnh bài học'}`
                      : `Filtered by suggestion: ${parts || 'Lesson context'}`
                  })()}
                </Text>
                <AnimatedPressable
                  onPress={() => {
                    setDismissedDeepLink(true)
                    setSelectedContext('')
                    setDifficulty('all')
                    setCefr('all')
                    setPage(1)
                  }}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 999,
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '800', color: colors.textPrimary }}>
                    {isVi ? 'Bỏ lọc' : 'Clear'}
                  </Text>
                </AnimatedPressable>
              </View>
            ) : null}

            {catalog.isPending ? (
              <ReadingListSkeleton />
            ) : catalog.error ? (
              <InlineBanner
                message={failureText(catalog.error)}
                onRetry={() => void catalog.refetch()}
              />
            ) : filteredPassages.length ? (
              <View style={{ gap: 12 }}>
                {filteredPassages.map((row) => (
                  <ReadingPassageCard
                    key={row._id}
                    passage={row}
                    onStartPractice={() => {
                      if (!owner) {
                        showToast({
                          type: 'info',
                          message: isVi
                            ? 'Vui lòng đăng nhập để bắt đầu luyện đọc.'
                            : 'Please sign in to start reading practice.',
                        })
                        router.push('/(auth)/login')
                        return
                      }
                      void start(row)
                    }}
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
                  <BookOpen size={24} color={colors.textTertiary} />
                </View>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: '700',
                    color: colors.textPrimary,
                  }}
                >
                  {trimmedSearch
                    ? isVi
                      ? 'Không tìm thấy bài đọc phù hợp'
                      : 'No matching passages found'
                    : rt('Không có bài đọc phù hợp')}
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    textAlign: 'center',
                    color: colors.textSecondary,
                  }}
                >
                  {trimmedSearch
                    ? isVi
                      ? 'Hãy thử từ khóa khác hoặc xóa từ khóa tìm kiếm.'
                      : 'Try another keyword or clear your search.'
                    : rt('Hãy thử đổi định dạng bài đọc hoặc bỏ bớt bộ lọc chủ đề, độ khó.')}
                </Text>
                {activeFilterCount > 0 || trimmedSearch ? (
                  <AnimatedPressable
                    accessibilityRole="button"
                    accessibilityLabel={rt('Xóa bộ lọc')}
                    onPress={handleResetFilters}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 9,
                      borderRadius: 12,
                      backgroundColor: colors.primary,
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>
                      {trimmedSearch && activeFilterCount === 0
                        ? isVi
                          ? 'Xóa tìm kiếm'
                          : 'Clear search'
                        : rt('Đặt lại bộ lọc')}
                    </Text>
                  </AnimatedPressable>
                ) : null}
              </View>
            )}
          </>
        )}

        {tab !== 'progress' && totalPages > 1 ? (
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
              accessibilityLabel={rt('Trang trước')}
              disabled={currentPage <= 1}
              onPress={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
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
                {isVi ? 'Trang ' : 'Page '}{currentPage} / {totalPages}
              </Text>
            </View>

            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={rt('Trang tiếp')}
              disabled={currentPage >= totalPages}
              onPress={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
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

      {starting ? (
        <View
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.35)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 20,
              paddingHorizontal: 22,
              paddingVertical: 18,
              alignItems: 'center',
              gap: 10,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary }}>
              {rt('Đang mở phiên luyện đọc…')}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  )
}
