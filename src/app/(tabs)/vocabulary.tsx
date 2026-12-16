// Màn hình Từ vựng tinh gọn kiểu Tactile Soft Craft: 1 khối Hero SRS hợp nhất, dải tiện ích phẳng và ưu tiên Bộ thẻ của tôi
import { useCallback, useMemo, useState } from 'react'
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
  AlertTriangle,
  AudioLines,
  ChevronRight,
  Bookmark,
  FolderOpen,
  Search,
  Globe,
  Crown,
} from 'lucide-react-native'
import { useRouter, useFocusEffect } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  usePublicDecksQuery,
  useMyEnrollmentsQuery,
  useFreeDeckLimitsQuery,
} from '@/features/vocabulary/hooks/use.vocabulary.query'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { useDeckManagementActions } from '@/features/vocabulary/hooks/use.deck.management.actions'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useTheme } from '@/contexts/theme.context'
import { CommunityDeckCard } from '@/features/vocabulary/components/community.deck.card'
import { SystemDeckCard } from '@/features/vocabulary/components/system.deck.card'
import { buildDistinctDeckVisualMap } from '@/features/vocabulary/utils/deck.visual.utils'
import { VocabularyDailyGoalCard } from '@/features/vocabulary/components/vocabulary.daily.goal.card'
import { DeckSortFilterStrip } from '@/features/vocabulary/components/deck.sort.filter.strip'
import {
  filterAndSortCommunityDecks,
  filterAndSortMyDecks,
  FREE_MAX_OWNED_DECKS,
  FREE_MAX_SAVED_DECKS,
  isDeckOwnedByUser,
  isVocabularyVipUser,
  type CommunityDeckCreatorFilter,
  type DeckDateSortOrder,
  type MyDeckCreatorFilter,
} from '@/features/vocabulary/utils/deck.filter.utils'
import { useFloatingActionsStore } from '@/stores/floating.actions.store'

