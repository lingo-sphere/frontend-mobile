// Màn hình chi tiết bộ thẻ flashcard hiển thị danh sách từ vựng và nút bắt đầu ôn tập SRS cho người học
import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, TextInput } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAudioPlayer } from 'expo-audio'
import { ArrowLeft, Play, Layers, Volume2, AlertCircle, Search, X, Sparkles, BookOpen } from 'lucide-react-native'
import { useDeckDetailQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import { getCardDisplayInfo, type LexicalItem } from '@/features/vocabulary/schemas/vocabulary.schema'
import { theme } from '@/styles/theme'

export default function DeckDetailScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const params = useLocalSearchParams<{ deckId: string }>()
  const deckId = params.deckId || ''

  const { data: deck, isLoading, isError, refetch } = useDeckDetailQuery(deckId)
  const [activeAudio, setActiveAudio] = useState<string | null>(null)
  const [activeWord, setActiveWord] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const player = useAudioPlayer(activeAudio)

  const cards: LexicalItem[] = deck?.cards || []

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

  const handlePlayWord = (word?: string) => {
    if (!word) return
    setActiveWord(word)
    const audioUrl = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(word)}&type=2`
    setActiveAudio(audioUrl)
    player.replace(audioUrl)
    player.play()
  }

  const renderCardItem = ({ item, index }: { item: LexicalItem; index: number }) => {
    const cardInfo = getCardDisplayInfo(item)
    const isPlaying = activeWord === cardInfo.word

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

        <TouchableOpacity
          className={`w-10 h-10 rounded-2xl items-center justify-center border ${
            isPlaying ? 'bg-primary border-primary' : 'bg-primarySoft/80 border-primary/20'
          }`}
          onPress={() => handlePlayWord(cardInfo.word)}
          activeOpacity={0.7}
        >
          <Volume2 size={18} color={isPlaying ? '#ffffff' : theme.colors.primary} />
        </TouchableOpacity>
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
          placeholder={t("vocabExtra.searchInList")}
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
