// Màn hình sổ từ vựng, bộ thẻ flashcard SRS và các chủ đề từ vựng tiếng Anh trên ứng dụng di động
import { useMemo, useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  Flame,
  BookA,
  Sparkles,
  ChevronRight,
  Bookmark,
  FolderOpen,
  ArrowRight,
  Search,
  MessageSquare,
  Clock,
  Heart,
  User,
  Shirt,
  Play,
  Brain,
  Globe,
} from 'lucide-react-native'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import {
  usePublicDecksQuery,
  useTopicsQuery,
  useMyEnrollmentsQuery,
} from '@/features/vocabulary/hooks/use.vocabulary.query'
import { useDeckManagementActions } from '@/features/vocabulary/hooks/use.deck.management.actions'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { theme } from '@/styles/theme'
import type { BackendTopic } from '@/features/vocabulary/schemas/vocabulary.schema'
import { CommunityDeckCard } from '@/features/vocabulary/components/community.deck.card'
import { SystemDeckCard } from '@/features/vocabulary/components/system.deck.card'
import { VocabularyDailyGoalCard } from '@/features/vocabulary/components/vocabulary.daily.goal.card'
import { DeckSortFilterStrip } from '@/features/vocabulary/components/deck.sort.filter.strip'
import {
  filterAndSortCommunityDecks,
  filterAndSortMyDecks,
  isDeckOwnedByUser,
  type CommunityDeckCreatorFilter,
  type DeckDateSortOrder,
  type MyDeckCreatorFilter,
} from '@/features/vocabulary/utils/deck.filter.utils'
import { useFloatingActionsStore } from '@/stores/floating.actions.store'

