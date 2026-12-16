import { PracticeDailyLimitNotice } from '@/features/practice/components/practice.daily.limit.notice'
import { ListeningProgress } from '@/features/practice/components/listening.progress'
import { listeningText as lt } from '@/features/practice/lib/listening.text'
import { useTranslation } from 'react-i18next'
// Màn hình Luyện nghe tiếng Anh (TOEIC Part 1–4 và Nghe chép chính tả) với bộ lọc thu gọn mượt mà và thẻ bài nghe hiện đại trên di động
import { useMemo, useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, TextInput } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  BarChart3,
  ArrowRight,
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
  Search,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useTheme } from '@/contexts/theme.context'
import { listeningPracticeService as catalog } from '@/features/practice/services/listening.practice.service'
import { listeningLifecycleService as service } from '@/features/practice/services/listening.lifecycle.service'
import {
  LISTENING_SUBTYPES,
  listeningKindFromParams,
} from '@/features/practice/lib/listening.catalog'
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
import { GrammarFilter } from '@/features/practice/components/grammar.filter'
import {
  ListeningWorkspace,
  type ListeningSetupPreview,
} from '@/features/practice/components/listening.workspace'
import {
  ListeningExerciseCard,
  ListeningHistoryCard,
  ListeningListSkeleton,
} from '@/features/practice/components/listening.exercise.card'
import { AnimatedSegmentedControl } from '@/components/ui/motion/animated.segmented.control'
import { AnimatedSelectionChip } from '@/components/ui/motion/animated.selection.chip'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { MOTION_SCALE } from '@/components/ui/motion/motion.tokens'

