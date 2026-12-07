// Màn hình Luyện nghe tiếng Anh (TOEIC Part 1–4 và Nghe chép chính tả) với bộ lọc thu gọn mượt mà và thẻ bài nghe hiện đại trên di động
import { useEffect, useMemo, useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from 'react-native'
import { useTranslation } from 'react-i18next'
import { SafeAreaView } from 'react-native-safe-area-context'
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated'
import { router, useLocalSearchParams } from 'expo-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Headphones,
  History,
  Image as ImageIcon,
  Layers,
  MessageCircleQuestion,
  MessagesSquare,
  Mic,
  PenLine,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useTheme } from '@/contexts/theme.context'
import { listeningPracticeService as catalog } from '@/features/practice/services/listening.practice.service'
import { listeningLifecycleService as service } from '@/features/practice/services/listening.lifecycle.service'
import { LISTENING_SUBTYPES } from '@/features/practice/lib/listening.catalog'
import type { ListeningKind } from '@/features/practice/types/listening.lifecycle'
import type {
  DictationItem,
  ListeningTabType,
  Part1Item,
  Part2Item,
  Part3Item,
  Part4Item,
} from '@/features/practice/types/listening.practice'
import {
  PRACTICE_DIFFICULTIES,
  practiceDifficultyLabel,
  resolvePracticeDifficulty,
  type PracticeDifficulty,
} from '@/features/practice/lib/practice.difficulty'
import { failureText } from '@/features/practice/components/practice.ui'
import { ContextFilter } from '@/features/practice/components/context.filter'
import { ListeningWorkspace } from '@/features/practice/components/listening.workspace'
import {
  ListeningExerciseCard,
  ListeningHistoryCard,
  ListeningListSkeleton,
  ListeningPendingCard,
} from '@/features/practice/components/listening.exercise.card'
import { AnimatedSegmentedControl } from '@/components/ui/motion/animated.segmented.control'
import { AnimatedSelectionChip } from '@/components/ui/motion/animated.selection.chip'
import { AnimatedCollapsible } from '@/components/ui/motion/animated.collapsible'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import {
  MOTION_SCALE,
  MOTION_SPRING,
  useMotionReduced,
} from '@/components/ui/motion/motion.tokens'

type ListeningRow = Part1Item | Part2Item | Part3Item | Part4Item | DictationItem

const KINDS: Array<{
  key: ListeningKind
  label: string
  labelEn: string
  shortLabel: string
  shortLabelEn: string
  accent: string
  icon: typeof Headphones
}> = [
  { key: 'part1', label: 'Part 1: Tranh', labelEn: 'Part 1: Photos', shortLabel: 'Part 1 · Tranh', shortLabelEn: 'Part 1 · Photos', accent: '#2B35CE', icon: ImageIcon },
  { key: 'part2', label: 'Part 2: Hỏi đáp', labelEn: 'Part 2: Q&A', shortLabel: 'Part 2 · Hỏi đáp', shortLabelEn: 'Part 2 · Q&A', accent: '#7C3AED', icon: MessageCircleQuestion },
  { key: 'part3', label: 'Part 3: Hội thoại', labelEn: 'Part 3: Conversations', shortLabel: 'Part 3 · Hội thoại', shortLabelEn: 'Part 3 · Conversations', accent: '#0D9488', icon: MessagesSquare },
  { key: 'part4', label: 'Part 4: Bài nói', labelEn: 'Part 4: Talks', shortLabel: 'Part 4 · Bài nói', shortLabelEn: 'Part 4 · Talks', accent: '#EA580C', icon: Mic },
  { key: 'dictation', label: 'Nghe chép chính tả', labelEn: 'Dictation', shortLabel: 'Chép chính tả', shortLabelEn: 'Dictation', accent: '#059669', icon: PenLine },
]