export default function VocabularyScreen() {
  const router = useRouter()
  const { t, i18n } = useTranslation()
  const { colors, isDark } = useTheme()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const userId = user?.user_id
  const isVipUser = isVocabularyVipUser(user)

  const { data: decks = [], isLoading: decksLoading, refetch: refetchDecks } = usePublicDecksQuery()
  const { data: myEnrolledDecks = [], refetch: refetchEnrollments } = useMyEnrollmentsQuery(
    Boolean(userId),
  )
  const { data: freeDeckLimits } = useFreeDeckLimitsQuery()
  const ownedDecksLimit = freeDeckLimits?.free_owned_decks_limit ?? FREE_MAX_OWNED_DECKS
  const savedDecksLimit = freeDeckLimits?.free_saved_decks_limit ?? FREE_MAX_SAVED_DECKS

  const { data: wrongWordsRes } = useQuery({
    queryKey: ['vocabulary', 'wrong-words', 'summary', userId],
    enabled: Boolean(userId),
    queryFn: () => vocabularyService.getWrongWords({ status: 'ACTIVE', page: 1, limit: 1 }),
    staleTime: 30 * 1000,
  })
  const { data: savedWordsRes, refetch: refetchSavedWords } = useQuery({
    queryKey: ['vocabulary', 'saved', 'summary', userId],
    enabled: Boolean(userId),
    queryFn: () => vocabularyService.getSavedVocabulary({ page: 1, limit: 1 }),
    staleTime: 15 * 1000,
  })
  const wrongWordsCount = wrongWordsRes?.pagination?.total ?? 0
  const savedWordsCount = savedWordsRes?.pagination?.total ?? 0

  useFocusEffect(
    useCallback(() => {
      if (userId) {
        void refetchSavedWords()
      }
    }, [userId, refetchSavedWords]),
  )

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

  const ownedDecksCount = useMemo(
    () => myEnrolledDecks.filter((d) => isDeckOwnedByUser(d, userId)).length,
    [myEnrolledDecks, userId],
  )
  const savedDecksCount = useMemo(
    () => Math.max(0, myEnrolledDecks.length - ownedDecksCount),
    [myEnrolledDecks.length, ownedDecksCount],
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

  const quickTools = [
    {
      key: 'notebook',
      label: t('vocabulary.notebook'),
      icon: Bookmark,
      tint: colors.primary,
      count: savedWordsCount,
      badgeBg: colors.primary,
      route: '/vocabulary/notebook',
    },
    {
      key: 'wrong',
      label: isVi ? 'Từ hay sai' : 'Weak',
      icon: AlertTriangle,
      tint: '#D97706',
      count: wrongWordsCount,
      badgeBg: '#D97706',
      route: '/vocabulary/wrong-words',
    },
    {
      key: 'topics',
      label: t('vocabulary.topics'),
      icon: FolderOpen,
      tint: '#0284C7',
      count: 0,
      badgeBg: '#0284C7',
      route: '/vocabulary/topics',
    },
    {
      key: 'ipa',
      label: t('vocabulary.ipaChart'),
      icon: AudioLines,
      tint: '#7C3AED',
      count: 0,
      badgeBg: '#7C3AED',
      route: '/vocabulary/ipa',
    },
  ] as const

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 12, paddingBottom: 30 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        <View
          style={{
            height: 42,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 12,
          }}
        >
          <Text
            style={{
              fontSize: 22,
              fontWeight: '900',
              color: colors.textPrimary,
              letterSpacing: -0.4,
            }}
          >
            {t('vocabulary.flashcardTitle')}
          </Text>
          <TouchableOpacity
            onPress={() => router.push({ pathname: '/progress', params: { tab: 'VOCABULARY' } })}
            activeOpacity={0.7}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.primary }}>
              {isVi ? 'Báo cáo' : 'Report'}
            </Text>
            <ChevronRight size={14} color={colors.primary} strokeWidth={2.2} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={() => router.push('/vocabulary/lookup')}
          activeOpacity={0.82}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            height: 42,
            backgroundColor: colors.surface,
            borderRadius: 14,
            borderCurve: 'continuous',
            paddingHorizontal: 12,
            borderWidth: 1,
            borderColor: isDark ? colors.border : '#E2E8F0',
            marginBottom: 14,
          }}
        >
          <Search size={16} color={colors.textTertiary} strokeWidth={2} style={{ marginRight: 8 }} />
          <Text style={{ flex: 1, fontSize: 13, color: colors.textTertiary }} numberOfLines={1}>
            {t('vocabulary.searchPlaceholder')}
          </Text>
        </TouchableOpacity>

        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
          {quickTools.map((tool) => {
            const Icon = tool.icon
            return (
              <TouchableOpacity
                key={tool.key}
                onPress={() => router.push(tool.route as never)}
                activeOpacity={0.78}
                style={{
                  flex: 1,
                  backgroundColor: colors.surface,
                  borderRadius: 14,
                  borderCurve: 'continuous',
                  paddingVertical: 11,
                  paddingHorizontal: 4,
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: isDark ? colors.border : '#E6EAF2',
                  position: 'relative',
                }}
              >
                <Icon size={18} color={tool.tint} strokeWidth={2} />
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '700',
                    color: colors.textPrimary,
                    marginTop: 5,
                  }}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.82}
                >
                  {tool.label}
                </Text>
                {tool.count > 0 ? (
                  <View
                    style={{
                      position: 'absolute',
                      top: 6,
                      right: 6,
                      minWidth: 16,
                      height: 16,
                      paddingHorizontal: 4,
                      borderRadius: 8,
                      backgroundColor: tool.badgeBg,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 9,
                        fontWeight: '800',
                        color: '#ffffff',
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {tool.count > 99 ? '99+' : tool.count}
                    </Text>
                  </View>
                ) : null}
              </TouchableOpacity>
            )
          })}
        </View>

        <VocabularyDailyGoalCard />

        {myEnrolledDecks.length > 0 ? (
          <View style={{ marginBottom: 24 }}>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 10,
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: '800',
                  color: colors.textPrimary,
                  letterSpacing: -0.25,
                }}
              >
                {isVi ? 'Bộ thẻ của tôi' : 'My Decks'}{' '}
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '600',
                    color: colors.textTertiary,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  ({filteredMyDecks.length}/{myEnrolledDecks.length})
                </Text>
              </Text>
              <TouchableOpacity
                onPress={() =>
                  router.push({
                    pathname: '/vocabulary/public-decks',
                    params: { tab: 'SAVED' },
                  })
                }
              >
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.primary }}>
                  {t('common.viewAll')}
                </Text>
              </TouchableOpacity>
            </View>

            {!isVipUser && userId ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: isDark ? colors.border : '#E6EAF2',
                  borderRadius: 14,
                  borderCurve: 'continuous',
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                  marginBottom: 10,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <View
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor:
                          ownedDecksCount >= ownedDecksLimit ? '#E11D48' : colors.primary,
                      }}
                    />
                    <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>
                      {isVi ? 'Tự tạo' : 'Created'}
                    </Text>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '800',
                        color: ownedDecksCount >= ownedDecksLimit ? '#E11D48' : colors.textPrimary,
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {ownedDecksCount}/{ownedDecksLimit}
                    </Text>
                  </View>

                  <View style={{ width: 1, height: 12, backgroundColor: colors.border }} />

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <View
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor:
                          savedDecksCount >= savedDecksLimit ? '#E11D48' : '#10B981',
                      }}
                    />
                    <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>
                      {isVi ? 'Đã lưu' : 'Saved'}
                    </Text>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '800',
                        color: savedDecksCount >= savedDecksLimit ? '#E11D48' : colors.textPrimary,
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {savedDecksCount}/{savedDecksLimit}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={() => router.push('/upgrade')}
                  activeOpacity={0.82}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    backgroundColor: isDark ? 'rgba(245, 158, 11, 0.2)' : '#18181B',
                    paddingHorizontal: 9,
                    paddingVertical: 5,
                    borderRadius: 9,
                    flexShrink: 0,
                  }}
                >
                  <Crown size={11} color="#FBBF24" strokeWidth={2.3} />
                  <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#FDE68A' }}>
                    {isVi ? 'Mở khóa VIP' : 'Go VIP'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}

            <DeckSortFilterStrip
              creatorFilter={myDecksCreatorFilter}
              creatorOptions={myDecksCreatorOptions}
              onCreatorFilterChange={setMyDecksCreatorFilter}
              sortOrder={myDecksSortOrder}
              onSortOrderChange={setMyDecksSortOrder}
              isVietnamese={isVi}
            />

            {filteredMyDecks.length > 0 ? (
              <View style={{ gap: 10 }}>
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
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 16,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: 12.5, fontWeight: '600', color: colors.textSecondary, textAlign: 'center' }}>
                  {isVi
                    ? 'Không có bộ thẻ nào khớp bộ lọc đang chọn.'
                    : 'No decks match the selected filter.'}
                </Text>
                <TouchableOpacity
                  onPress={() => setMyDecksCreatorFilter('ALL')}
                  activeOpacity={0.8}
                  style={{ marginTop: 8 }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary }}>
                    {isVi ? 'Xem tất cả bộ thẻ của tôi' : 'Show all my decks'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ) : null}

        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 10,
          }}
        >
          <Text
            style={{
              fontSize: 16,
              fontWeight: '800',
              color: colors.textPrimary,
              letterSpacing: -0.25,
            }}
          >
            {isVi ? 'Bộ thẻ cộng đồng' : 'Community Decks'}{' '}
            {communityDecks.length > 0 ? (
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '600',
                  color: colors.textTertiary,
                  fontVariant: ['tabular-nums'],
                }}
              >
                ({filteredCommunityDecks.length}/{communityDecks.length})
              </Text>
            ) : null}
          </Text>
          <TouchableOpacity onPress={() => router.push('/vocabulary/public-decks')}>
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.primary }}>
              {t('common.viewAll')}
            </Text>
          </TouchableOpacity>
        </View>

        {decksLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginVertical: 16 }} />
        ) : communityDecks.length > 0 ? (
          <View style={{ marginBottom: 24 }}>
            <DeckSortFilterStrip
              creatorFilter={communityCreatorFilter}
              creatorOptions={communityCreatorOptions}
              onCreatorFilterChange={setCommunityCreatorFilter}
              sortOrder={communitySortOrder}
              onSortOrderChange={setCommunitySortOrder}
              isVietnamese={isVi}
            />

            {filteredCommunityDecks.length > 0 ? (
              <View style={{ gap: 10 }}>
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
                        isOwner || isEnrolled
                          ? (targetDeck) => handleDeleteOrUnenrollDeck(targetDeck)
                          : undefined
                      }
                    />
                  )
                })}
              </View>
            ) : (
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 16,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: 12.5, fontWeight: '600', color: colors.textSecondary, textAlign: 'center' }}>
                  {isVi
                    ? 'Không có bộ thẻ cộng đồng nào khớp bộ lọc.'
                    : 'No community decks match the filter.'}
                </Text>
                <TouchableOpacity
                  onPress={() => setCommunityCreatorFilter('ALL')}
                  activeOpacity={0.8}
                  style={{ marginTop: 8 }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary }}>
                    {isVi ? 'Xem tất cả' : 'Show all'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ) : (
          <TouchableOpacity
            onPress={() => router.push('/vocabulary/public-decks')}
            activeOpacity={0.82}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: colors.surface,
              padding: 14,
              borderRadius: 18,
              borderCurve: 'continuous',
              borderWidth: 1,
              borderColor: isDark ? colors.border : '#E6EAF2',
              marginBottom: 24,
              gap: 12,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 }}>
              <Globe size={20} color={colors.primary} strokeWidth={1.9} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: colors.textPrimary }}>
                  {isVi ? 'Khám phá bộ thẻ cộng đồng' : 'Explore Community Decks'}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 1 }}>
                  {isVi
                    ? 'Xem các bộ flashcard do học viên chia sẻ'
                    : 'Browse shared learner decks'}
                </Text>
              </View>
            </View>
            <ChevronRight size={16} color={colors.textTertiary} />
          </TouchableOpacity>
        )}

        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 10,
          }}
        >
          <Text
            style={{
              fontSize: 16,
              fontWeight: '800',
              color: colors.textPrimary,
              letterSpacing: -0.25,
            }}
          >
            {isVi ? 'Bộ thẻ hệ thống' : 'System Decks'}{' '}
            {systemDecks.length > 0 ? (
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '600',
                  color: colors.textTertiary,
                  fontVariant: ['tabular-nums'],
                }}
              >
                ({systemDecks.length})
              </Text>
            ) : null}
          </Text>
          <TouchableOpacity onPress={() => router.push('/vocabulary/decks')}>
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.primary }}>
              {t('common.viewAll')}
            </Text>
          </TouchableOpacity>
        </View>

        {decksLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />
        ) : systemDecks.length > 0 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
            {previewSystemDecks.map((deck, idx) => {
              const currentDeckId = String(deck._id || deck.id || idx)
              return (
                <View key={currentDeckId} style={{ width: '48.3%' }}>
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
          <Text style={{ fontSize: 12.5, color: colors.textTertiary, textAlign: 'center', marginVertical: 16 }}>
            {t('vocabulary.noDecks')}
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
