// Màn hình Luyện đọc Reading (Part 6, Part 7, Real-World Task & Info Matching) với lưới định dạng Bento và bộ lọc thu gọn
import { useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native'
import { useTranslation } from 'react-i18next'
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
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  History,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useTheme } from '@/contexts/theme.context'
import { readingPracticeService as service } from '@/features/practice/services/reading.practice.service'
import type {
  ReadingAttemptResult,
  ReadingAttemptResultEnhanced,
  ReadingPassage,
  ReadingType,
  TimerPresetMode,
} from '@/features/practice/types/reading.practice'
import {
  Action,
  Loading,
  Notice,
  Panel,
  PracticeScreen,
  failureText,
} from '@/features/practice/components/practice.ui'
import {
  PRACTICE_DIFFICULTIES,
  practiceDifficultyLabel,
  type PracticeDifficulty,
} from '@/features/practice/lib/practice.difficulty'
import { ContextFilter } from '@/features/practice/components/context.filter'
import {
  READING_FORMATS,
  ReadingHistoryCard,
  ReadingListSkeleton,
  ReadingPassageCard,
  ReadingPendingCard,
  getReadingFormatMeta,
} from '@/features/practice/components/reading.passage.card'
import { ReadingWorkspace } from '@/features/practice/components/reading.workspace'
import { ReadingResultModal } from '@/features/practice/components/reading.result.modal'
import { ReadingTimeModeModal } from '@/features/practice/components/reading.time.mode.modal'
import { AnimatedSegmentedControl } from '@/components/ui/motion/animated.segmented.control'
import { AnimatedSelectionChip } from '@/components/ui/motion/animated.selection.chip'
import { AnimatedCollapsible } from '@/components/ui/motion/animated.collapsible'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import {
  MOTION_SPRING,
  useMotionReduced,
} from '@/components/ui/motion/motion.tokens'

const TAB_OPTIONS = [
  { value: 'list', label: 'Danh sách bài đọc', icon: BookOpen },
  { value: 'history', label: 'Lịch sử làm bài', icon: History },
] as const

type ReadingHistoryRow = ReadingAttemptResult & { passage_title?: string }

function InlineBanner({
  message,
  onRetry,
}: {
  message: string
  onRetry?: () => void
}) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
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
          accessibilityLabel={isVi ? 'Thử lại' : 'Retry'}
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
            {isVi ? 'Thử lại' : 'Retry'}
          </Text>
        </AnimatedPressable>
      ) : null}
    </View>
  )
}