type ListeningRow = Part1Item | Part2Item | Part3Item | Part4Item | DictationItem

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
  const { i18n } = useTranslation('listening')
  const vi = i18n.language.toLowerCase().startsWith('vi')

  const { colors, isDark } = useTheme()

  const KINDS: Array<{
    key: ListeningKind
    label: string
    shortLabel: string
    icon: typeof Headphones
  }> = [
    {
      key: 'part1',
      label: lt('Part 1: Tranh'),
      shortLabel: lt('Part 1 · Tranh'),
      icon: ImageIcon,
    },
    {
      key: 'part2',
      label: lt('Part 2: Hỏi đáp'),
      shortLabel: lt('Part 2 · Hỏi đáp'),
      icon: MessageCircleQuestion,
    },
    {
      key: 'part3',
      label: lt('Part 3: Hội thoại'),
      shortLabel: lt('Part 3 · Hội thoại'),
      icon: MessagesSquare,
    },
    {
      key: 'part4',
      label: lt('Part 4: Bài nói'),
      shortLabel: lt('Part 4 · Bài nói'),
      icon: Mic,
    },
    {
      key: 'dictation',
      label: lt('Nghe chép chính tả'),
      shortLabel: lt('Chép chính tả'),
      icon: PenLine,
    },
  ]

  const owner = useAuthStore((s) => s.user?.user_id)
  const client = useQueryClient()
  const params = useLocalSearchParams<{
    session?: string
    kind?: string
    exercise?: string
    setup?: string
    part?: string
    tab?: string
    exercise_type?: string
    context_id?: string
    grammar_knowledge_id?: string
  }>()

  const [tab, setTab] = useState<'practice' | 'history' | 'progress'>('practice')
  const [kind, setKind] = useState<ListeningKind>(() => listeningKindFromParams(params))
  const [difficulty, setDifficulty] = useState<PracticeDifficulty | 'all'>('all')
  const [cefr, setCefr] = useState('all')
  const [subtype, setSubtype] = useState('all')
  const [selectedContext, setSelectedContext] = useState<string | null>(null)
  const [selectedGrammar, setSelectedGrammar] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [historyPage, setHistoryPage] = useState(1)
  const [historyKind, setHistoryKind] = useState<ListeningKind | 'all'>('all')
  const linkSource = `${params.kind || ''}|${params.part || ''}|${params.tab || ''}|${params.exercise_type || ''}|${params.context_id || ''}|${params.grammar_knowledge_id || ''}`
  const [previousLink, setPreviousLink] = useState(linkSource)
  if (linkSource !== previousLink) {
    setPreviousLink(linkSource)
    setKind(listeningKindFromParams(params))
    setSelectedContext(null)
    setSelectedGrammar(null)
    setPage(1)
    setSubtype('all')
  }
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  const paramContextId = typeof params.context_id === 'string' ? params.context_id : ''
  const paramGrammarId = typeof params.grammar_knowledge_id === 'string' ? params.grammar_knowledge_id : ''
  const context = selectedContext ?? paramContextId
  const setContext = (nextContext: string) => setSelectedContext(nextContext)
  const grammarId = selectedGrammar ?? paramGrammarId
  const setGrammarId = (nextGrammar: string) => setSelectedGrammar(nextGrammar)

  const activeKind = KINDS.some((k) => k.key === params.kind)
    ? (params.kind as ListeningKind)
    : kind
  const webTab = (kind === 'dictation' ? 'DICTATION' : `PART_${kind.slice(-1)}`) as ListeningTabType

  const filters = {
    context_id: context || undefined,
    grammar_knowledge_id: grammarId || undefined,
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

  const history = useQuery({
    queryKey: ['listening-history', owner, historyKind, historyPage],
    enabled: !!owner && tab === 'history' && !params.session && !params.setup,
    queryFn: () =>
      service.history(historyPage, 20, historyKind === 'all' ? undefined : historyKind),
  })

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['listening-history', owner] })
  }

  const handlePullRefresh = async () => {
    setRefreshing(true)
    await (tab === 'practice' ? listing.refetch() : history.refetch())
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
    () => new Map(subs.map((item) => [item.value, vi ? item.vi : item.en])),
    [subs, vi],
  )
  const trimmedSearch = searchQuery.trim().toLowerCase()
  const filteredItems = useMemo(() => {
    const items = (listing.data?.items || []) as ListeningRow[]
    if (!trimmedSearch) return items
    return items.filter((row) => {
      const meta = extractRowMeta(row, kind)
      const subtypeLabel = meta.subtypeRaw ? subtypeLabelMap.get(meta.subtypeRaw) || '' : ''
      const topic =
        'topic' in row && typeof (row as { topic?: unknown }).topic === 'string'
          ? (row as { topic: string }).topic
          : ''
      const haystack = [row.title, row.title_vi, topic, meta.subtypeRaw, subtypeLabel]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(trimmedSearch)
    })
  }, [listing.data?.items, trimmedSearch, kind, subtypeLabelMap])

  if (params.session || params.setup) {
    const setupItem = params.exercise
      ? ((listing.data?.items || []) as ListeningRow[]).find((row) => row._id === params.exercise)
      : undefined
    const setupMeta = setupItem ? extractRowMeta(setupItem, activeKind) : undefined
    const setupTitle = setupItem
      ? (vi ? setupItem.title_vi : setupItem.title) || setupItem.title
      : undefined
    const setupPreview: ListeningSetupPreview | undefined = setupItem
      ? {
          difficulty: setupItem.difficulty_level,
          cefrLevel: setupItem.cefr_level,
          categoryLabel: setupMeta?.subtypeRaw
            ? subtypeLabelMap.get(setupMeta.subtypeRaw)
            : undefined,
          durationSeconds: setupMeta?.durationSeconds,
          questionCount: setupMeta?.questionCount,
          totalSegments: 'total_segments' in setupItem && typeof setupItem.total_segments === 'number' ? setupItem.total_segments : undefined,
          totalWords: 'total_words' in setupItem && typeof setupItem.total_words === 'number' ? setupItem.total_words : undefined,
        }
      : undefined

    return (
      <ListeningWorkspace
        key={`${activeKind}:${params.exercise || (params.setup ? 'setup' : params.session)}`}
        kind={activeKind}
        resumeId={params.session}
        exerciseId={params.exercise}
        title={setupTitle}
        preview={setupPreview}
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
    (grammarId ? 1 : 0) +
    (difficulty !== 'all' ? 1 : 0) +
    (cefr !== 'all' ? 1 : 0) +
    (subtype !== 'all' ? 1 : 0)

  const resetAllFilters = () => {
    setContext('')
    setGrammarId('')
    setDifficulty('all')
    setCefr('all')
    setSubtype('all')
    setSearchQuery('')
    setPage(1)
  }

  const totalBadgeLabel =
    tab === 'practice'
      ? pagination?.total !== undefined
        ? lt('{{v0}} bài nghe · {{v1}}', {
            v0: pagination.total,
            v1: KINDS.find((k) => k.key === kind)?.shortLabel,
          })
        : lt('TOEIC Part 1–4 & Nghe chép chính tả')
      : lt('{{v0}} lượt làm bài', { v0: history.data?.total ?? 0 })

  const currentTotalPages =
    tab === 'practice'
      ? Math.max(1, pagination?.totalPages || 1)
      : Math.max(1, history.data?.total_pages || 1)
  const currentPage = tab === 'practice' ? page : historyPage
  const currentTotalItems = tab === 'practice' ? pagination?.total || 0 : history.data?.total || 0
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
                {lt('Luyện nghe tiếng Anh')}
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
                accessibilityRole="button"
                accessibilityLabel={lt('Lọc theo chủ đề, độ khó, CEFR & dạng bài')}
                accessibilityState={{ expanded: filtersOpen }}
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
                      backgroundColor: '#FFFFFF',
                      borderWidth: 1.5,
                      borderColor: colors.primary,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 9.5, fontWeight: '900', color: colors.primary }}>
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
                { value: 'practice' as const, label: lt('Danh sách bài nghe'), icon: Headphones },
                { value: 'history' as const, label: lt('Lịch sử làm bài'), icon: History },
                { value: 'progress' as const, label: vi ? 'Tiến độ' : 'Progress', icon: BarChart3 },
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
          <PracticeDailyLimitNotice skill="LISTENING" />
          {tab === 'progress' ? (
            <ListeningProgress
              owner={owner}
              onContext={(id) => {
                setContext(id)
                setPage(1)
                setTab('practice')
              }}
              onSession={(session) =>
                router.setParams({
                  session: session.session_id,
                  kind: listeningKindFromParams({ exercise_type: session.exercise_type }),
                })
              }
            />
          ) : null}
          {tab !== 'progress' ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
            >
              {tab === 'history' ? (
                <AnimatedSelectionChip
                  label={lt('Tất cả dạng bài')}
                  selected={historyKind === 'all'}
                  onPress={() => {
                    setHistoryKind('all')
                    setHistoryPage(1)
                  }}
                />
              ) : null}
              {KINDS.map((item) => (
                <AnimatedSelectionChip
                  key={item.key}
                  label={item.shortLabel}
                  icon={item.icon}
                  selected={(tab === 'history' ? historyKind : kind) === item.key}
                  activeColor={colors.primary}
                  onPress={() => {
                    if (tab === 'history') setHistoryKind(item.key)
                    else setKind(item.key)
                    setPage(1)
                    setHistoryPage(1)
                    setSubtype('all')
                  }}
                />
              ))}
            </ScrollView>
          ) : null}

          {!owner ? (
            <View className="flex-row items-center gap-2.5 px-3.5 py-3 rounded-2xl bg-warningSoft border border-warning/30">
              <AlertCircle size={16} color={colors.warning} />
              <Text className="flex-1 text-xs font-semibold text-textPrimary leading-5">
                {lt('Đăng nhập để lưu tiến độ bài làm và đồng bộ lịch sử với web.')}
              </Text>
            </View>
          ) : null}

          {tab === 'practice' ? (
            <>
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
                    vi
                      ? 'Tìm bài nghe theo tiêu đề, chủ đề, dạng bài…'
                      : 'Search listening by title, topic, type…'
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
                    accessibilityLabel={vi ? 'Xóa tìm kiếm' : 'Clear search'}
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

              {filtersOpen ? (
                <View
                  style={{
                    backgroundColor: colors.surface,
                    borderRadius: 22,
                    borderWidth: 1,
                    borderColor: colors.border,
                    padding: 14,
                    gap: 14,
                  }}
                >
                  <View className="flex-row items-center justify-between pb-2.5 border-b border-borderLight">
                    <View className="flex-row items-center gap-2 flex-1 mr-2">
                      <SlidersHorizontal size={14} color={colors.primary} />
                      <Text className="text-xs font-black text-textPrimary" numberOfLines={1}>
                        {activeFilterCount > 0
                          ? lt('Bộ lọc đang áp dụng ({{v0}})', { v0: activeFilterCount })
                          : lt('Lọc theo chủ đề, độ khó, CEFR & dạng bài')}
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-2">
                      {activeFilterCount > 0 ? (
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={lt('Đặt lại')}
                          onPress={resetAllFilters}
                          hitSlop={6}
                          className="flex-row items-center gap-1 px-2.5 py-1 rounded-lg bg-primarySoft border border-primary/20"
                        >
                          <RotateCcw size={10} color={colors.primary} />
                          <Text className="text-[10.5px] font-extrabold text-primary">
                            {lt('Đặt lại')}
                          </Text>
                        </TouchableOpacity>
                      ) : null}
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={lt('Đóng')}
                        onPress={() => setFiltersOpen(false)}
                        hitSlop={6}
                        className="w-7 h-7 rounded-xl bg-surfaceSubtle border border-border items-center justify-center"
                      >
                        <X size={13} color={colors.textSecondary} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <ContextFilter
                    domain="LISTENING"
                    value={context}
                    onChange={(id) => {
                      setContext(id)
                      setPage(1)
                    }}
                  />

                  <GrammarFilter
                    value={grammarId}
                    onChange={(id) => {
                      setGrammarId(id)
                      setPage(1)
                    }}
                  />

                  <View className="gap-2">
                    <Text className="text-[10.5px] font-black uppercase tracking-wider text-textTertiary">
                      {lt('Độ khó')}
                    </Text>
                    <View className="flex-row flex-wrap gap-1.5">
                      <AnimatedSelectionChip
                        pill={false}
                        label={lt('Tất cả')}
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
                          label={practiceDifficultyLabel(diff, vi)}
                          selected={difficulty === diff}
                          activeColor={
                            diff === 'EASY'
                              ? colors.success
                              : diff === 'HARD'
                                ? colors.error
                                : colors.warning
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
                      {lt('Trình độ CEFR')}
                    </Text>
                    <View className="flex-row flex-wrap gap-1.5">
                      {CEFR_OPTIONS.map((level) => (
                        <AnimatedSelectionChip
                          key={level}
                          pill={false}
                          label={level === 'all' ? lt('Tất cả') : level}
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
                        {lt('Dạng bài chi tiết')}
                      </Text>
                      <View className="flex-row flex-wrap gap-1.5">
                        <AnimatedSelectionChip
                          pill={false}
                          label={lt('Tất cả dạng bài')}
                          selected={subtype === 'all'}
                          activeColor={colors.primary}
                          onPress={() => {
                            setSubtype('all')
                            setPage(1)
                          }}
                        />
                        {subs.map((item) => (
                          <AnimatedSelectionChip
                            key={item.value}
                            pill={false}
                            label={vi ? item.vi : item.en}
                            selected={subtype === item.value}
                            activeColor={colors.primary}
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
              ) : null}

              {kind !== 'dictation' ? (
                <AnimatedPressable
                  scaleTo={MOTION_SCALE.pressCard}
                  disabled={!owner || listing.isPending || !!listing.error || !pagination?.total}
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
                            {lt('Phiên luyện tổng hợp')}
                          </Text>
                        </View>
                        <Text className="text-[13px] font-black text-textPrimary leading-5">
                          {lt('Tạo phiên luyện tổng hợp theo bộ lọc')}
                        </Text>
                      </View>
                    </View>
                    <View className="w-8 h-8 rounded-xl bg-surface items-center justify-center border border-primary/25">
                      <ArrowRight size={15} color={colors.primary} strokeWidth={2.5} />
                    </View>
                  </View>
                </AnimatedPressable>
              ) : null}

              <View className="flex-row items-center justify-between px-0.5">
                <View className="flex-row items-center gap-2">
                  <View className="w-1.5 h-3.5 rounded-full bg-primary" />
                  <Text className="text-[11px] font-black uppercase tracking-wider text-textPrimary">
                    {KINDS.find((k) => k.key === kind)?.label}
                  </Text>
                </View>
                {pagination?.total !== undefined ? (
                  <Text className="text-[11px] font-bold text-textTertiary">
                    {trimmedSearch ? filteredItems.length : pagination.total} {lt('bài tập')}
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
                    <Text className="text-xs font-black text-white">{lt('Thử lại')}</Text>
                  </AnimatedPressable>
                </View>
              ) : !filteredItems.length ? (
                <View className="bg-surface rounded-3xl p-8 border border-border items-center">
                  <View className="w-14 h-14 rounded-2xl bg-primarySoft items-center justify-center border border-primary/20 mb-3">
                    <Layers size={24} color={colors.primary} />
                  </View>
                  <Text className="text-sm font-black text-textPrimary text-center">
                    {trimmedSearch
                      ? vi
                        ? 'Không tìm thấy bài nghe phù hợp'
                        : 'No matching listening exercises'
                      : lt('Chưa có bài nghe phù hợp bộ lọc')}
                  </Text>
                  <Text className="text-xs text-textSecondary text-center mt-1 leading-5">
                    {trimmedSearch
                      ? vi
                        ? 'Thử nhập từ khóa khác hoặc xóa từ khóa tìm kiếm.'
                        : 'Try another keyword or clear your search.'
                      : lt('Thử bỏ bớt điều kiện lọc hoặc chọn dạng Part khác.')}
                  </Text>
                  {activeFilterCount > 0 || trimmedSearch ? (
                    <AnimatedPressable
                      onPress={resetAllFilters}
                      className="mt-4 px-5 py-2.5 rounded-xl bg-primary"
                    >
                      <Text className="text-xs font-black text-white">
                        {trimmedSearch && activeFilterCount === 0
                          ? vi
                            ? 'Xóa tìm kiếm'
                            : 'Clear search'
                          : lt('Xóa bộ lọc')}
                      </Text>
                    </AnimatedPressable>
                  ) : null}
                </View>
              ) : (
                <View className="gap-3">
                  {filteredItems.map((row) => {
                    const meta = extractRowMeta(row, kind)
                    const subtypeLabel = meta.subtypeRaw
                      ? subtypeLabelMap.get(meta.subtypeRaw)
                      : undefined
                    return (
                      <ListeningExerciseCard
                        key={row._id}
                        kind={kind}
                        title={
                          (vi ? row.title_vi : row.title) ||
                          row.title ||
                          KINDS.find((k) => k.key === kind)?.label ||
                          lt('Bài luyện nghe')
                        }
                        difficulty={resolvePracticeDifficulty(row.difficulty_level)}
                        cefrLevel={row.cefr_level}
                        subtypeLabel={subtypeLabel}
                        durationSeconds={meta.durationSeconds}
                        questionCount={meta.questionCount}
                        imageUrl={meta.imageUrl}
                        disabled={!owner}
                        onPress={() => router.setParams({ setup: '1', kind, exercise: row._id })}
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
                <Text className="text-xs font-black text-white">{lt('Thử lại')}</Text>
              </AnimatedPressable>
            </View>
          ) : !history.data?.items.length ? (
            <View className="bg-surface rounded-3xl p-8 border border-border items-center">
              <View className="w-14 h-14 rounded-2xl bg-primarySoft items-center justify-center border border-primary/20 mb-3">
                <History size={24} color={colors.primary} />
              </View>
              <Text className="text-sm font-black text-textPrimary text-center">
                {lt('Chưa có lịch sử làm bài dạng này')}
              </Text>
              <Text className="text-xs text-textSecondary text-center mt-1 leading-5">
                {lt(
                  'Hoàn thành một bài nghe để lưu điểm số và xem lại chi tiết đáp án tại đây.',
                )}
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

          {tab !== 'progress' && currentTotalPages > 1 ? (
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
                <Text className="text-xs font-extrabold text-textPrimary">{lt('Trước')}</Text>
              </AnimatedPressable>

              <View className="items-center">
                <Text className="text-xs font-black text-textPrimary">
                  {lt('Trang')} {currentPage} / {currentTotalPages}
                </Text>
                <Text className="text-[10.5px] font-semibold text-textTertiary">
                  {currentTotalItems} {lt('kết quả')}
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
                <Text className="text-xs font-extrabold text-textPrimary">{lt('Sau')}</Text>
                <ChevronRight size={14} color={colors.textPrimary} />
              </AnimatedPressable>
            </View>
          ) : null}
        </ScrollView>
      </View>
    </SafeAreaView>
  )
}
