// Màn hình Bộ thẻ cộng đồng & Bộ thẻ đã lưu hỗ trợ đổi Công khai/Riêng tư, xóa/hủy lưu, lọc người tạo và sắp xếp ngày tạo trên di động
import { useCallback, useMemo, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter, useLocalSearchParams } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, Globe, Search, X, Bookmark, Sparkles } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  usePublicDecksQuery,
  useMyEnrollmentsQuery,
} from '@/features/vocabulary/hooks/use.vocabulary.query'
import { useDeckManagementActions } from '@/features/vocabulary/hooks/use.deck.management.actions'
import {
  filterAndSortCommunityDecks,
  filterAndSortMyDecks,
  isDeckOwnedByUser,
  type CommunityDeckCreatorFilter,
  type DeckDateSortOrder,
  type MyDeckCreatorFilter,
} from '@/features/vocabulary/utils/deck.filter.utils'
import { CommunityDeckCard } from '@/features/vocabulary/components/community.deck.card'
import { DeckSortFilterStrip } from '@/features/vocabulary/components/deck.sort.filter.strip'

type DeckTab = 'COMMUNITY' | 'SAVED'

export default function PublicDecksScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ tab?: string }>()
  const { i18n } = useTranslation()
  const { colors } = useTheme()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')

  const user = useAuthStore((state) => state.user)
  const userId = user?.user_id

  const [activeTab, setActiveTab] = useState<DeckTab>(
    params.tab === 'SAVED' ? 'SAVED' : 'COMMUNITY',
  )
  const [searchQuery, setSearchQuery] = useState('')
  const [communityCreatorFilter, setCommunityCreatorFilter] =
    useState<CommunityDeckCreatorFilter>('ALL')
  const [communitySortOrder, setCommunitySortOrder] = useState<DeckDateSortOrder>('NEWEST')
  const [savedCreatorFilter, setSavedCreatorFilter] = useState<MyDeckCreatorFilter>('ALL')
  const [savedSortOrder, setSavedSortOrder] = useState<DeckDateSortOrder>('NEWEST')
  const [refreshing, setRefreshing] = useState(false)

  const {
    data: publicDecks = [],
    isLoading: loadingPublic,
    refetch: refetchPublic,
  } = usePublicDecksQuery()
  const {
    data: myEnrolledDecks = [],
    isLoading: loadingEnrolled,
    refetch: refetchEnrolled,
  } = useMyEnrollmentsQuery(Boolean(userId))

  const {
    busyDeckId,
    handleToggleVisibility,
    handleDeleteOrUnenrollDeck,
    handleEnrollDeck,
  } = useDeckManagementActions()

  const enrolledDeckIds = useMemo(
    () => new Set(myEnrolledDecks.map((d) => String(d._id || d.id || '')).filter(Boolean)),
    [myEnrolledDecks],
  )

  const communityDecks = useMemo(
    () => publicDecks.filter((d) => d.creator_type === 'USER'),
    [publicDecks],
  )

  const communityCreatorOptions = useMemo(() => {
    const mineCount = communityDecks.filter((d) => isDeckOwnedByUser(d, userId)).length
    return [
      { value: 'ALL' as const, label: isVi ? 'Tất cả' : 'All', count: communityDecks.length },
      { value: 'MINE' as const, label: isVi ? 'Tôi tạo' : 'By me', count: mineCount },
      {
        value: 'OTHERS' as const,
        label: isVi ? 'Học viên khác' : 'Others',
        count: communityDecks.length - mineCount,
      },
    ]
  }, [communityDecks, userId, isVi])

  const savedCreatorOptions = useMemo(() => {
    const mineCount = myEnrolledDecks.filter((d) => isDeckOwnedByUser(d, userId)).length
    const systemCount = myEnrolledDecks.filter((d) => d.creator_type === 'SYSTEM').length
    const communityCount = myEnrolledDecks.filter(
      (d) =>
        !isDeckOwnedByUser(d, userId) &&
        (d.creator_type === 'USER' || d.creator_type === 'COMMUNITY_ORPHAN'),
    ).length

    return [
      { value: 'ALL' as const, label: isVi ? 'Tất cả' : 'All', count: myEnrolledDecks.length },
      { value: 'MINE' as const, label: isVi ? 'Tôi tạo' : 'By me', count: mineCount },
      { value: 'COMMUNITY' as const, label: isVi ? 'Cộng đồng' : 'Community', count: communityCount },
      { value: 'SYSTEM' as const, label: isVi ? 'Hệ thống' : 'System', count: systemCount },
    ]
  }, [myEnrolledDecks, userId, isVi])

  const visibleDecks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const baseList =
      activeTab === 'COMMUNITY'
        ? filterAndSortCommunityDecks(communityDecks, {
            creatorFilter: communityCreatorFilter,
            sortOrder: communitySortOrder,
            currentUserId: userId,
          })
        : filterAndSortMyDecks(myEnrolledDecks, {
            creatorFilter: savedCreatorFilter,
            sortOrder: savedSortOrder,
            currentUserId: userId,
          })

    if (!q) return baseList
    return baseList.filter((deck) => {
      const name = (deck.name || '').toLowerCase()
      const nameVi = (deck.name_vi || '').toLowerCase()
      const desc = (deck.description || '').toLowerCase()
      const descVi = (deck.description_vi || '').toLowerCase()
      const author = (deck.creator_name || '').toLowerCase()
      return (
        name.includes(q) ||
        nameVi.includes(q) ||
        desc.includes(q) ||
        descVi.includes(q) ||
        author.includes(q)
      )
    })
  }, [
    activeTab,
    communityDecks,
    communityCreatorFilter,
    communitySortOrder,
    myEnrolledDecks,
    savedCreatorFilter,
    savedSortOrder,
    searchQuery,
    userId,
  ])

  const handleRefresh = useCallback(async () => {
    try {
      setRefreshing(true)
      await Promise.all([
        refetchPublic(),
        userId ? refetchEnrolled() : Promise.resolve(),
      ])
    } finally {
      setRefreshing(false)
    }
  }, [refetchPublic, userId, refetchEnrolled])

  const handleOpenDeck = (deckId: string) => {
    if (!deckId) return
    router.push({
      pathname: '/vocabulary/[deckId]',
      params: { deckId },
    })
  }

  const isLoading = activeTab === 'COMMUNITY' ? loadingPublic : loadingEnrolled

  return (
    <SafeAreaView
      className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'}
      edges={['top']}
    >
      <View className="flex-row items-center justify-between px-4 py-3 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-full bg-surfaceSubtle items-center justify-center border border-border/70"
          activeOpacity={0.75}
        >
          <ChevronLeft size={20} color={theme.colors.textPrimary} strokeWidth={2.2} />
        </TouchableOpacity>

        <View className="flex-1 items-center mx-2">
          <Text className="text-[15px] font-black text-textPrimary tracking-tight">
            {activeTab === 'SAVED'
              ? isVi
                ? 'Bộ thẻ của tôi'
                : 'My Vocabulary Decks'
              : isVi
                ? 'Bộ thẻ cộng đồng'
                : 'Community Decks'}
          </Text>
          <Text className="text-[11px] font-medium text-textSecondary mt-0.5">
            {activeTab === 'SAVED'
              ? isVi
                ? 'Quản lý quyền riêng tư & các bộ thẻ đã lưu'
                : 'Manage privacy & your saved decks'
              : isVi
                ? 'Chia sẻ từ cộng đồng học viên LingoSphere'
                : 'Shared by LingoSphere learners'}
          </Text>
        </View>

        <View className="w-9 h-9 rounded-full bg-primarySoft items-center justify-center border border-primary/20">
          {activeTab === 'SAVED' ? (
            <Bookmark size={17} color={theme.colors.primary} />
          ) : (
            <Globe size={17} color={theme.colors.primary} />
          )}
        </View>
      </View>

      <View className="flex-1 bg-background">
      <View className="px-4 pt-4 pb-1">
        <View className="flex-row bg-surface p-1 rounded-2xl border border-border/80 mb-3">
          <TouchableOpacity
            onPress={() => setActiveTab('COMMUNITY')}
            activeOpacity={0.8}
            className={`flex-1 py-2.5 rounded-xl flex-row items-center justify-center gap-1.5 ${
              activeTab === 'COMMUNITY' ? 'bg-primary' : ''
            }`}
          >
            <Globe size={14} color={activeTab === 'COMMUNITY' ? '#ffffff' : theme.colors.textSecondary} />
            <Text
              className={`text-xs font-extrabold ${
                activeTab === 'COMMUNITY' ? 'text-white' : 'text-textSecondary'
              }`}
            >
              {isVi ? `Cộng đồng (${communityDecks.length})` : `Community (${communityDecks.length})`}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('SAVED')}
            activeOpacity={0.8}
            className={`flex-1 py-2.5 rounded-xl flex-row items-center justify-center gap-1.5 ${
              activeTab === 'SAVED' ? 'bg-primary' : ''
            }`}
          >
            <Bookmark size={14} color={activeTab === 'SAVED' ? '#ffffff' : theme.colors.textSecondary} />
            <Text
              className={`text-xs font-extrabold ${
                activeTab === 'SAVED' ? 'text-white' : 'text-textSecondary'
              }`}
            >
              {isVi ? `Bộ thẻ của tôi (${myEnrolledDecks.length})` : `My Decks (${myEnrolledDecks.length})`}
            </Text>
          </TouchableOpacity>
        </View>

        <View className="flex-row items-center bg-surface rounded-2xl px-3.5 h-11 border border-border/80 mb-3">
          <Search size={16} color={theme.colors.textTertiary} />
          <TextInput
            className="flex-1 text-xs text-textPrimary font-medium ml-2"
            placeholder={
              isVi ? 'Tìm bộ thẻ theo tên, mô tả hoặc tác giả...' : 'Search by deck title or author...'
            }
            placeholderTextColor={theme.colors.textDisabled}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <X size={16} color={theme.colors.textTertiary} />
            </TouchableOpacity>
          ) : null}
        </View>

        {activeTab === 'COMMUNITY' ? (
          <DeckSortFilterStrip
            creatorFilter={communityCreatorFilter}
            creatorOptions={communityCreatorOptions}
            onCreatorFilterChange={setCommunityCreatorFilter}
            sortOrder={communitySortOrder}
            onSortOrderChange={setCommunitySortOrder}
            isVietnamese={isVi}
          />
        ) : (
          <DeckSortFilterStrip
            creatorFilter={savedCreatorFilter}
            creatorOptions={savedCreatorOptions}
            onCreatorFilterChange={setSavedCreatorFilter}
            sortOrder={savedSortOrder}
            onSortOrderChange={setSavedSortOrder}
            isVietnamese={isVi}
          />
        )}
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-xs font-semibold text-textSecondary">
            {isVi ? 'Đang tải danh sách bộ thẻ...' : 'Loading decks...'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={visibleDecks}
          keyExtractor={(item, idx) => String(item._id || item.id || idx)}
          contentContainerClassName="px-4 pt-1 pb-12 gap-3"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          renderItem={({ item }) => {
            const deckId = String(item._id || item.id || '')
            const isOwner = Boolean(userId && item.creator_id && String(item.creator_id) === userId)
            const isEnrolled = enrolledDeckIds.has(deckId)

            return (
              <CommunityDeckCard
                deck={item}
                isEnrolled={isEnrolled}
                isOwner={isOwner}
                isBusy={busyDeckId === deckId}
                onPress={handleOpenDeck}
                onSave={activeTab === 'COMMUNITY' ? handleEnrollDeck : undefined}
                onToggleVisibility={isOwner ? handleToggleVisibility : undefined}
                onDelete={
                  activeTab === 'SAVED' || isOwner || isEnrolled
                    ? (deck) => handleDeleteOrUnenrollDeck(deck)
                    : undefined
                }
              />
            )
          }}
          ListEmptyComponent={
            <View className="mt-8 p-8 items-center justify-center bg-surface rounded-3xl border border-border/80">
              <View className="w-14 h-14 rounded-2xl bg-primarySoft items-center justify-center mb-3 border border-primary/20">
                <Sparkles size={24} color={theme.colors.primary} />
              </View>
              <Text className="text-sm font-black text-textPrimary text-center">
                {activeTab === 'COMMUNITY'
                  ? isVi
                    ? 'Chưa có bộ thẻ cộng đồng phù hợp'
                    : 'No community decks found'
                  : isVi
                    ? 'Không có bộ thẻ phù hợp'
                    : 'No matching decks found'}
              </Text>
              <Text className="text-xs text-textSecondary text-center mt-1.5 leading-5">
                {activeTab === 'COMMUNITY'
                  ? isVi
                    ? 'Khi học viên công khai bộ từ vựng từ Sổ tay, bộ thẻ sẽ xuất hiện tại đây.'
                    : 'Decks published by learners will appear here.'
                  : isVi
                    ? 'Thử đổi bộ lọc người tạo hoặc lưu thêm bộ thẻ từ cộng đồng.'
                    : 'Try another creator filter or save decks from the community.'}
              </Text>
            </View>
          }
        />
      )}
      </View>
    </SafeAreaView>
  )
}
