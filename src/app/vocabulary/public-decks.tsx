// Màn hình khám phá Bộ thẻ cộng đồng (User Public Decks) và bộ thẻ đã lưu của học viên trên ứng dụng di động
import { useMemo, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter, useLocalSearchParams } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, Globe, Search, X, Bookmark, Sparkles } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  usePublicDecksQuery,
  useMyEnrollmentsQuery,
} from '@/features/vocabulary/hooks/use.vocabulary.query'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { vocabularyKeys } from '@/features/vocabulary/keys/vocabulary.keys'
import type { Deck } from '@/features/vocabulary/schemas/vocabulary.schema'
import { CommunityDeckCard } from '@/features/vocabulary/components/community.deck.card'
import { showToast, showAlert } from '@/components/ui/feedback/feedback.service'

type DeckTab = 'COMMUNITY' | 'SAVED'
type SortOption = 'popular' | 'cards'

export default function PublicDecksScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ tab?: string }>()
  const { i18n } = useTranslation()
  const isVi = i18n.language !== 'en'
  const queryClient = useQueryClient()

  const user = useAuthStore((state) => state.user)
  const userId = user?.user_id

  const [activeTab, setActiveTab] = useState<DeckTab>(
    params.tab === 'SAVED' ? 'SAVED' : 'COMMUNITY',
  )
  const [sortBy, setSortBy] = useState<SortOption>('popular')
  const [searchQuery, setSearchQuery] = useState('')
  const [savingDeckId, setSavingDeckId] = useState<string | null>(null)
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

  const enrolledDeckIds = useMemo(
    () => new Set(myEnrolledDecks.map((d) => String(d._id || d.id || '')).filter(Boolean)),
    [myEnrolledDecks],
  )

  const communityDecks = useMemo(
    () => publicDecks.filter((d) => d.creator_type === 'USER'),
    [publicDecks],
  )

  const savedUserDecks = useMemo(() => myEnrolledDecks, [myEnrolledDecks])

  const visibleDecks = useMemo(() => {
    const source = activeTab === 'COMMUNITY' ? communityDecks : savedUserDecks
    const q = searchQuery.trim().toLowerCase()

    return [...source]
      .filter((deck) => {
        if (!q) return true
        const name = (deck.name || '').toLowerCase()
        const nameVi = (deck.name_vi || '').toLowerCase()
        const desc = (deck.description || '').toLowerCase()
        const author = (deck.creator_name || '').toLowerCase()
        return name.includes(q) || nameVi.includes(q) || desc.includes(q) || author.includes(q)
      })
      .sort((a, b) => {
        if (sortBy === 'cards') {
          return (b.card_count || b.total_cards || 0) - (a.card_count || a.total_cards || 0)
        }
        return (b.total_users ?? b.save_count ?? 0) - (a.total_users ?? a.save_count ?? 0)
      })
  }, [activeTab, communityDecks, savedUserDecks, searchQuery, sortBy])

  const handleRefresh = async () => {
    setRefreshing(true)
    await Promise.all([refetchPublic(), userId ? refetchEnrolled() : Promise.resolve()])
    setRefreshing(false)
  }

  const handleOpenDeck = (deckId: string) => {
    if (!deckId) return
    router.push({
      pathname: '/vocabulary/[deckId]',
      params: { deckId },
    })
  }

  const handleSaveDeck = async (deck: Deck) => {
    const deckId = deck._id || deck.id
    if (!deckId) return

    if (!userId) {
      showAlert({
        title: isVi ? 'Đăng nhập' : 'Sign in',
        message: isVi ? 'Vui lòng đăng nhập để lưu bộ thẻ cộng đồng.' : 'Please sign in to save decks.',
        type: 'info',
      })
      return
    }

    try {
      setSavingDeckId(deckId)
      await vocabularyService.enrollDeck(deckId)
      await queryClient.invalidateQueries({ queryKey: vocabularyKeys.all })
      showToast({
        type: 'success',
        message: isVi
          ? `Đã lưu bộ thẻ "${deck.name_vi || deck.name}" vào danh sách của bạn`
          : `Saved "${deck.name}" to your decks`,
      })
    } catch {
      showToast({
        type: 'error',
        message: isVi ? 'Không thể lưu bộ thẻ. Vui lòng thử lại.' : 'Failed to save deck.',
      })
    } finally {
      setSavingDeckId(null)
    }
  }

  const isLoading = activeTab === 'COMMUNITY' ? loadingPublic : loadingEnrolled

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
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
            {isVi ? 'Bộ thẻ cộng đồng' : 'Community Decks'}
          </Text>
          <Text className="text-[11px] font-medium text-textSecondary mt-0.5">
            {isVi ? 'Chia sẻ từ cộng đồng học viên LingoSphere' : 'Shared by LingoSphere learners'}
          </Text>
        </View>

        <View className="w-9 h-9 rounded-full bg-primarySoft items-center justify-center border border-primary/20">
          <Globe size={17} color={theme.colors.primary} />
        </View>
      </View>

      <View className="px-4 pt-4 pb-2">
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
              {isVi ? `Đã lưu (${savedUserDecks.length})` : `Saved (${savedUserDecks.length})`}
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

        <View className="flex-row items-center gap-2">
          <TouchableOpacity
            onPress={() => setSortBy('popular')}
            activeOpacity={0.8}
            className={`px-3 py-1.5 rounded-full border ${
              sortBy === 'popular'
                ? 'bg-primarySoft border-primary/30'
                : 'bg-surface border-border/80'
            }`}
          >
            <Text
              className={`text-[11px] font-extrabold ${
                sortBy === 'popular' ? 'text-primary' : 'text-textSecondary'
              }`}
            >
              {isVi ? 'Phổ biến nhất' : 'Most Popular'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSortBy('cards')}
            activeOpacity={0.8}
            className={`px-3 py-1.5 rounded-full border ${
              sortBy === 'cards'
                ? 'bg-primarySoft border-primary/30'
                : 'bg-surface border-border/80'
            }`}
          >
            <Text
              className={`text-[11px] font-extrabold ${
                sortBy === 'cards' ? 'text-primary' : 'text-textSecondary'
              }`}
            >
              {isVi ? 'Nhiều thẻ nhất' : 'Most Cards'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-xs font-semibold text-textSecondary">
            {isVi ? 'Đang tải bộ thẻ cộng đồng...' : 'Loading community decks...'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={visibleDecks}
          keyExtractor={(item, idx) => String(item._id || item.id || idx)}
          contentContainerClassName="px-4 pt-2 pb-12 gap-3"
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          renderItem={({ item }) => {
            const deckId = String(item._id || item.id || '')
            const isOwner = Boolean(userId && item.creator_id && String(item.creator_id) === userId)
            const isEnrolled = enrolledDeckIds.has(deckId)

            return (
              <CommunityDeckCard
                deck={item}
                isEnrolled={isEnrolled}
                isOwner={isOwner}
                isSaving={savingDeckId === deckId}
                onPress={handleOpenDeck}
                onSave={activeTab === 'COMMUNITY' ? handleSaveDeck : undefined}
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
                    ? 'Bạn chưa lưu bộ thẻ cộng đồng nào'
                    : 'No saved community decks yet'}
              </Text>
              <Text className="text-xs text-textSecondary text-center mt-1.5 leading-5">
                {activeTab === 'COMMUNITY'
                  ? isVi
                    ? 'Khi học viên công khai bộ từ vựng từ Sổ tay, bộ thẻ sẽ xuất hiện tại đây.'
                    : 'Decks published by learners will appear here.'
                  : isVi
                    ? 'Khám phá kho bộ thẻ cộng đồng và bấm "Lưu bộ thẻ" để học mọi lúc.'
                    : 'Explore community decks and tap Save to study anytime.'}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  )
}