export default function ReadingPracticeScreen() {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors, isDark } = useTheme()
  const reducedMotion = useMotionReduced()
  const owner = useAuthStore((s) => s.user?.user_id)
  const client = useQueryClient()
  const params = useLocalSearchParams<{
    session?: string
    attempt?: string
    context_id?: string
    exercise_type?: string
  }>()

  const paramContextId = typeof params.context_id === 'string' ? params.context_id : ''
  const resolveInitialReadingType = (): ReadingType => {
    const raw = String(params.exercise_type || '').trim().toUpperCase().replace(/[\s-]+/g, '_')
    if (
      raw === 'PART_6' ||
      raw === 'PART_7' ||
      raw === 'INFO_MATCHING' ||
      raw === 'REAL_WORLD_TASK'
    ) {
      return raw
    }
    if (raw === 'PARAGRAPH_MATCHING') {
      return 'INFO_MATCHING'
    }
    return 'PART_7'
  }

  const [tab, setTab] = useState<'list' | 'history'>('list')
  const [kind, setKind] = useState<ReadingType>(resolveInitialReadingType)
  const [page, setPage] = useState(1)
  const [selectedContext, setSelectedContext] = useState<string | null>(null)
  const [difficulty, setDifficulty] = useState<PracticeDifficulty | 'all'>('all')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [pending, setPending] = useState<ReadingPassage | null>(null)
  const [result, setResult] = useState<ReadingAttemptResultEnhanced | null>(null)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  const context = selectedContext ?? paramContextId
  const activeFilterCount = (context ? 1 : 0) + (difficulty !== 'all' ? 1 : 0)
  const activeFormat = getReadingFormatMeta(kind)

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
    queryKey: ['reading-catalog', kind, page, context, difficulty],
    enabled: !params.session && !params.attempt && tab === 'list',
    queryFn: () =>
      service.getPassages({
        reading_type: kind,
        page,
        limit: 9,
        context_id: context || undefined,
        ...(difficulty === 'all' ? {} : { difficulty_level: difficulty }),
      }),
  })

  const active = useQuery({
    queryKey: ['reading-active', owner],
    enabled: !!owner && !params.session && tab === 'list',
    queryFn: () => service.activeSessions(),
  })

  const history = useQuery({
    queryKey: ['reading-history', owner, page],
    enabled: !!owner && tab === 'history' && !params.attempt,
    queryFn: () => service.getAttemptHistory(undefined, { page, limit: 20 }),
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
    void client.invalidateQueries({ queryKey: ['reading-active'] })
    void client.invalidateQueries({ queryKey: ['practice'] })
  }

  const handlePullRefresh = async () => {
    setRefreshing(true)
    try {
      if (tab === 'list') {
        await Promise.all([catalog.refetch(), owner ? active.refetch() : Promise.resolve()])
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

  async function start(mode: TimerPresetMode) {
    if (!pending || startLock.current) return
    startLock.current = true
    setStarting(true)
    setError('')
    const key = pending._id + ':' + mode
    keys.current[key] ||= randomUUID()
    try {
      const row = await service.startSession({
        passage_id: pending._id,
        session_key: keys.current[key],
        time_mode: mode,
      })
      client.setQueryData(['reading-session', owner, row.session_id], row)
      delete keys.current[key]
      setPending(null)
      router.setParams({ session: row.session_id })
    } catch (e) {
      setError(failureText(e))
      setPending(null)
    } finally {
      startLock.current = false
      setStarting(false)
    }
  }

  if (params.session) {
    if (session.isPending) return <Loading />
    if (session.error || !session.data) {
      return (
        <PracticeScreen title={isVi ? 'Phiên Reading' : 'Reading Session'}>
          <Notice
            error={failureText(session.error)}
            onRetry={() => void session.refetch()}
          />
          <Action label={isVi ? 'Về danh sách' : 'Back to list'} onPress={back} />
        </PracticeScreen>
      )
    }
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <ReadingWorkspace
          key={session.data.session_id}
          passage={session.data.passage}
          session={session.data}
          timeLimitSeconds={session.data.time_limit_seconds}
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
          onRetry={back}
        />
      </SafeAreaView>
    )
  }

  if (params.attempt) {
    return (
      <PracticeScreen title={isVi ? 'Kết quả Reading' : 'Reading Result'}>
        {attempt.isPending ? (
          <Loading />
        ) : attempt.error ? (
          <Notice
            error={failureText(attempt.error)}
            onRetry={() => void attempt.refetch()}
          />
        ) : attempt.data ? (
          <>
            <Panel>
              <Text className="font-bold text-textPrimary">
                {isVi
                  ? attempt.data.passage.title_vi || attempt.data.passage.title
                  : attempt.data.passage.title || attempt.data.passage.title_vi}
              </Text>
              <Text className="text-textSecondary">
                {attempt.data.passage.content}
              </Text>
            </Panel>
            <ReadingResultModal
              visible
              result={attempt.data.result}
              passage={attempt.data.passage}
              onClose={back}
              onRetry={back}
            />
          </>
        ) : null}
        <Action label={isVi ? 'Về lịch sử' : 'Back to history'} onPress={back} />
      </PracticeScreen>
    )
  }

  const totalPassages = catalog.data?.pagination.total ?? 0
  const totalPages =
    tab === 'list'
      ? catalog.data?.pagination.total_pages ?? 1
      : page + ((history.data?.length || 0) === 20 ? 1 : 0)

  const handleResetFilters = () => {
    setSelectedContext('')
    setDifficulty('all')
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
              accessibilityLabel={isVi ? 'Quay lại' : 'Back'}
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
                {isVi ? 'Luyện đọc Reading' : 'Reading Practice'}
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '500',
                  color: 'rgba(255, 255, 255, 0.82)',
                }}
              >
                {isVi
                  ? '4 định dạng TOEIC & tình huống thực tế'
                  : '4 TOEIC & real-world formats'}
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
                  ? isVi
                    ? `${totalPassages} bài`
                    : `${totalPassages} items`
                  : isVi
                    ? `${history.data?.length ?? 0} lượt`
                    : `${history.data?.length ?? 0} attempts`}
              </Text>
            </View>
          </View>

          <AnimatedSegmentedControl
            options={TAB_OPTIONS.map((opt) => ({
              ...opt,
              label:
                opt.value === 'list'
                  ? isVi
                    ? 'Danh sách bài đọc'
                    : 'Passages'
                  : isVi
                    ? 'Lịch sử làm bài'
                    : 'History',
            }))}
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
        {error ? <InlineBanner message={error} /> : null}

        {tab === 'history' ? (
          <>
            {!owner ? (
              <InlineBanner
                message={
                  isVi
                    ? 'Hãy đăng nhập để xem lịch sử làm bài đọc.'
                    : 'Sign in to view your reading history.'
                }
              />
            ) : history.isPending ? (
              <ReadingListSkeleton />
            ) : history.error ? (
              <InlineBanner
                message={failureText(history.error)}
                onRetry={() => void history.refetch()}
              />
            ) : history.data?.length ? (
              <View style={{ gap: 10 }}>
                {(history.data as ReadingHistoryRow[]).map((row) => (
                  <ReadingHistoryCard
                    key={row._id}
                    row={row}
                    onOpen={() => router.setParams({ attempt: row._id })}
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
                  {isVi ? 'Chưa có lịch sử làm bài' : 'No history yet'}
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    textAlign: 'center',
                    color: colors.textSecondary,
                  }}
                >
                  {isVi
                    ? 'Hoàn thành một bài luyện đọc để xem điểm số và phân tích kỹ năng tại đây.'
                    : 'Complete a reading passage to see your score and skill breakdown here.'}
                </Text>
              </View>
            )}
          </>
        ) : (
          <>
            {active.error ? (
              <InlineBanner
                message={
                  isVi
                    ? 'Chưa tải được phiên đang làm.'
                    : 'Could not load in-progress sessions.'
                }
                onRetry={() => void active.refetch()}
              />
            ) : active.data?.length ? (
              <View style={{ gap: 8 }}>
                {active.data.map((row) => (
                  <ReadingPendingCard
                    key={row.session_id}
                    title={row.passage_title}
                    readingType={row.reading_type}
                    onResume={() => router.setParams({ session: row.session_id })}
                  />
                ))}
              </View>
            ) : null}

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
                    fontSize: 12,
                    fontWeight: '800',
                    letterSpacing: 0.5,
                    color: colors.textSecondary,
                  }}
                >
                  {isVi ? 'CHỌN ĐỊNH DẠNG BÀI ĐỌC' : 'CHOOSE READING FORMAT'}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: activeFormat.accent,
                  }}
                >
                  {activeFormat.label}
                </Text>
              </View>

              <View style={{ gap: 10 }}>
                {[0, 2].map((rowStart) => (
                  <View
                    key={rowStart}
                    style={{ flexDirection: 'row', gap: 10 }}
                  >
                    {READING_FORMATS.slice(rowStart, rowStart + 2).map((item) => {
                      const isActive = kind === item.key
                      const FormatIcon = item.icon
                      return (
                        <AnimatedPressable
                          key={item.key}
                          accessibilityRole="tab"
                          accessibilityState={{ selected: isActive }}
                          accessibilityLabel={item.label}
                          onPress={() => {
                            if (kind !== item.key) {
                              setKind(item.key)
                              setPage(1)
                            }
                          }}
                          style={{
                            flex: 1,
                            padding: 13,
                            borderRadius: 18,
                            backgroundColor: isActive
                              ? isDark
                                ? item.softDark
                                : item.softLight
                              : colors.surface,
                            borderWidth: 1.5,
                            borderColor: isActive ? item.accent : colors.border,
                            gap: 8,
                            shadowColor: isActive ? item.accent : '#0F172A',
                            shadowOffset: { width: 0, height: 3 },
                            shadowOpacity: isActive ? 0.16 : isDark ? 0.18 : 0.04,
                            shadowRadius: 8,
                            elevation: isActive ? 3 : 1,
                          }}
                        >
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                            }}
                          >
                            <View
                              style={{
                                width: 34,
                                height: 34,
                                borderRadius: 11,
                                backgroundColor: isActive
                                  ? item.accent
                                  : isDark
                                    ? item.softDark
                                    : item.softLight,
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <FormatIcon
                                size={17}
                                color={isActive ? '#FFFFFF' : item.accent}
                              />
                            </View>

                            {isActive ? (
                              <View
                                style={{
                                  width: 20,
                                  height: 20,
                                  borderRadius: 10,
                                  backgroundColor: item.accent,
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <Check size={12} color="#FFFFFF" strokeWidth={3} />
                              </View>
                            ) : null}
                          </View>

                          <View style={{ gap: 2 }}>
                            <Text
                              numberOfLines={1}
                              style={{
                                fontSize: 13,
                                fontWeight: '800',
                                color: isActive ? item.accent : colors.textPrimary,
                              }}
                            >
                              {item.label}
                            </Text>
                            <Text
                              numberOfLines={1}
                              style={{
                                fontSize: 11,
                                fontWeight: '500',
                                color: colors.textSecondary,
                              }}
                            >
                              {isVi ? item.subtitle : item.subtitleEn}
                            </Text>
                          </View>
                        </AnimatedPressable>
                      )
                    })}
                  </View>
                ))}
              </View>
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
                accessibilityLabel={
                  isVi
                    ? 'Mở bộ lọc chủ đề và độ khó'
                    : 'Toggle topic and difficulty filters'
                }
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
                      {isVi ? 'Bộ lọc chủ đề & độ khó' : 'Topic & difficulty filters'}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 11,
                        color: colors.textSecondary,
                      }}
                    >
                      {activeFilterCount > 0
                        ? isVi
                          ? `Đang áp dụng ${activeFilterCount} bộ lọc`
                          : `${activeFilterCount} filters active`
                        : isVi
                          ? 'Tất cả chủ đề · Mọi độ khó'
                          : 'All topics · All levels'}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  {activeFilterCount > 0 ? (
                    <AnimatedPressable
                      accessibilityRole="button"
                      accessibilityLabel={isVi ? 'Đặt lại bộ lọc' : 'Reset filters'}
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
                        {isVi ? 'Đặt lại' : 'Reset'}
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
                    value={context}
                    onChange={(value) => {
                      setSelectedContext(value)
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
                      {isVi ? 'Độ khó bài đọc' : 'Passage difficulty'}
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      <AnimatedSelectionChip
                        label={isVi ? 'Tất cả' : 'All'}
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
                </View>
              </AnimatedCollapsible>
            </View>

            {catalog.isPending ? (
              <ReadingListSkeleton />
            ) : catalog.error ? (
              <InlineBanner
                message={failureText(catalog.error)}
                onRetry={() => void catalog.refetch()}
              />
            ) : catalog.data?.passages.length ? (
              <View style={{ gap: 12 }}>
                {catalog.data.passages.map((row) => (
                  <ReadingPassageCard
                    key={row._id}
                    passage={row}
                    onStartPractice={() => setPending(row)}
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
                  {isVi ? 'Không có bài đọc phù hợp' : 'No matching passages'}
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    textAlign: 'center',
                    color: colors.textSecondary,
                  }}
                >
                  {isVi
                    ? 'Hãy thử đổi định dạng bài đọc hoặc bỏ bớt bộ lọc chủ đề, độ khó.'
                    : 'Try switching formats or clearing topic/difficulty filters.'}
                </Text>
                {activeFilterCount > 0 ? (
                  <AnimatedPressable
                    accessibilityRole="button"
                    accessibilityLabel={isVi ? 'Xóa bộ lọc' : 'Clear filters'}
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
              disabled={page <= 1}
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
                opacity: page <= 1 ? 0.4 : 1,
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
                {isVi ? 'Trang' : 'Page'} {page} / {totalPages}
              </Text>
            </View>

            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={isVi ? 'Trang tiếp' : 'Next page'}
              disabled={page >= totalPages}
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
                opacity: page >= totalPages ? 0.4 : 1,
              }}
            >
              <ChevronRight size={18} color={colors.textPrimary} />
            </AnimatedPressable>
          </View>
        ) : null}
      </ScrollView>

      <ReadingTimeModeModal
        visible={!!pending && !starting}
        questionCount={
          pending?.question_count || pending?.questions?.length || 0
        }
        onSelect={(mode) => void start(mode)}
        onCancel={() => setPending(null)}
      />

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
              {isVi ? 'Đang mở phiên luyện đọc…' : 'Opening reading session…'}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  )
}
