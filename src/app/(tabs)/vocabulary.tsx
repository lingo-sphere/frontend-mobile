// Màn hình sổ từ vựng, mục tiêu học hàng ngày và các bộ thẻ flashcard SRS trên ứng dụng di động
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
  Play,
  Brain,
  Globe,
} from 'lucide-react-native'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import {
  usePublicDecksQuery,
  useMyEnrollmentsQuery,
} from '@/features/vocabulary/hooks/use.vocabulary.query'
import { useDeckManagementActions } from '@/features/vocabulary/hooks/use.deck.management.actions'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useTheme } from '@/contexts/theme.context'
import { theme } from '@/styles/theme'
import { CommunityDeckCard } from '@/features/vocabulary/components/community.deck.card'
import { SystemDeckCard } from '@/features/vocabulary/components/system.deck.card'
import { buildDistinctDeckVisualMap } from '@/features/vocabulary/utils/deck.visual.utils'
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
  const { isDark } = useTheme()
  const isVi = i18n.language !== 'en'
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const userId = user?.user_id

  const { data: decks = [], isLoading: decksLoading, refetch: refetchDecks } = usePublicDecksQuery()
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
  const previewSystemDecks = useMemo(() => systemDecks.slice(0, 6), [systemDecks])
  const previewVisualMap = useMemo(
    () => buildDistinctDeckVisualMap(previewSystemDecks, isDark),
    [previewSystemDecks, isDark],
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
      userId ? refetchEnrollments() : Promise.resolve(),
      queryClient.invalidateQueries({ queryKey: ['vocabulary'] }),
    ])
    setRefreshing(false)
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
          className="flex-row items-center bg-surface rounded-2xl px-3.5 py-3 border border-border shadow-xs mb-4"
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
            className="flex-1 bg-surface rounded-2xl py-3 px-1 items-center border border-border shadow-xs"
            onPress={() => router.push('/vocabulary/notebook')}
            activeOpacity={0.8}
          >
            <View className="w-11 h-11 rounded-2xl items-center justify-center mb-1.5 bg-primary/10 border border-primary/20">
              <Bookmark size={20} color={theme.colors.primary} />
            </View>
            <Text className="text-xs font-black text-textPrimary">{t('vocabulary.notebook')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 bg-surface rounded-2xl py-3 px-1 items-center border border-border shadow-xs"
            onPress={() => router.push('/vocabulary/lookup')}
            activeOpacity={0.8}
          >
            <View className="w-11 h-11 rounded-2xl items-center justify-center mb-1.5 bg-amber-500/10 border border-amber-500/20">
              <BookA size={20} color="#d97706" />
            </View>
            <Text className="text-xs font-black text-textPrimary">{t('vocabulary.dictionary')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 bg-surface rounded-2xl py-3 px-1 items-center border border-border shadow-xs"
            onPress={() => router.push('/vocabulary/topics')}
            activeOpacity={0.8}
          >
            <View className="w-11 h-11 rounded-2xl items-center justify-center mb-1.5 bg-sky-500/10 border border-sky-500/20">
              <FolderOpen size={20} color="#0284c7" />
            </View>
            <Text className="text-xs font-black text-textPrimary">{t('vocabulary.topics')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 bg-surface rounded-2xl py-3 px-1 items-center border border-border shadow-xs"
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
          <View className="flex-row flex-wrap justify-between mb-6">
            {previewSystemDecks.map((deck, idx) => {
              const currentDeckId = String(deck._id || deck.id || idx)
              return (
                <View key={currentDeckId} className="w-[48.3%] mb-3">
                  <SystemDeckCard
                    deck={deck}
                    variant="grid"
                    isEnrolled={enrolledDeckIds.has(currentDeckId)}
                    visual={previewVisualMap.get(currentDeckId)}
                    onPress={(id) =>
                      router.push({
                        pathname: '/vocabulary/[deckId]',
                        params: { deckId: id },
                      })
                    }
                  />
                </View>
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