export default function VocabularyScreen() {
  const router = useRouter()
  const { t, i18n } = useTranslation()
  const isVi = i18n.language !== 'en'
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const userId = user?.user_id

  const { data: decks = [], isLoading: decksLoading, refetch: refetchDecks } = usePublicDecksQuery()
  const { data: topics = [], isLoading: topicsLoading, refetch: refetchTopics } = useTopicsQuery()
  const { data: myEnrolledDecks = [], refetch: refetchEnrollments } = useMyEnrollmentsQuery(Boolean(userId))

  const {
    busyDeckId,
    handleToggleVisibility,
    handleDeleteOrUnenrollDeck,
    handleEnrollDeck,
  } = useDeckManagementActions()

  const [refreshing, setRefreshing] = useState(false)
  const [myDecksCreatorFilter, setMyDecksCreatorFilter] = useState<MyDeckCreatorFilter>('ALL')
  const [myDecksSortOrder, setMyDecksSortOrder] = useState<DeckDateSortOrder>('NEWEST')
  const [communityCreatorFilter, setCommunityCreatorFilter] =
    useState<CommunityDeckCreatorFilter>('ALL')
  const [communitySortOrder, setCommunitySortOrder] = useState<DeckDateSortOrder>('NEWEST')

  const communityDecks = useMemo(
    () => decks.filter((d) => d.creator_type === 'USER'),
    [decks],
  )
  const systemDecks = useMemo(
    () => decks.filter((d) => d.creator_type !== 'USER'),
    [decks],
  )
  const enrolledDeckIds = useMemo(
    () => new Set(myEnrolledDecks.map((d) => String(d._id || d.id || '')).filter(Boolean)),
    [myEnrolledDecks],
  )

  const myDecksCreatorOptions = useMemo(() => {
    const mine = myEnrolledDecks.filter((d) => isDeckOwnedByUser(d, userId)).length
    const system = myEnrolledDecks.filter((d) => d.creator_type === 'SYSTEM').length
    const community = myEnrolledDecks.filter(
      (d) =>
        !isDeckOwnedByUser(d, userId) &&
        (d.creator_type === 'USER' || d.creator_type === 'COMMUNITY_ORPHAN'),
    ).length
    return [
      { value: 'ALL' as const, label: isVi ? 'Tất cả' : 'All', count: myEnrolledDecks.length },
      { value: 'MINE' as const, label: isVi ? 'Tôi tạo' : 'Mine', count: mine },
      { value: 'COMMUNITY' as const, label: isVi ? 'Cộng đồng' : 'Community', count: community },
      { value: 'SYSTEM' as const, label: isVi ? 'Hệ thống' : 'System', count: system },
    ]
  }, [isVi, myEnrolledDecks, userId])

  const filteredMyDecks = useMemo(
    () =>
      filterAndSortMyDecks(myEnrolledDecks, {
        creatorFilter: myDecksCreatorFilter,
        sortOrder: myDecksSortOrder,
        currentUserId: userId,
      }),
    [myEnrolledDecks, myDecksCreatorFilter, myDecksSortOrder, userId],
  )

  const communityCreatorOptions = useMemo(() => {
    const mine = communityDecks.filter((d) => isDeckOwnedByUser(d, userId)).length
    return [
      { value: 'ALL' as const, label: isVi ? 'Tất cả' : 'All', count: communityDecks.length },
      { value: 'MINE' as const, label: isVi ? 'Tôi tạo' : 'Mine', count: mine },
      {
        value: 'OTHERS' as const,
        label: isVi ? 'Học viên khác' : 'Others',
        count: Math.max(0, communityDecks.length - mine),
      },
    ]
  }, [communityDecks, isVi, userId])

  const filteredCommunityDecks = useMemo(
    () =>
      filterAndSortCommunityDecks(communityDecks, {
        creatorFilter: communityCreatorFilter,
        sortOrder: communitySortOrder,
        currentUserId: userId,
      }),
    [communityDecks, communityCreatorFilter, communitySortOrder, userId],
  )

  const onRefresh = async () => {
    setRefreshing(true)
    useFloatingActionsStore.getState().restoreAll()
    await Promise.all([
      refetchDecks(),
      refetchTopics(),
      userId ? refetchEnrollments() : Promise.resolve(),
      queryClient.invalidateQueries({ queryKey: ['vocabulary'] }),
    ])
    setRefreshing(false)
  }

  const getTopicTheme = (topic: BackendTopic, index: number) => {
    const name = (topic.name_vi + ' ' + topic.name_en).toLowerCase()

    if (/(?:communication|giao ti\u1ebfp)/i.test(name)) {
      return {
        icon: MessageSquare,
        color: '#059669',
        bg: 'bg-emerald-500/10',
        border: 'border-emerald-500/25',
        badgeBg: 'bg-emerald-100/90',
        badgeText: 'text-emerald-900',
      }
    }

    if (/(?:time|th\u1eddi gian|th\u00f3i quen)/i.test(name)) {
      return {
        icon: Clock,
        color: '#0284c7',
        bg: 'bg-sky-500/10',
        border: 'border-sky-500/25',
        badgeBg: 'bg-sky-100/90',
        badgeText: 'text-sky-900',
      }
    }

    if (/(?:family|gia \u0111\u00ecnh|quan h\u1ec7)/i.test(name)) {
      return {
        icon: Heart,
        color: '#e11d48',
        bg: 'bg-rose-500/10',
        border: 'border-rose-500/25',
        badgeBg: 'bg-rose-100/90',
        badgeText: 'text-rose-900',
      }
    }

    if (/(?:body|c\u01a1 th\u1ec3|ngo\u1ea1i h\u00ecnh)/i.test(name)) {
      return {
        icon: User,
        color: '#d97706',
        bg: 'bg-amber-500/10',
        border: 'border-amber-500/25',
        badgeBg: 'bg-amber-100/90',
        badgeText: 'text-amber-900',
      }
    }

    if (/(?:emotion|c\u1ea3m x\u00fac|t\u00ednh c\u00e1ch)/i.test(name)) {
      return {
        icon: Sparkles,
        color: '#9333ea',
        bg: 'bg-purple-500/10',
        border: 'border-purple-500/25',
        badgeBg: 'bg-purple-100/90',
        badgeText: 'text-purple-900',
      }
    }

    if (/(?:clothing|trang ph\u1ee5c|th\u1eddi trang)/i.test(name)) {
      return {
        icon: Shirt,
        color: '#4f46e5',
        bg: 'bg-indigo-500/10',
        border: 'border-indigo-500/25',
        badgeBg: 'bg-indigo-100/90',
        badgeText: 'text-indigo-900',
      }
    }

    const palettes = [
      {
        icon: MessageSquare,
        color: '#059669',
        bg: 'bg-emerald-500/10',
        border: 'border-emerald-500/25',
        badgeBg: 'bg-emerald-100/90',
        badgeText: 'text-emerald-900',
      },
      {
        icon: Clock,
        color: '#0284c7',
        bg: 'bg-sky-500/10',
        border: 'border-sky-500/25',
        badgeBg: 'bg-sky-100/90',
        badgeText: 'text-sky-900',
      },
      {
        icon: Heart,
        color: '#e11d48',
        bg: 'bg-rose-500/10',
        border: 'border-rose-500/25',
        badgeBg: 'bg-rose-100/90',
        badgeText: 'text-rose-900',
      },
      {
        icon: User,
        color: '#d97706',
        bg: 'bg-amber-500/10',
        border: 'border-amber-500/25',
        badgeBg: 'bg-amber-100/90',
        badgeText: 'text-amber-900',
      },
      {
        icon: Sparkles,
        color: '#9333ea',
        bg: 'bg-purple-500/10',
        border: 'border-purple-500/25',
        badgeBg: 'bg-purple-100/90',
        badgeText: 'text-purple-900',
      },
      {
        icon: Shirt,
        color: '#4f46e5',
        bg: 'bg-indigo-500/10',
        border: 'border-indigo-500/25',
        badgeBg: 'bg-indigo-100/90',
        badgeText: 'text-indigo-900',
      },
    ]

    return palettes[index % palettes.length]
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
        }
      >
        <View className="mb-4">
          <Text className="text-2xl font-black text-textPrimary tracking-tight">{t('vocabulary.flashcardTitle')}</Text>
          <Text className="text-xs text-textTertiary mt-1 leading-5">
            {t('vocabulary.flashcardSubtitle')}
          </Text>
        </View>

        <TouchableOpacity
          className="flex-row items-center bg-surface rounded-2xl px-3.5 py-3 border border-slate-100 shadow-xs mb-4"
          onPress={() => router.push('/vocabulary/lookup')}
          activeOpacity={0.85}
        >
          <Search size={16} color={theme.colors.textTertiary} style={{ marginRight: 10 }} />
          <Text className="flex-1 text-xs text-textTertiary">
            {t('vocabulary.searchPlaceholder')}
          </Text>
          <View className="bg-primarySoft px-2.5 py-1 rounded-xl border border-primary/20">
            <Text className="text-[10px] font-black text-primary">{t('vocabulary.lookupButton')}</Text>
          </View>
        </TouchableOpacity>

        <View className="flex-row gap-2.5 mb-5">
          <TouchableOpacity
            className="flex-1 bg-surface rounded-2xl py-3 px-1 items-center border border-slate-100 shadow-xs"
            onPress={() => router.push('/vocabulary/notebook')}
            activeOpacity={0.8}
          >
            <View className="w-11 h-11 rounded-2xl items-center justify-center mb-1.5 bg-primary/10 border border-primary/20">
              <Bookmark size={20} color={theme.colors.primary} />
            </View>
            <Text className="text-xs font-black text-textPrimary">{t('vocabulary.notebook')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 bg-surface rounded-2xl py-3 px-1 items-center border border-slate-100 shadow-xs"
            onPress={() => router.push('/vocabulary/lookup')}
            activeOpacity={0.8}
          >
            <View className="w-11 h-11 rounded-2xl items-center justify-center mb-1.5 bg-amber-500/10 border border-amber-500/20">
              <BookA size={20} color="#d97706" />
            </View>
            <Text className="text-xs font-black text-textPrimary">{t('vocabulary.dictionary')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 bg-surface rounded-2xl py-3 px-1 items-center border border-slate-100 shadow-xs"
            onPress={() => router.push('/vocabulary/topics')}
            activeOpacity={0.8}
          >
            <View className="w-11 h-11 rounded-2xl items-center justify-center mb-1.5 bg-sky-500/10 border border-sky-500/20">
              <FolderOpen size={20} color="#0284c7" />
            </View>
            <Text className="text-xs font-black text-textPrimary">{t('vocabulary.topics')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 bg-surface rounded-2xl py-3 px-1 items-center border border-slate-100 shadow-xs"
            onPress={() => router.push('/vocabulary/ipa')}
            activeOpacity={0.8}
          >
            <View className="w-11 h-11 rounded-2xl items-center justify-center mb-1.5 bg-purple-500/10 border border-purple-500/20">
              <Sparkles size={20} color="#9333ea" />
            </View>
            <Text className="text-xs font-black text-textPrimary">{t('vocabulary.ipaChart')}</Text>
          </TouchableOpacity>
        </View>

        <VocabularyDailyGoalCard
          onOpenWrongWords={() => router.push('/vocabulary/wrong-words')}
          onOpenNotebook={() => router.push('/vocabulary/notebook')}
        />

        <View className="relative overflow-hidden rounded-3xl bg-[#18181b] p-5 shadow-sm border border-zinc-700/60 mb-6">
          <View className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-amber-500/15 pointer-events-none" />
          <View className="absolute -left-8 -bottom-8 w-28 h-28 rounded-full bg-orange-600/10 pointer-events-none" />

          <View className="flex-row items-center justify-between mb-2">
            <View className="bg-amber-500/20 px-2.5 py-1 rounded-xl border border-amber-500/30 flex-row items-center gap-1.5">
              <Flame size={13} color="#f59e0b" />
              <Text className="text-[10px] font-black text-amber-400 tracking-wider uppercase">
                {t('vocabulary.srsReviewToday')}
              </Text>
            </View>
            <View className="bg-zinc-800/90 px-2 py-0.5 rounded-lg border border-zinc-700">
              <Text className="text-[10px] font-bold text-zinc-300">Spaced Repetition</Text>
            </View>
          </View>

          <Text className="text-lg font-black text-white leading-6 mt-1">
            {t('vocabulary.srsLongTermTitle')}
          </Text>
          <Text className="text-xs text-zinc-400 leading-5 mt-1 mb-4">
            {t('vocabulary.srsLongTermDesc')}
          </Text>

          <TouchableOpacity
            className="bg-streak py-3.5 px-4 rounded-2xl flex-row items-center justify-center gap-2 shadow-xs active:opacity-90"
            activeOpacity={0.88}
            onPress={() => {
              const firstDeckId = decks[0]?._id || decks[0]?.id
              if (decks.length > 0 && firstDeckId) {
                router.push({
                  pathname: '/vocabulary/srs-review',
                  params: { deckId: firstDeckId },
                })
              } else {
                router.push('/vocabulary/topics')
              }
            }}
          >
            <Play size={15} color="#ffffff" fill="#ffffff" />
            <Text className="text-white text-xs font-black tracking-wide">{t('vocabulary.startSrsSession')}</Text>
            <ArrowRight size={14} color="#ffffff" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          className="flex-row items-center justify-between bg-primarySoft/60 p-4 rounded-3xl border border-primary/25 mb-6 shadow-2xs"
          onPress={() =>
            router.push({
              pathname: '/progress',
              params: { tab: 'SKILLS', subTab: 'vocabulary' },
            })
          }
          activeOpacity={0.85}
        >
          <View className="flex-row items-center gap-3.5 flex-1 pr-2">
            <View className="w-12 h-12 rounded-2xl bg-primary items-center justify-center shadow-xs">
              <Brain size={24} color="#ffffff" />
            </View>
            <View className="flex-1">
              <View className="flex-row items-center gap-1.5 mb-0.5">
                <Text className="text-sm font-black text-textPrimary">
                  {t('vocabulary.memoryReportTitle')}
                </Text>
                <View className="bg-primary px-1.5 py-0.5 rounded-md">
                  <Text className="text-[9px] font-black text-white">AI</Text>
                </View>
              </View>
              <Text className="text-[11px] text-textSecondary leading-4">
                {t('vocabulary.memoryReportDesc')}
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={theme.colors.primary} />
        </TouchableOpacity>

        <View className="flex-row justify-between items-center mb-3 px-0.5">
          <View className="flex-row items-center gap-2">
            <View className="w-1.5 h-4 bg-primary rounded-full" />
            <Text className="text-sm font-black text-textPrimary tracking-wide">
              {t('vocabulary.topicsSectionTitle')}
            </Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/vocabulary/topics')}>
            <Text className="text-xs font-bold text-primary">{t('common.viewAll')}</Text>
          </TouchableOpacity>
        </View>

        {topicsLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : topics.length > 0 ? (
          <View className="flex-row flex-wrap justify-between mb-6">
            {topics.slice(0, 6).map((topic, index) => {
              const themeInfo = getTopicTheme(topic, index)
              const IconComp = themeInfo.icon
              const count = topic.lexical_count ?? 0
              const topicName = i18n.language === 'en' ? (topic.name_en || topic.name_vi) : (topic.name_vi || topic.name_en)

              return (
                <TouchableOpacity
                  key={topic._id || topic.id || String(index)}
                  className="w-[48.2%] bg-surface p-3.5 rounded-3xl border border-slate-100 shadow-xs mb-3"
                  onPress={() =>
                    router.push({
                      pathname: '/vocabulary/topic/[topicId]',
                      params: {
                        topicId: topic._id || topic.id || '',
                        title: topicName,
                        name_en: topic.name_en || '',
                        name_vi: topic.name_vi || '',
                        cefr_level: topic.cefr_level || 'A1',
                        description_vi: topic.description_vi || '',
                        lexical_count: String(count),
                      },
                    })
                  }
                  activeOpacity={0.8}
                >
                  <View className="flex-row items-center justify-between mb-2.5">
                    <View
                      className={`w-10 h-10 rounded-2xl ${themeInfo.bg} border ${themeInfo.border} items-center justify-center`}
                    >
                      <IconComp size={20} color={themeInfo.color} />
                    </View>
                    <View className="bg-surfaceSubtle px-2 py-0.5 rounded-lg border border-slate-100">
                      <Text className="text-[10px] font-black text-textTertiary">
                        {topic.cefr_level || 'A1'}
                      </Text>
                    </View>
                  </View>

                  <Text
                    className="text-xs font-black text-textPrimary leading-snug mb-2"
                    numberOfLines={2}
                  >
                    {topicName}
                  </Text>

                  <View className="flex-row items-center justify-between pt-2 border-t border-slate-100">
                    {count > 0 ? (
                      <View className={`px-2 py-0.5 rounded-md ${themeInfo.badgeBg}`}>
                        <Text className={`text-[10px] font-extrabold ${themeInfo.badgeText}`}>
                          {t('vocabulary.wordsUnit', { count })}
                        </Text>
                      </View>
                    ) : (
                      <View className="bg-surfaceSubtle px-2 py-0.5 rounded-md border border-slate-100">
                        <Text className="text-[10px] font-medium text-textTertiary">
                          {t('vocabulary.comingSoon')}
                        </Text>
                      </View>
                    )}
                    <ChevronRight size={13} color={theme.colors.textTertiary} />
                  </View>
                </TouchableOpacity>
              )
            })}
          </View>
        ) : (
          <Text className="text-xs text-textTertiary text-center my-4">{t('vocabulary.noTopics')}</Text>
        )}

        {myEnrolledDecks.length > 0 ? (
          <View className="mb-6">
            <View className="flex-row justify-between items-center mb-2.5 px-0.5">
              <View className="flex-row items-center gap-2">
                <View className="w-1.5 h-4 bg-primary rounded-full" />
                <Text className="text-sm font-black text-textPrimary tracking-wide">
                  {isVi ? 'BỘ THẺ CỦA TÔI' : 'MY DECKS'}
                </Text>
                <View className="bg-primarySoft px-2 py-0.5 rounded-full border border-primary/20">
                  <Text className="text-[10px] font-black text-primary">
                    {filteredMyDecks.length}/{myEnrolledDecks.length}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() =>
                  router.push({
                    pathname: '/vocabulary/public-decks',
                    params: { tab: 'SAVED' },
                  })
                }
              >
                <Text className="text-xs font-bold text-primary">{t('common.viewAll')}</Text>
              </TouchableOpacity>
            </View>

            <DeckSortFilterStrip
              creatorFilter={myDecksCreatorFilter}
              creatorOptions={myDecksCreatorOptions}
              onCreatorFilterChange={setMyDecksCreatorFilter}
              sortOrder={myDecksSortOrder}
              onSortOrderChange={setMyDecksSortOrder}
              isVietnamese={isVi}
            />

            {filteredMyDecks.length > 0 ? (
              <View className="gap-3">
                {filteredMyDecks.slice(0, 4).map((deck, idx) => {
                  const deckId = String(deck._id || deck.id || idx)
                  const isOwner = isDeckOwnedByUser(deck, userId)
                  return (
                    <CommunityDeckCard
                      key={`my-${deckId}`}
                      deck={deck}
                      isEnrolled={true}
                      isOwner={isOwner}
                      isBusy={busyDeckId === deckId}
                      onPress={(id) =>
                        router.push({
                          pathname: '/vocabulary/[deckId]',
                          params: { deckId: id },
                        })
                      }
                      onToggleVisibility={isOwner ? handleToggleVisibility : undefined}
                      onDelete={(targetDeck) => handleDeleteOrUnenrollDeck(targetDeck)}
                    />
                  )
                })}
              </View>
            ) : (
              <View className="bg-surface rounded-2xl p-4 border border-border/80 items-center">
                <Text className="text-xs font-semibold text-textSecondary text-center">
                  {isVi
                    ? 'Không có bộ thẻ nào phù hợp với bộ lọc người tạo đang chọn.'
                    : 'No decks match the selected creator filter.'}
                </Text>
                <TouchableOpacity
                  onPress={() => setMyDecksCreatorFilter('ALL')}
                  activeOpacity={0.8}
                  className="mt-2.5 px-3 py-1.5 rounded-full bg-primarySoft border border-primary/20"
                >
                  <Text className="text-[11px] font-extrabold text-primary">
                    {isVi ? 'Xem tất cả bộ thẻ của tôi' : 'Show all my decks'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ) : null}

        <View className="flex-row justify-between items-center mb-2.5 px-0.5">
          <View className="flex-row items-center gap-2">
            <View className="w-1.5 h-4 bg-primary rounded-full" />
            <Text className="text-sm font-black text-textPrimary tracking-wide">
              {isVi ? 'BỘ THẺ CỘNG ĐỒNG' : 'COMMUNITY DECKS'}
            </Text>
            {communityDecks.length > 0 ? (
              <View className="bg-primarySoft px-2 py-0.5 rounded-full border border-primary/20">
                <Text className="text-[10px] font-black text-primary">
                  {filteredCommunityDecks.length}/{communityDecks.length}
                </Text>
              </View>
            ) : null}
          </View>
          <TouchableOpacity onPress={() => router.push('/vocabulary/public-decks')}>
            <Text className="text-xs font-bold text-primary">{t('common.viewAll')}</Text>
          </TouchableOpacity>
        </View>

        {decksLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 16 }} />
        ) : communityDecks.length > 0 ? (
          <View className="mb-6">
            <DeckSortFilterStrip
              creatorFilter={communityCreatorFilter}
              creatorOptions={communityCreatorOptions}
              onCreatorFilterChange={setCommunityCreatorFilter}
              sortOrder={communitySortOrder}
              onSortOrderChange={setCommunitySortOrder}
              isVietnamese={isVi}
            />

            {filteredCommunityDecks.length > 0 ? (
              <View className="gap-3">
                {filteredCommunityDecks.slice(0, 3).map((deck, idx) => {
                  const deckId = String(deck._id || deck.id || idx)
                  const isOwner = isDeckOwnedByUser(deck, userId)
                  const isEnrolled = enrolledDeckIds.has(deckId)
                  return (
                    <CommunityDeckCard
                      key={deckId}
                      deck={deck}
                      isEnrolled={isEnrolled}
                      isOwner={isOwner}
                      isBusy={busyDeckId === deckId}
                      onPress={(id) =>
                        router.push({
                          pathname: '/vocabulary/[deckId]',
                          params: { deckId: id },
                        })
                      }
                      onSave={handleEnrollDeck}
                      onToggleVisibility={isOwner ? handleToggleVisibility : undefined}
                      onDelete={
                        isOwner ? (targetDeck) => handleDeleteOrUnenrollDeck(targetDeck) : undefined
                      }
                    />
                  )
                })}
              </View>
            ) : (
              <View className="bg-surface rounded-2xl p-4 border border-border/80 items-center">
                <Text className="text-xs font-semibold text-textSecondary text-center">
                  {isVi
                    ? 'Không có bộ thẻ cộng đồng nào khớp bộ lọc hiện tại.'
                    : 'No community decks match the selected filter.'}
                </Text>
                <TouchableOpacity
                  onPress={() => setCommunityCreatorFilter('ALL')}
                  activeOpacity={0.8}
                  className="mt-2.5 px-3 py-1.5 rounded-full bg-primarySoft border border-primary/20"
                >
                  <Text className="text-[11px] font-extrabold text-primary">
                    {isVi ? 'Xem tất cả bộ thẻ cộng đồng' : 'Show all community decks'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ) : (
          <TouchableOpacity
            className="flex-row items-center justify-between bg-surface p-4 rounded-3xl border border-primary/20 mb-6 shadow-xs"
            onPress={() => router.push('/vocabulary/public-decks')}
            activeOpacity={0.85}
          >
            <View className="flex-row items-center gap-3 flex-1 mr-2">
              <View className="w-11 h-11 rounded-2xl bg-primarySoft border border-primary/20 items-center justify-center">
                <Globe size={20} color={theme.colors.primary} />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-black text-textPrimary">
                  {isVi ? 'Khám phá bộ thẻ cộng đồng' : 'Explore Community Decks'}
                </Text>
                <Text className="text-xs text-textSecondary mt-0.5 leading-4">
                  {isVi
                    ? 'Xem các bộ flashcard công khai và bộ thẻ bạn đã lưu'
                    : 'Browse shared learner decks and your saved decks'}
                </Text>
              </View>
            </View>
            <ChevronRight size={16} color={theme.colors.primary} />
          </TouchableOpacity>
        )}

        <View className="flex-row justify-between items-center mb-3 px-0.5">
          <View className="flex-row items-center gap-2">
            <View className="w-1.5 h-4 bg-primary rounded-full" />
            <Text className="text-sm font-black text-textPrimary tracking-wide">
              {t('vocabulary.lessonDecksTitle')}
            </Text>
            {systemDecks.length > 0 ? (
              <View className="bg-primarySoft px-2 py-0.5 rounded-full border border-primary/20">
                <Text className="text-[10px] font-black text-primary">{systemDecks.length}</Text>
              </View>
            ) : null}
          </View>
          <TouchableOpacity onPress={() => router.push('/vocabulary/decks')}>
            <Text className="text-xs font-bold text-primary">{t('common.viewAll')}</Text>
          </TouchableOpacity>
        </View>

        {decksLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : systemDecks.length > 0 ? (
          <View className="gap-3 mb-6">
            {systemDecks.slice(0, 5).map((deck, idx) => {
              const currentDeckId = String(deck._id || deck.id || idx)
              return (
                <SystemDeckCard
                  key={currentDeckId}
                  deck={deck}
                  isEnrolled={enrolledDeckIds.has(currentDeckId)}
                  onPress={(id) =>
                    router.push({
                      pathname: '/vocabulary/[deckId]',
                      params: { deckId: id },
                    })
                  }
                />
              )
            })}
          </View>
        ) : (
          <Text className="text-xs text-textTertiary text-center my-4">{t('vocabulary.noDecks')}</Text>
        )}

        <TouchableOpacity
          className="flex-row items-center bg-surface p-4 rounded-3xl border border-purple-500/25 shadow-xs"
          onPress={() => router.push('/vocabulary/ipa')}
          activeOpacity={0.88}
        >
          <View className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 items-center justify-center mr-3.5">
            <Sparkles size={22} color="#9333ea" />
          </View>
          <View className="flex-1 mr-2">
            <View className="flex-row items-center gap-1.5 mb-0.5">
              <Text className="text-sm font-black text-textPrimary">{t('vocabulary.ipaStandardTitle')}</Text>
              <View className="bg-purple-100 px-1.5 py-0.5 rounded-md">
                <Text className="text-[9px] font-black text-purple-900">{t('vocabulary.ipaSoundsCount')}</Text>
              </View>
            </View>
            <Text className="text-xs text-textSecondary leading-4">
              {t('vocabulary.ipaStandardDesc')}
            </Text>
          </View>
          <View className="w-8 h-8 rounded-xl bg-purple-50 items-center justify-center border border-purple-100">
            <ChevronRight size={16} color="#9333ea" />
          </View>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}