const CEFR_OPTIONS = ['all', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const

function extractRowMeta(row: ListeningRow, kind: ListeningKind) {
  let imageUrl: string | undefined
  let durationSeconds: number | undefined
  let questionCount: number | undefined
  let subtypeRaw: string | undefined

  if (kind === 'part1') {
    const item = row as Part1Item
    imageUrl = item.image_url
    durationSeconds = item.duration_seconds
    subtypeRaw = item.picture_type
  } else if (kind === 'part2') {
    const item = row as Part2Item
    durationSeconds = item.audio_duration_seconds ?? item.duration_seconds
    subtypeRaw = item.question_type
  } else if (kind === 'part3') {
    const item = row as Part3Item
    durationSeconds = item.duration_seconds
    questionCount = Array.isArray(item.questions) ? item.questions.length : undefined
    subtypeRaw = item.conversation_type
  } else if (kind === 'part4') {
    const item = row as Part4Item
    durationSeconds = item.duration_seconds
    questionCount = Array.isArray(item.questions) ? item.questions.length : undefined
    subtypeRaw = item.talk_type
  } else {
    const item = row as DictationItem
    durationSeconds = item.duration_seconds
  }

  return { imageUrl, durationSeconds, questionCount, subtypeRaw }
}

export default function ListeningPracticeScreen() {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors, isDark } = useTheme()
  const reducedMotion = useMotionReduced()
  const owner = useAuthStore((s) => s.user?.user_id)
  const client = useQueryClient()
  const params = useLocalSearchParams<{
    session?: string
    kind?: string
    exercise?: string
    setup?: string
    context_id?: string
    exercise_type?: string
    tab?: string
  }>()

  const resolveInitialKind = (): ListeningKind => {
    const raw = String(params.kind || params.tab || params.exercise_type || '')
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, '_')
    if (raw === 'DICTATION' || raw.includes('DICTATION')) return 'dictation'
    if (raw === 'PART1' || raw === 'PART_1' || raw === 'LISTENING_PART_1' || raw === 'PICTURE_DESCRIPTION') return 'part1'
    if (raw === 'PART2' || raw === 'PART_2' || raw === 'LISTENING_PART_2' || raw === 'QUESTION_RESPONSE') return 'part2'
    if (raw === 'PART3' || raw === 'PART_3' || raw === 'LISTENING_PART_3' || raw.includes('CONVERSATION')) return 'part3'
    if (raw === 'PART4' || raw === 'PART_4' || raw === 'LISTENING_PART_4' || raw.includes('TALK')) return 'part4'
    return 'part1'
  }

  const [tab, setTab] = useState<'practice' | 'history'>('practice')
  const [kind, setKind] = useState<ListeningKind>(resolveInitialKind)
  const [difficulty, setDifficulty] = useState<PracticeDifficulty | 'all'>('all')
  const [cefr, setCefr] = useState('all')
  const [subtype, setSubtype] = useState('all')
  const [selectedContext, setSelectedContext] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [historyPage, setHistoryPage] = useState(1)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const paramContextId = typeof params.context_id === 'string' ? params.context_id : ''
  const context = selectedContext ?? paramContextId
  const setContext = (nextContext: string) => setSelectedContext(nextContext)

  const chevronProgress = useSharedValue(0)

  useEffect(() => {
    if (reducedMotion) {
      chevronProgress.set(filtersOpen ? 1 : 0)
      return
    }
    chevronProgress.set(withSpring(filtersOpen ? 1 : 0, MOTION_SPRING.tab))
  }, [filtersOpen, reducedMotion, chevronProgress])

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(chevronProgress.value, [0, 1], [0, 180])}deg` }],
  }))

  const activeKind = KINDS.some((k) => k.key === params.kind)
    ? (params.kind as ListeningKind)
    : kind
  const webTab = (
    kind === 'dictation' ? 'DICTATION' : `PART_${kind.slice(-1)}`
  ) as ListeningTabType

  const filters = {
    context_id: context || undefined,
    difficulty: difficulty === 'all' ? undefined : difficulty,
    cefr_level: cefr === 'all' ? undefined : cefr,
    subtype: subtype === 'all' ? undefined : subtype,
  }

  const field = {
    part1: 'picture_type',
    part2: 'question_type',
    part3: 'conversation_type',
    part4: 'talk_type',
    dictation: 'subtype',
  }[kind]

  const queryParams = {
    page,
    limit: 9,
    ...filters,
    ...(subtype !== 'all' ? { [field]: subtype } : {}),
  }

  const listing = useQuery({
    queryKey: ['listening-catalog', kind, queryParams],
    enabled: tab === 'practice' && !params.session && !params.setup,
    queryFn: () =>
      kind === 'part1'
        ? catalog.getPart1Questions(queryParams)
        : kind === 'part2'
          ? catalog.getPart2Questions(queryParams)
          : kind === 'part3'
            ? catalog.getPart3Conversations(queryParams)
            : kind === 'part4'
              ? catalog.getPart4Talks(queryParams)
              : catalog.getDictationExercises(queryParams),
  })

  const pending = useQuery({
    queryKey: ['listening-pending', owner],
    enabled: !!owner && !params.session && !params.setup,
    queryFn: service.pending,
  })

  const history = useQuery({
    queryKey: ['listening-history', owner, kind, historyPage],
    enabled: !!owner && tab === 'history' && !params.session && !params.setup,
    queryFn: () => service.history(historyPage, 20, kind),
  })

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['listening-pending', owner] })
    void client.invalidateQueries({ queryKey: ['listening-history', owner] })
  }

  const handlePullRefresh = async () => {
    setRefreshing(true)
    await Promise.all([
      tab === 'practice' ? listing.refetch() : history.refetch(),
      owner ? pending.refetch() : Promise.resolve(),
    ])
    setRefreshing(false)
  }

  const back = () => {
    router.setParams({
      session: undefined,
      kind: undefined,
      exercise: undefined,
      setup: undefined,
    })
    refresh()
  }

  const subs = LISTENING_SUBTYPES[webTab]
  const subtypeLabelMap = useMemo(
    () => new Map(subs.map((item) => [item.value, isVi ? item.vi : item.en])),
    [subs, isVi],
  )

  if (params.session || params.setup) {
    return (
      <ListeningWorkspace
        key={`${activeKind}:${params.exercise || (params.setup ? 'setup' : params.session)}`}
        kind={activeKind}
        resumeId={params.session}
        exerciseId={params.exercise}
        filters={filters}
        onStarted={(session) => router.setParams({ session, kind: activeKind })}
        onBack={back}
        onCompleted={refresh}
      />
    )
  }

  const pagination = listing.data?.pagination
  const activeFilterCount =
    (context ? 1 : 0) +
    (difficulty !== 'all' ? 1 : 0) +
    (cefr !== 'all' ? 1 : 0) +
    (subtype !== 'all' ? 1 : 0)

  const resetAllFilters = () => {
    setContext('')
    setDifficulty('all')
    setCefr('all')
    setSubtype('all')
    setPage(1)
  }

  const activeKindMeta = KINDS.find((k) => k.key === kind)
  const totalBadgeLabel =
    tab === 'practice'
      ? pagination?.total !== undefined
        ? isVi
          ? `${pagination.total} bài nghe · ${activeKindMeta?.shortLabel}`
          : `${pagination.total} exercises · ${activeKindMeta?.shortLabelEn}`
        : isVi
          ? 'TOEIC Part 1–4 & Nghe chép chính tả'
          : 'TOEIC Part 1–4 & Dictation'
      : isVi
        ? `${history.data?.total ?? 0} lượt làm bài`
        : `${history.data?.total ?? 0} attempts`

  const currentTotalPages =
    tab === 'practice'
      ? Math.max(1, pagination?.totalPages || 1)
      : Math.max(1, history.data?.total_pages || 1)
  const currentPage = tab === 'practice' ? page : historyPage
  const currentTotalItems =
    tab === 'practice' ? pagination?.total || 0 : history.data?.total || 0
  const setCurrentPage = tab === 'practice' ? setPage : setHistoryPage

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.primary }} edges={['top']}>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <View
          style={{
            backgroundColor: colors.primary,
            paddingHorizontal: 16,
            paddingTop: 8,
            paddingBottom: 34,
            borderBottomLeftRadius: 28,
            borderBottomRightRadius: 28,
          }}
        >
          <View className="flex-row items-center justify-between">
            <AnimatedPressable
              scaleTo={MOTION_SCALE.pressIcon}
              onPress={() => router.back()}
              style={{
                width: 38,
                height: 38,
                borderRadius: 14,
                backgroundColor: 'rgba(255, 255, 255, 0.18)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.25)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ChevronLeft size={20} color="#FFFFFF" strokeWidth={2.4} />
            </AnimatedPressable>

            <View className="flex-1 items-center mx-3">
              <Text className="text-[17px] font-black text-white tracking-tight">
                {isVi ? 'Luyện nghe tiếng Anh' : 'Listening Practice'}
              </Text>
              <View
                style={{
                  marginTop: 4,
                  paddingHorizontal: 10,
                  paddingVertical: 2,
                  borderRadius: 999,
                  backgroundColor: 'rgba(255, 255, 255, 0.16)',
                }}
              >
                <Text className="text-[11px] font-bold text-indigo-100" numberOfLines={1}>
                  {totalBadgeLabel}
                </Text>
              </View>
            </View>

            {tab === 'practice' ? (
              <AnimatedPressable
                scaleTo={MOTION_SCALE.pressIcon}
                onPress={() => setFiltersOpen((prev) => !prev)}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 14,
                  backgroundColor: filtersOpen ? colors.surface : 'rgba(255, 255, 255, 0.18)',
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.25)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                }}
              >
                <SlidersHorizontal
                  size={17}
                  color={filtersOpen ? colors.primary : '#FFFFFF'}
                  strokeWidth={2.2}
                />
                {activeFilterCount > 0 ? (
                  <View
                    style={{
                      position: 'absolute',
                      top: -4,
                      right: -4,
                      minWidth: 17,
                      height: 17,
                      borderRadius: 9,
                      paddingHorizontal: 4,
                      backgroundColor: '#F59E0B',
                      borderWidth: 1.5,
                      borderColor: colors.primary,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 9.5, fontWeight: '900', color: '#FFFFFF' }}>
                      {activeFilterCount}
                    </Text>
                  </View>
                ) : null}
              </AnimatedPressable>
            ) : (
              <View style={{ width: 38 }} />
            )}
          </View>
        </View>

        <View
          style={{
            paddingHorizontal: 16,
            marginTop: -22,
            marginBottom: 12,
          }}
        >
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 18,
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: isDark ? 0.28 : 0.08,
              shadowRadius: 12,
              elevation: 4,
            }}
          >
            <AnimatedSegmentedControl
              compact
              value={tab}
              onChange={setTab}
              options={[
                { value: 'practice' as const, label: isVi ? 'Danh sách bài nghe' : 'Exercises', icon: Headphones },
                { value: 'history' as const, label: isVi ? 'Lịch sử làm bài' : 'History', icon: History },
              ]}
            />
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 42, gap: 14 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handlePullRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
          >
            {KINDS.map((item) => (
              <AnimatedSelectionChip
                key={item.key}
                label={isVi ? item.shortLabel : item.shortLabelEn}
                icon={item.icon}
                selected={kind === item.key}
                activeColor={item.accent}
                onPress={() => {
                  setKind(item.key)
                  setPage(1)
                  setHistoryPage(1)
                  setSubtype('all')
                }}
              />
            ))}
          </ScrollView>

          {!owner ? (
            <View className="flex-row items-center gap-2.5 px-3.5 py-3 rounded-2xl bg-warningSoft border border-warning/30">
              <AlertCircle size={16} color="#D97706" />
              <Text className="flex-1 text-xs font-semibold text-textPrimary leading-5">
                {isVi
                  ? 'Đăng nhập để lưu tiến độ bài làm và đồng bộ lịch sử với web.'
                  : 'Sign in to save progress and sync history with web.'}
              </Text>
            </View>
          ) : null}

          {tab === 'practice' ? (
            <>
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 22,
                  borderWidth: 1,
                  borderColor: colors.border,
                  paddingHorizontal: 14,
                  paddingVertical: 11,
                }}
              >
                <TouchableOpacity
                  onPress={() => setFiltersOpen((prev) => !prev)}
                  activeOpacity={0.78}
                  className="flex-row items-center justify-between"
                >
                  <View className="flex-row items-center gap-2 flex-1 mr-2">
                    <View className="w-7 h-7 rounded-xl bg-primarySoft items-center justify-center border border-primary/20">
                      <SlidersHorizontal size={13} color={colors.primary} />
                    </View>
                    <View className="flex-1">
                      <Text className="text-xs font-black text-textPrimary">
                        {activeFilterCount > 0
                          ? isVi
                            ? `Bộ lọc đang áp dụng (${activeFilterCount})`
                            : `Active filters (${activeFilterCount})`
                          : isVi
                            ? 'Lọc theo chủ đề, độ khó, CEFR & dạng bài'
                            : 'Filter by topic, difficulty, CEFR & type'}
                      </Text>
                      <Text className="text-[10.5px] text-textTertiary font-medium mt-0.5">
                        {filtersOpen
                          ? isVi
                            ? 'Chạm để thu gọn bộ lọc'
                            : 'Tap to collapse filters'
                          : isVi
                            ? 'Chạm để mở bộ lọc chi tiết'
                            : 'Tap to expand filters'}
                      </Text>
                    </View>
                  </View>

                  <View className="flex-row items-center gap-2">
                    {activeFilterCount > 0 ? (
                      <TouchableOpacity
                        onPress={(event) => {
                          event.stopPropagation()
                          resetAllFilters()
                        }}
                        className="flex-row items-center gap-1 px-2.5 py-1 rounded-lg bg-primarySoft border border-primary/20"
                      >
                        <RotateCcw size={10} color={colors.primary} />
                        <Text className="text-[10.5px] font-extrabold text-primary">
                          {isVi ? 'Đặt lại' : 'Reset'}
                        </Text>
                      </TouchableOpacity>
                    ) : null}

                    <View className="w-7 h-7 rounded-xl bg-surfaceSubtle border border-border items-center justify-center">
                      <Animated.View style={chevronStyle}>
                        <ChevronDown size={14} color={colors.textSecondary} />
                      </Animated.View>
                    </View>
                  </View>
                </TouchableOpacity>

                <AnimatedCollapsible expanded={filtersOpen}>
                  <View className="pt-3.5 mt-3 border-t border-borderLight gap-3.5">
                    <ContextFilter
                      domain="LISTENING"
                      value={context}
                      onChange={(id) => {
                        setContext(id)
                        setPage(1)
                      }}
                    />

                    <View className="gap-2">
                      <Text className="text-[10.5px] font-black uppercase tracking-wider text-textTertiary">
                        {isVi ? 'Độ khó' : 'Difficulty'}
                      </Text>
                      <View className="flex-row flex-wrap gap-1.5">
                        <AnimatedSelectionChip
                          pill={false}
                          label={isVi ? 'Tất cả' : 'All'}
                          selected={difficulty === 'all'}
                          onPress={() => {
                            setDifficulty('all')
                            setPage(1)
                          }}
                        />
                        {PRACTICE_DIFFICULTIES.map((diff) => (
                          <AnimatedSelectionChip
                            key={diff}
                            pill={false}
                            label={practiceDifficultyLabel(diff, isVi)}
                            selected={difficulty === diff}
                            activeColor={
                              diff === 'EASY'
                                ? '#059669'
                                : diff === 'HARD'
                                  ? '#E11D48'
                                  : '#D97706'
                            }
                            onPress={() => {
                              setDifficulty(diff)
                              setPage(1)
                            }}
                          />
                        ))}
                      </View>
                    </View>

                    <View className="gap-2">
                      <Text className="text-[10.5px] font-black uppercase tracking-wider text-textTertiary">
                        {isVi ? 'Trình độ CEFR' : 'CEFR Level'}
                      </Text>
                      <View className="flex-row flex-wrap gap-1.5">
                        {CEFR_OPTIONS.map((level) => (
                          <AnimatedSelectionChip
                            key={level}
                            pill={false}
                            label={level === 'all' ? (isVi ? 'Tất cả' : 'All') : level}
                            selected={cefr === level}
                            onPress={() => {
                              setCefr(level)
                              setPage(1)
                            }}
                          />
                        ))}
                      </View>
                    </View>

                    {subs.length > 0 ? (
                      <View className="gap-2">
                        <Text className="text-[10.5px] font-black uppercase tracking-wider text-textTertiary">
                          {isVi ? 'Dạng bài chi tiết' : 'Question Type'}
                        </Text>
                        <View className="flex-row flex-wrap gap-1.5">
                          <AnimatedSelectionChip
                            pill={false}
                            label={isVi ? 'Tất cả dạng bài' : 'All types'}
                            selected={subtype === 'all'}
                            activeColor="#0284C7"
                            onPress={() => {
                              setSubtype('all')
                              setPage(1)
                            }}
                          />
                          {subs.map((item) => (
                            <AnimatedSelectionChip
                              key={item.value}
                              pill={false}
                              label={isVi ? item.vi : item.en}
                              selected={subtype === item.value}
                              activeColor="#0284C7"
                              onPress={() => {
                                setSubtype(item.value)
                                setPage(1)
                              }}
                            />
                          ))}
                        </View>
                      </View>
                    ) : null}
                  </View>
                </AnimatedCollapsible>
              </View>

              {kind !== 'dictation' ? (
                <AnimatedPressable
                  scaleTo={MOTION_SCALE.pressCard}
                  disabled={!owner}
                  onPress={() => router.setParams({ setup: '1', kind })}
                  style={{
                    backgroundColor: isDark ? 'rgba(79, 70, 229, 0.2)' : '#EEF2FF',
                    borderRadius: 22,
                    padding: 14,
                    borderWidth: 1,
                    borderColor: isDark ? 'rgba(129, 140, 248, 0.35)' : '#C7D2FE',
                    opacity: !owner ? 0.5 : 1,
                  }}
                >
                  <View className="flex-row items-center justify-between gap-3">
                    <View className="flex-row items-center gap-3 flex-1">
                      <View
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 14,
                          backgroundColor: colors.primary,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Shuffle size={18} color="#FFFFFF" />
                      </View>
                      <View className="flex-1">
                        <View className="flex-row items-center gap-1.5 mb-0.5">
                          <Sparkles size={11} color={colors.primary} />
                          <Text className="text-[10px] font-black uppercase tracking-wider text-primary">
                            {isVi ? 'Phiên luyện tổng hợp' : 'Mixed Practice Session'}
                          </Text>
                        </View>
                        <Text className="text-[13px] font-black text-textPrimary leading-5">
                          {isVi
                            ? 'Tạo phiên luyện tổng hợp theo bộ lọc'
                            : 'Start a mixed session with current filters'}
                        </Text>
                      </View>
                    </View>
                    <View className="w-8 h-8 rounded-xl bg-surface items-center justify-center border border-primary/25">
                      <ArrowRight size={15} color={colors.primary} strokeWidth={2.5} />
                    </View>
                  </View>
                </AnimatedPressable>
              ) : null}

              {pending.error ? (
                <View className="flex-row items-center justify-between px-3.5 py-3 rounded-2xl bg-errorSoft border border-error/25">
                  <Text className="flex-1 text-xs font-semibold text-error mr-2">
                    {failureText(pending.error)}
                  </Text>
                  <TouchableOpacity onPress={() => void pending.refetch()}>
                    <Text className="text-xs font-black text-error underline">
                      {isVi ? 'Thử lại' : 'Retry'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              {pending.data && pending.data.length > 0 ? (
                <View className="gap-2.5">
                  <View className="flex-row items-center gap-2 px-0.5">
                    <View className="w-1.5 h-3.5 rounded-full bg-amber-500" />
                    <Text className="text-[11px] font-black uppercase tracking-wider text-textPrimary">
                      {isVi
                        ? `Tiếp tục phiên đang làm (${pending.data.length})`
                        : `Continue in-progress (${pending.data.length})`}
                    </Text>
                  </View>
                  {pending.data.map((row) => (
                    <ListeningPendingCard
                      key={`${row.kind}:${row.session_id}`}
                      title={row.title}
                      answered={row.answered}
                      total={row.total}
                      updatedAt={row.updated_at}
                      onResume={() =>
                        router.setParams({
                          kind: row.kind,
                          session: row.session_id,
                        })
                      }
                    />
                  ))}
                </View>
              ) : null}

              <View className="flex-row items-center justify-between px-0.5">
                <View className="flex-row items-center gap-2">
                  <View className="w-1.5 h-3.5 rounded-full bg-primary" />
                  <Text className="text-[11px] font-black uppercase tracking-wider text-textPrimary">
                    {isVi ? activeKindMeta?.label : activeKindMeta?.labelEn}
                  </Text>
                </View>
                {pagination?.total !== undefined ? (
                  <Text className="text-[11px] font-bold text-textTertiary">
                    {pagination.total} {isVi ? 'bài tập' : 'exercises'}
                  </Text>
                ) : null}
              </View>

              {listing.isPending ? (
                <ListeningListSkeleton />
              ) : listing.error ? (
                <View className="bg-surface rounded-3xl p-6 border border-error/30 items-center gap-2.5">
                  <AlertCircle size={28} color={colors.error} />
                  <Text className="text-xs font-bold text-error text-center">
                    {failureText(listing.error)}
                  </Text>
                  <AnimatedPressable
                    onPress={() => void listing.refetch()}
                    className="px-4 py-2 rounded-xl bg-primary"
                  >
                    <Text className="text-xs font-black text-white">
                      {isVi ? 'Thử lại' : 'Retry'}
                    </Text>
                  </AnimatedPressable>
                </View>
              ) : !listing.data?.items.length ? (
                <View className="bg-surface rounded-3xl p-8 border border-border items-center">
                  <View className="w-14 h-14 rounded-2xl bg-primarySoft items-center justify-center border border-primary/20 mb-3">
                    <Layers size={24} color={colors.primary} />
                  </View>
                  <Text className="text-sm font-black text-textPrimary text-center">
                    {isVi
                      ? 'Chưa có bài nghe phù hợp bộ lọc'
                      : 'No matching listening exercises'}
                  </Text>
                  <Text className="text-xs text-textSecondary text-center mt-1 leading-5">
                    {isVi
                      ? 'Thử bỏ bớt điều kiện lọc hoặc chọn dạng Part khác.'
                      : 'Try clearing some filters or switching to another part.'}
                  </Text>
                  {activeFilterCount > 0 ? (
                    <AnimatedPressable
                      onPress={resetAllFilters}
                      className="mt-4 px-5 py-2.5 rounded-xl bg-primary"
                    >
                      <Text className="text-xs font-black text-white">
                        {isVi ? 'Xóa bộ lọc' : 'Clear filters'}
                      </Text>
                    </AnimatedPressable>
                  ) : null}
                </View>
              ) : (
                <View className="gap-3">
                  {(listing.data.items as ListeningRow[]).map((row) => {
                    const meta = extractRowMeta(row, kind)
                    const subtypeLabel = meta.subtypeRaw
                      ? subtypeLabelMap.get(meta.subtypeRaw)
                      : undefined
                    return (
                      <ListeningExerciseCard
                        key={row._id}
                        kind={kind}
                        title={
                          isVi
                            ? row.title_vi ||
                              row.title ||
                              activeKindMeta?.label ||
                              'Bài luyện nghe'
                            : row.title ||
                              row.title_vi ||
                              activeKindMeta?.labelEn ||
                              'Listening Exercise'
                        }
                        difficulty={resolvePracticeDifficulty(row.difficulty_level)}
                        cefrLevel={row.cefr_level}
                        subtypeLabel={subtypeLabel}
                        durationSeconds={meta.durationSeconds}
                        questionCount={meta.questionCount}
                        imageUrl={meta.imageUrl}
                        disabled={!owner}
                        onPress={() =>
                          router.setParams({ setup: '1', kind, exercise: row._id })
                        }
                      />
                    )
                  })}
                </View>
              )}
            </>
          ) : history.isPending && owner ? (
            <ListeningListSkeleton />
          ) : history.error ? (
            <View className="bg-surface rounded-3xl p-6 border border-error/30 items-center gap-2.5">
              <AlertCircle size={28} color={colors.error} />
              <Text className="text-xs font-bold text-error text-center">
                {failureText(history.error)}
              </Text>
              <AnimatedPressable
                onPress={() => void history.refetch()}
                className="px-4 py-2 rounded-xl bg-primary"
              >
                <Text className="text-xs font-black text-white">
                  {isVi ? 'Thử lại' : 'Retry'}
                </Text>
              </AnimatedPressable>
            </View>
          ) : !history.data?.items.length ? (
            <View className="bg-surface rounded-3xl p-8 border border-border items-center">
              <View className="w-14 h-14 rounded-2xl bg-primarySoft items-center justify-center border border-primary/20 mb-3">
                <History size={24} color={colors.primary} />
              </View>
              <Text className="text-sm font-black text-textPrimary text-center">
                {isVi
                  ? 'Chưa có lịch sử làm bài dạng này'
                  : 'No history for this part yet'}
              </Text>
              <Text className="text-xs text-textSecondary text-center mt-1 leading-5">
                {isVi
                  ? 'Hoàn thành một bài nghe để lưu điểm số và xem lại chi tiết đáp án tại đây.'
                  : 'Complete a listening exercise to save your score and review answers here.'}
              </Text>
            </View>
          ) : (
            <View className="gap-3">
              {history.data.items.map((row) => (
                <ListeningHistoryCard
                  key={`${row.kind}:${row.session_id}`}
                  title={row.title}
                  scorePercent={row.score_percent}
                  correctCount={row.correct_count}
                  total={row.total}
                  completedAt={row.completed_at}
                  totalTimeSeconds={row.total_time_seconds}
                  resultAvailable={row.result_available}
                  onViewResult={() =>
                    router.setParams({
                      kind: row.kind,
                      session: row.session_id,
                    })
                  }
                />
              ))}
            </View>
          )}

          {currentTotalPages > 1 ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: colors.surface,
                borderRadius: 18,
                padding: 10,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <AnimatedPressable
                scaleTo={MOTION_SCALE.pressChip}
                disabled={currentPage <= 1}
                onPress={() => setCurrentPage(currentPage - 1)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 12,
                  backgroundColor: colors.surfaceSubtle,
                  borderWidth: 1,
                  borderColor: colors.border,
                  opacity: currentPage <= 1 ? 0.45 : 1,
                }}
              >
                <ChevronLeft size={14} color={colors.textPrimary} />
                <Text className="text-xs font-extrabold text-textPrimary">
                  {isVi ? 'Trước' : 'Prev'}
                </Text>
              </AnimatedPressable>

              <View className="items-center">
                <Text className="text-xs font-black text-textPrimary">
                  {isVi ? 'Trang' : 'Page'} {currentPage} / {currentTotalPages}
                </Text>
                <Text className="text-[10.5px] font-semibold text-textTertiary">
                  {currentTotalItems} {isVi ? 'kết quả' : 'results'}
                </Text>
              </View>

              <AnimatedPressable
                scaleTo={MOTION_SCALE.pressChip}
                disabled={currentPage >= currentTotalPages}
                onPress={() => setCurrentPage(currentPage + 1)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 12,
                  backgroundColor: colors.surfaceSubtle,
                  borderWidth: 1,
                  borderColor: colors.border,
                  opacity: currentPage >= currentTotalPages ? 0.45 : 1,
                }}
              >
                <Text className="text-xs font-extrabold text-textPrimary">
                  {isVi ? 'Sau' : 'Next'}
                </Text>
                <ChevronRight size={14} color={colors.textPrimary} />
              </AnimatedPressable>
            </View>
          ) : null}
        </ScrollView>
      </View>
    </SafeAreaView>
  )
}
