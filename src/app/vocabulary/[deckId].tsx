// Màn hình chi tiết bộ thẻ flashcard hiển thị danh sách từ vựng, lưu từ vào sổ tay và ôn tập SRS cho người học
import { useState, useMemo, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, TextInput } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import {
  ArrowLeft,
  Play,
  Layers,
  Volume2,
  AlertCircle,
  Search,
  X,
  Sparkles,
  BookOpen,
  Bookmark,
  Globe,
  Lock,
  Trash2,
} from 'lucide-react-native'
import {
  useDeckDetailQuery,
  useMyEnrollmentsQuery,
} from '@/features/vocabulary/hooks/use.vocabulary.query'
import { useDeckManagementActions } from '@/features/vocabulary/hooks/use.deck.management.actions'
import { isDeckOwnedByUser } from '@/features/vocabulary/utils/deck.filter.utils'
import { getCardDisplayInfo, type LexicalItem } from '@/features/vocabulary/schemas/vocabulary.schema'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { showToast, showAlert } from '@/components/ui/feedback/feedback.service'
import { theme } from '@/styles/theme'

export default function DeckDetailScreen() {
  const { t, i18n } = useTranslation()
  
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const params = useLocalSearchParams<{ deckId: string }>()
  const deckId = params.deckId || ''

  const user = useAuthStore((state) => state.user)
  const userId = user?.user_id

  const { data: deck, isLoading, isError, refetch } = useDeckDetailQuery(deckId)
  const { data: myDecks = [], refetch: refetchEnrollments } = useMyEnrollmentsQuery(Boolean(userId))

  const [activeWord, setActiveWord] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [savedWordIds, setSavedWordIds] = useState<Set<string>>(new Set())
  const [savingWordId, setSavingWordId] = useState<string | null>(null)
  const [isEnrolling, setIsEnrolling] = useState(false)
  const { playPronunciation } = useImperativeAudioPlayer({
    onFinish: () => setActiveWord(null),
  })

  const isEnrolled = useMemo(() => {
    return myDecks.some((d) => (d._id || d.id) === deckId)
  }, [myDecks, deckId])

  const isOwner = Boolean(deck && deck.creator_type === 'USER' && isDeckOwnedByUser(deck, userId))
  const isPrivate = (deck?.visibility || 'PUBLIC').toUpperCase() === 'PRIVATE'
  const { busyDeckId, handleToggleVisibility, handleDeleteOrUnenrollDeck } =
    useDeckManagementActions()
  const isManagingDeck = Boolean(deck && busyDeckId === String(deck._id || deck.id || ''))

  const cards: LexicalItem[] = deck?.cards || []

  useEffect(() => {
    if (userId && cards.length > 0) {
      Promise.all(
        cards.map((card) => {
          const lexId =
            (typeof card.lexical_item_id === 'string'
              ? card.lexical_item_id
              : (card.lexical_item_id as { _id?: string })?._id) ||
            card._id ||
            card.id
          if (!lexId) return Promise.resolve({ lexId: '', isSaved: false })
          return vocabularyService
            .getSavedMeaningIndices(userId, lexId)
            .then((indices) => ({ lexId, isSaved: indices.length > 0 }))
            .catch(() => ({ lexId, isSaved: false }))
        }),
      )
        .then((results) => {
          setSavedWordIds(new Set(results.filter((r) => r.isSaved).map((r) => r.lexId)))
        })
        .catch(() => {})
    }
  }, [userId, cards])

  const filteredCards = useMemo(() => {
    if (!searchQuery.trim()) return cards
    const q = searchQuery.toLowerCase().trim()
    return cards.filter((item) => {
      const info = getCardDisplayInfo(item)
      return (
        info.word.toLowerCase().includes(q) ||
        info.meaning.toLowerCase().includes(q) ||
        info.pronunciation.toLowerCase().includes(q)
      )
    })
  }, [cards, searchQuery])

  const handlePlayWord = (word?: string, audioUrl?: string) => {
    if (!word && !audioUrl) return
    setActiveWord(word || null)
    void playPronunciation({
      word,
      accent: 'us',
      audioUrl,
    })
  }

  const handleToggleSaveWord = async (item: LexicalItem) => {
    if (!userId) {
      showAlert({
        title: t('auth.login'),
        message: t('vocabulary.loginToSaveWords'),
        type: 'info',
      })
      return
    }

    const lexId =
      (typeof item.lexical_item_id === 'string'
        ? item.lexical_item_id
        : (item.lexical_item_id as { _id?: string })?._id) ||
      item._id ||
      item.id

    if (!lexId) return

    const cardInfo = getCardDisplayInfo(item)
    const isSaved = savedWordIds.has(lexId)
    setSavingWordId(lexId)

    try {
      if (isSaved) {
        await vocabularyService.unsaveVocabulary(userId, lexId, 0)
        setSavedWordIds((prev) => {
          const next = new Set(prev)
          next.delete(lexId)
          return next
        })
        showToast({
          type: 'info',
          title: t('vocabulary.unsavedTitle'),
          message: t('vocabulary.unsavedMsg', { word: cardInfo.word }),
        })
      } else {
        await vocabularyService.saveVocabulary(userId, lexId, 0)
        setSavedWordIds((prev) => new Set(prev).add(lexId))
        showToast({
          type: 'success',
          title: t('vocabulary.savedTitle'),
          message: t('vocabulary.savedMsg', { word: cardInfo.word }),
        })
      }
    } catch {
      showAlert({
        title: t('common.error'),
        message: t('vocabulary.updateWordStatusError'),
        type: 'error',
      })
    } finally {
      setSavingWordId(null)
    }
  }

  const handleToggleEnrollDeck = async () => {
    if (!userId) {
      showAlert({
        title: t('auth.login'),
        message: t('vocabulary.loginToSaveDeck'),
        type: 'info',
      })
      return
    }

    try {
      setIsEnrolling(true)
      if (isEnrolled) {
        await vocabularyService.unenrollDeck(deckId)
        showToast({
          type: 'info',
          title: t('vocabulary.deckRemovedTitle'),
          message: t('vocabulary.deckRemovedMsg'),
        })
      } else {
        await vocabularyService.enrollDeck(deckId)
        showToast({
          type: 'success',
          title: t('vocabulary.deckEnrolledTitle'),
          message: t('vocabulary.deckEnrolledMsg'),
        })
      }
      refetchEnrollments()
    } catch {
      showAlert({
        title: t('common.error'),
        message: t('vocabulary.updateDeckStatusError'),
        type: 'error',
      })
    } finally {
      setIsEnrolling(false)
    }
  }

  const renderCardItem = ({ item, index }: { item: LexicalItem; index: number }) => {
    const cardInfo = getCardDisplayInfo(item)
    const isPlaying = activeWord === cardInfo.word
    const lexId =
      (typeof item.lexical_item_id === 'string'
        ? item.lexical_item_id
        : (item.lexical_item_id as { _id?: string })?._id) ||
      item._id ||
      item.id
    const isWordSaved = lexId ? savedWordIds.has(lexId) : false
    const isThisWordSaving = lexId ? savingWordId === lexId : false

    return (
      <View className="flex-row items-center bg-surface p-4 rounded-3xl border border-border/70 mb-3 shadow-xs">
        <View className="w-8 h-8 rounded-2xl bg-primarySoft items-center justify-center mr-3 border border-primary/20">
          <Text className="text-xs font-black text-primary">{index + 1}</Text>
        </View>

        <View className="flex-1 pr-2">
          <View className="flex-row items-center flex-wrap gap-1.5 mb-1">
            <Text className="text-base font-black text-textPrimary tracking-tight">{cardInfo.word}</Text>
            {cardInfo.pronunciation ? (
              <Text className="text-xs text-textSecondary font-mono font-medium">/{cardInfo.pronunciation}/</Text>
            ) : null}
            {cardInfo.cefrLevel ? (
              <View className="bg-primarySoft px-2 py-0.5 rounded-md border border-primary/20">
                <Text className="text-[10px] font-black text-primary">{cardInfo.cefrLevel}</Text>
              </View>
            ) : null}
          </View>
          <Text className="text-xs text-textSecondary leading-5 font-medium">
            {cardInfo.meaning || t('vocabExtra.meaningUpdating')}
          </Text>
        </View>

        <View className="flex-row items-center gap-1.5">
          
          <TouchableOpacity
            className={`w-9 h-9 rounded-2xl items-center justify-center border ${
              isWordSaved ? 'bg-primary border-primary' : 'bg-surfaceSubtle border-border/80'
            }`}
            onPress={() => handleToggleSaveWord(item)}
            disabled={isThisWordSaving}
            activeOpacity={0.7}
          >
            {isThisWordSaving ? (
              <ActivityIndicator
                size="small"
                color={isWordSaved ? '#ffffff' : theme.colors.primary}
              />
            ) : (
              <Bookmark
                size={15}
                color={isWordSaved ? '#ffffff' : theme.colors.textSecondary}
                fill={isWordSaved ? '#ffffff' : 'transparent'}
              />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            className={`w-9 h-9 rounded-2xl items-center justify-center border ${
              isPlaying ? 'bg-primary border-primary' : 'bg-primarySoft/80 border-primary/20'
            }`}
            onPress={() => handlePlayWord(cardInfo.word, cardInfo.audioUrl)}
            activeOpacity={0.7}
          >
            <Volume2 size={16} color={isPlaying ? '#ffffff' : theme.colors.primary} />
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  const renderHeader = () => (
    <View className="mb-4">
      <View className="relative overflow-hidden rounded-3xl bg-surface p-5 border border-border/80 shadow-xs mb-4">
        <View className="flex-row items-start gap-3.5 mb-3">
          <View className="w-13 h-13 rounded-2xl bg-amber-500/10 items-center justify-center border border-amber-500/20">
            <Layers size={26} color="#f59e0b" />
          </View>
          <View className="flex-1">
            <Text className="text-lg font-black text-textPrimary leading-6">
              {deck?.name || deck?.name_vi || t('vocabExtra.deckDetail')}
            </Text>
            <Text className="text-xs text-textSecondary mt-1 leading-5">
              {deck?.description || deck?.description_vi || t('vocabExtra.deckDescDefault')}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-2 pt-3 border-t border-border/60">
          <View className="bg-surfaceSubtle px-3 py-1.5 rounded-xl border border-border/80 flex-row items-center gap-1.5">
            <BookOpen size={13} color={theme.colors.textSecondary} />
            <Text className="text-xs font-bold text-textPrimary">{t('vocabExtra.cardsCount', { count: cards.length })}</Text>
          </View>
          {deck?.cefr_level ? (
            <View className="bg-primarySoft px-3 py-1.5 rounded-xl border border-primary/20 flex-row items-center gap-1.5">
              <Sparkles size={13} color={theme.colors.primary} />
              <Text className="text-xs font-black text-primary">{t('vocabExtra.cefrLevelLabel', { level: deck.cefr_level })}</Text>
            </View>
          ) : null}
        </View>
      </View>

      <View className="flex-row items-center bg-surface rounded-2xl px-3.5 py-2.5 border border-border/80 shadow-xs mb-3.5">
        <Search size={16} color={theme.colors.textTertiary} style={{ marginRight: 8 }} />
        <TextInput
          className="flex-1 text-xs text-textPrimary py-0"
          placeholder={t('vocabExtra.searchInList')}
          placeholderTextColor={theme.colors.textDisabled}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery ? (
          <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <X size={15} color={theme.colors.textTertiary} />
          </TouchableOpacity>
        ) : null}
      </View>

      <View className="flex-row items-center justify-between px-1">
        <Text className="text-sm font-black text-textPrimary uppercase tracking-wider">
          {t('vocabExtra.cardListHeader', { count: filteredCards.length })}
        </Text>
        <Text className="text-[11px] text-textTertiary font-semibold">{t('vocabExtra.tapSpeakerToListen')}</Text>
      </View>
    </View>
  )

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      
      <View className="flex-row items-center px-4 py-3 bg-surface border-b border-border/70">
        <TouchableOpacity
          className="w-10 h-10 rounded-2xl items-center justify-center bg-surfaceSubtle border border-border/70 shadow-2xs"
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-3 mr-2">
          <Text className="text-base font-black text-textPrimary" numberOfLines={1}>
            {deck?.name || deck?.name_vi || t('vocabExtra.deckDetail')}
          </Text>
          <Text className="text-[11px] text-textTertiary font-semibold">{t('vocabExtra.cardsCount', { count: cards.length })}</Text>
        </View>

        {isOwner && deck ? (
          <View className="flex-row items-center gap-1.5">
            <TouchableOpacity
              className={`px-2.5 py-2 rounded-2xl flex-row items-center gap-1 border shadow-2xs ${
                isPrivate ? 'bg-surfaceSubtle border-border/80' : 'bg-primarySoft border-primary/30'
              }`}
              onPress={() => handleToggleVisibility(deck)}
              disabled={isManagingDeck}
              activeOpacity={0.75}
            >
              {isManagingDeck ? (
                <ActivityIndicator size="small" color={theme.colors.primary} />
              ) : isPrivate ? (
                <>
                  <Lock size={13} color={theme.colors.textPrimary} />
                  <Text className="text-[11px] font-bold text-textPrimary">
                    {i18n.language === 'en' ? 'Private' : 'Riêng tư'}
                  </Text>
                </>
              ) : (
                <>
                  <Globe size={13} color={theme.colors.primary} />
                  <Text className="text-[11px] font-bold text-primary">
                    {i18n.language === 'en' ? 'Public' : 'Công khai'}
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              className="w-9 h-9 rounded-2xl items-center justify-center bg-rose-50 border border-rose-200"
              onPress={() => handleDeleteOrUnenrollDeck(deck, () => router.back())}
              disabled={isManagingDeck}
              activeOpacity={0.75}
            >
              <Trash2 size={15} color="#E11D48" />
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            className={`px-3 py-2 rounded-2xl flex-row items-center gap-1.5 border shadow-2xs ${
              isEnrolled ? 'bg-primary border-primary' : 'bg-surfaceSubtle border-border/80'
            }`}
            onPress={handleToggleEnrollDeck}
            disabled={isEnrolling}
            activeOpacity={0.7}
          >
            {isEnrolling ? (
              <ActivityIndicator size="small" color={isEnrolled ? '#ffffff' : theme.colors.primary} />
            ) : (
              <>
                <Bookmark
                  size={14}
                  color={isEnrolled ? '#ffffff' : theme.colors.textPrimary}
                  fill={isEnrolled ? '#ffffff' : 'transparent'}
                />
                <Text
                  className={`text-xs font-bold ${
                    isEnrolled ? 'text-white' : 'text-textPrimary'
                  }`}
                >
                  {isEnrolled ? t('vocabulary.savedDeckBtn') : t('vocabulary.saveDeckBtn')}
                </Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center p-8">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="text-sm font-semibold text-textSecondary mt-3">{t('vocabExtra.loadingDeckContent')}</Text>
        </View>
      ) : isError || !deck ? (
        <View className="flex-1 items-center justify-center p-8">
          <View className="w-14 h-14 rounded-2xl bg-error/10 items-center justify-center mb-3">
            <AlertCircle size={28} color={theme.colors.error} />
          </View>
          <Text className="text-base font-black text-textPrimary mb-1">{t('vocabExtra.cannotLoadDeck')}</Text>
          <Text className="text-xs text-textSecondary text-center mb-4">{t('vocabExtra.checkNetwork')}</Text>
          <TouchableOpacity className="bg-primary px-5 py-2.5 rounded-xl shadow-xs" onPress={() => refetch()}>
            <Text className="text-white text-xs font-bold">{t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <FlatList
            data={filteredCards}
            renderItem={renderCardItem}
            keyExtractor={(item, index) => item._id || `card-${index}`}
            contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 110 }}
            ListHeaderComponent={renderHeader}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View className="py-12 items-center bg-surface rounded-3xl border border-border/80 shadow-xs mt-2 p-6">
                <Text className="text-xs text-textSecondary text-center font-medium">
                  {searchQuery ? t('vocabExtra.noCardsMatched', { query: searchQuery }) : t('vocabExtra.noCardsInDeck')}
                </Text>
              </View>
            }
          />

          <View
            className="absolute bottom-0 left-0 right-0 bg-surface/95 px-4 pt-3 border-t border-border/80 shadow-lg"
            style={{ paddingBottom: Math.max(insets.bottom, 16) }}
          >
            <TouchableOpacity
              className={`bg-primary py-3.5 rounded-2xl flex-row items-center justify-center shadow-sm ${
                cards.length === 0 ? 'opacity-50' : ''
              }`}
              disabled={cards.length === 0}
              onPress={() =>
                router.push({
                  pathname: '/vocabulary/srs-review',
                  params: { deckId },
                })
              }
              activeOpacity={0.85}
            >
              <Play size={16} color="#ffffff" fill="#ffffff" style={{ marginRight: 8 }} />
              <Text className="text-sm font-black text-white">{t('vocabExtra.startSrsLearning')}</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </SafeAreaView>
  )
}
