// Màn hình chi tiết chủ đề từ vựng cao cấp với giao diện thẻ học hiện đại và danh sách bộ thẻ ôn tập SRS cho người học
import { useState, useMemo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import {
  ArrowLeft,
  BookOpen,
  Layers,
  Sparkles,
  ChevronRight,
  Play,
  BookA,
  AlertCircle,
  RefreshCw,
  Search,
  X,
  Brain,
  GraduationCap,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useTheme } from '@/contexts/theme.context'
import { useTopicDetailQuery, usePublicDecksQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import type { Deck } from '@/features/vocabulary/schemas/vocabulary.schema'

export default function TopicDetailScreen() {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const router = useRouter()
  const params = useLocalSearchParams<{
    topicId: string
    title?: string
    name_en?: string
    name_vi?: string
    cefr_level?: string
    description_vi?: string
    lexical_count?: string
  }>()

  const topicId = params.topicId || ''
  const [searchQuery, setSearchQuery] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  const {
    data: topicDetail,
    refetch: refetchTopicDetail,
  } = useTopicDetailQuery(topicId, Boolean(topicId))

  const {
    data: decks = [],
    isLoading: isDecksLoading,
    isError: isDecksError,
    refetch: refetchDecks,
  } = usePublicDecksQuery(topicId ? { topic_id: topicId } : undefined, Boolean(topicId))

  const handleRefresh = useCallback(async () => {
    if (!topicId) return
    try {
      setRefreshing(true)
      await Promise.all([refetchTopicDetail(), refetchDecks()])
    } finally {
      setRefreshing(false)
    }
  }, [topicId, refetchTopicDetail, refetchDecks])

  const topicNameVi = topicDetail?.name_vi || params.name_vi || params.title || t('vocabExtra.topicFallback')
  const topicNameEn = topicDetail?.name_en || params.name_en || ''
  const cefrLevel = topicDetail?.cefr_level || params.cefr_level || 'A1'
  const descriptionVi = topicDetail?.description_vi || params.description_vi || ''
  const lexicalCount = topicDetail?.lexical_count ?? Number(params.lexical_count || 0)

  const filteredDecks = useMemo(() => {
    if (!searchQuery.trim()) return decks
    const q = searchQuery.toLowerCase().trim()
    return decks.filter((deck) => {
      const name = (deck.name_vi || deck.name || '').toLowerCase()
      const desc = (deck.description_vi || deck.description || '').toLowerCase()
      return name.includes(q) || desc.includes(q)
    })
  }, [decks, searchQuery])

  const getCefrBadgeStyle = (level: string) => {
    switch (level.toUpperCase()) {
      case 'A1':
      case 'A2':
        return 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
      case 'B1':
      case 'B2':
        return 'bg-sky-500/20 border-sky-400/40 text-sky-300'
      case 'C1':
      case 'C2':
        return 'bg-purple-500/20 border-purple-400/40 text-purple-300'
      default:
        return 'bg-white/10 border-white/20 text-white'
    }
  }

  const handleOpenDeck = (deck: Deck) => {
    const targetDeckId = deck._id || deck.id
    if (!targetDeckId) return
    router.push({
      pathname: '/vocabulary/[deckId]',
      params: { deckId: targetDeckId },
    })
  }

  const handleStartReview = (deck: Deck) => {
    const targetDeckId = deck._id || deck.id
    if (!targetDeckId) return
    router.push({
      pathname: '/vocabulary/srs-review',
      params: { deckId: targetDeckId },
    })
  }

  const renderDeckItem = ({ item }: { item: Deck }) => {
    const cardCount = item.card_count || item.total_cards || 0
    const rawName = item.name_vi || item.name || t('vocabExtra.deckFallback')
    const unitMatch = rawName.match(/^(Unit\s*\d+)[\s*:\-–]+\s*(.*)$/i)
    const unitLabel = unitMatch ? unitMatch[1] : null
    const remainder = unitMatch ? unitMatch[2] : rawName

    const partMatch = remainder.match(/^(Part\s*[\d\-]+)\s*[\-–]\s*(.*)$/i)
    const partLabel = partMatch ? partMatch[1] : null
    const displayTitle = partMatch ? partMatch[2] : remainder
    const cardLevel = item.cefr_level || cefrLevel

    return (
      <View className="bg-surface rounded-3xl p-4 border border-border/70 shadow-xs mb-3.5">
        <TouchableOpacity
          className="flex-row items-start justify-between mb-2.5"
          onPress={() => handleOpenDeck(item)}
          activeOpacity={0.8}
        >
          <View className="flex-row items-start gap-3 flex-1 mr-2">
            <View className="w-12 h-12 rounded-2xl bg-amber-500/10 items-center justify-center border border-amber-500/20 mt-0.5">
              <Layers size={22} color="#f59e0b" />
            </View>

            <View className="flex-1">
              <View className="flex-row items-center flex-wrap gap-1.5 mb-1.5">
                {unitLabel ? (
                  <View className="bg-amber-100/90 px-2 py-0.5 rounded-lg border border-amber-300/70">
                    <Text className="text-[10px] font-black text-amber-900">{unitLabel}</Text>
                  </View>
                ) : null}

                {partLabel ? (
                  <View className="bg-sky-100/90 px-2 py-0.5 rounded-lg border border-sky-300/70">
                    <Text className="text-[10px] font-black text-sky-900">{partLabel}</Text>
                  </View>
                ) : null}

                <View className="bg-primarySoft px-2 py-0.5 rounded-lg border border-primary/20">
                  <Text className="text-[10px] font-black text-primary">{cardLevel}</Text>
                </View>

                <Text className="text-[11px] text-textTertiary font-semibold">
                  {t('vocabExtra.cardsBadge', { count: cardCount })}
                </Text>
              </View>

              <Text className="text-sm font-black text-textPrimary leading-snug" numberOfLines={2}>
                {displayTitle}
              </Text>
            </View>
          </View>

          <View className="w-8 h-8 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60 mt-1">
            <ChevronRight size={16} color={theme.colors.textTertiary} />
          </View>
        </TouchableOpacity>

        {item.description_vi || item.description ? (
          <Text className="text-xs text-textSecondary leading-5 mb-3 px-0.5" numberOfLines={2}>
            {item.description_vi || item.description}
          </Text>
        ) : null}

        <View className="flex-row items-center gap-2.5 pt-3 border-t border-border/60">
          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center bg-surfaceSubtle py-2.5 px-3 rounded-2xl border border-border/80 gap-1.5"
            onPress={() => handleOpenDeck(item)}
            activeOpacity={0.75}
          >
            <BookOpen size={14} color={theme.colors.textPrimary} />
            <Text className="text-xs font-bold text-textPrimary">{t('vocabExtra.viewVocab')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center bg-primary py-2.5 px-3 rounded-2xl gap-1.5 shadow-xs"
            onPress={() => handleStartReview(item)}
            activeOpacity={0.85}
          >
            <Play size={14} color="#ffffff" fill="#ffffff" />
            <Text className="text-xs font-bold text-white">{t('vocabExtra.reviewSrs')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  const renderHeader = () => (
    <View className="mb-4">
      <View className="relative overflow-hidden rounded-3xl bg-emerald-900 p-5 shadow-sm border border-emerald-700/50 mb-4">
        <View className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-emerald-500/15 pointer-events-none" />
        <View className="absolute -left-12 -bottom-12 w-36 h-36 rounded-full bg-teal-400/10 pointer-events-none" />

        <View className="flex-row items-center justify-between mb-3">
          <View className="bg-emerald-800/80 px-2.5 py-1 rounded-xl border border-emerald-600/40 flex-row items-center gap-1.5">
            <GraduationCap size={13} color="#a7f3d0" />
            <Text className="text-[11px] font-extrabold text-emerald-200 tracking-wider uppercase">
              {topicNameEn || 'Vocabulary Topic'}
            </Text>
          </View>
          <View className={`px-2.5 py-1 rounded-xl border ${getCefrBadgeStyle(cefrLevel)}`}>
            <Text className="text-xs font-black">CEFR {cefrLevel}</Text>
          </View>
        </View>

        <Text className="text-2xl font-black text-white tracking-tight leading-7 mb-1.5">
          {topicNameVi}
        </Text>

        <Text className="text-xs text-emerald-100/80 leading-5 mb-4">
          {descriptionVi || t('vocabExtra.topicDescDefault')}
        </Text>

        <View className="flex-row items-center gap-2 pt-3 border-t border-emerald-800/80">
          <View className="flex-1 bg-emerald-950/60 rounded-2xl p-2.5 items-center border border-emerald-700/40">
            <View className="flex-row items-center gap-1 mb-0.5">
              <Sparkles size={12} color="#fde047" />
              <Text className="text-sm font-black text-white">{lexicalCount}</Text>
            </View>
            <Text className="text-[10px] font-bold text-emerald-300">{t('vocabExtra.coreVocabBadge')}</Text>
          </View>

          <View className="flex-1 bg-emerald-950/60 rounded-2xl p-2.5 items-center border border-emerald-700/40">
            <View className="flex-row items-center gap-1 mb-0.5">
              <Layers size={12} color="#67e8f9" />
              <Text className="text-sm font-black text-white">{decks.length}</Text>
            </View>
            <Text className="text-[10px] font-bold text-emerald-300">{t('vocabExtra.lessonDeckBadge')}</Text>
          </View>

          <View className="flex-1 bg-emerald-950/60 rounded-2xl p-2.5 items-center border border-emerald-700/40">
            <View className="flex-row items-center gap-1 mb-0.5">
              <Brain size={12} color="#f472b6" />
              <Text className="text-sm font-black text-white">SRS</Text>
            </View>
            <Text className="text-[10px] font-bold text-emerald-300">{t('vocabExtra.longTermRetention')}</Text>
          </View>
        </View>
      </View>

      <View className="flex-row items-center bg-surface rounded-2xl px-3.5 py-2.5 border border-border/80 shadow-xs mb-3.5">
        <Search size={16} color={theme.colors.textTertiary} style={{ marginRight: 8 }} />
        <TextInput
          className="flex-1 text-xs text-textPrimary py-0"
          placeholder={t("vocabExtra.searchDeckPlaceholder")}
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
        <View className="flex-row items-center gap-2">
          <View className="w-1.5 h-4 bg-primary rounded-full" />
          <Text className="text-sm font-black text-textPrimary tracking-wide">
            {t('vocabExtra.deckListTitle')}
          </Text>
          <View className="bg-primarySoft px-2 py-0.5 rounded-full border border-primary/20">
            <Text className="text-[11px] font-black text-primary">{filteredDecks.length}</Text>
          </View>
        </View>
        <Text className="text-[11px] text-textTertiary font-semibold">{t('vocabExtra.tapCardToStart')}</Text>
      </View>
    </View>
  )

  const renderEmptyState = () => {
    if (isDecksLoading) {
      return (
        <View className="p-8 items-center justify-center bg-surface rounded-3xl border border-border/80 shadow-xs mt-2">
          <ActivityIndicator size="small" color={theme.colors.primary} />
          <Text className="text-xs font-semibold text-textSecondary mt-2">{t('vocabExtra.loadingDecks')}</Text>
        </View>
      )
    }

    if (isDecksError) {
      return (
        <View className="p-6 items-center justify-center bg-surface rounded-3xl border border-border/80 shadow-xs mt-2">
          <AlertCircle size={28} color={theme.colors.error} />
          <Text className="text-xs font-bold text-textPrimary mt-2">{t('vocabExtra.cannotLoadDecks')}</Text>
          <TouchableOpacity
            className="flex-row items-center bg-primary px-4 py-2 rounded-xl mt-3 gap-1.5"
            onPress={() => refetchDecks()}
          >
            <RefreshCw size={13} color="#ffffff" />
            <Text className="text-xs font-bold text-white">{t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      )
    }

    if (searchQuery.trim()) {
      return (
        <View className="p-8 items-center justify-center bg-surface rounded-3xl border border-border/80 shadow-xs mt-2">
          <View className="w-12 h-12 rounded-2xl bg-surfaceSubtle items-center justify-center mb-3 border border-border/60">
            <Search size={22} color={theme.colors.textTertiary} />
          </View>
          <Text className="text-sm font-bold text-textPrimary text-center">{t('vocabExtra.noDecksFound')}</Text>
          <Text className="text-xs text-textSecondary text-center mt-1 leading-5">
            {t('vocabExtra.noMatchForQuery', { query: searchQuery })}
          </Text>
          <TouchableOpacity
            className="mt-3.5 px-4 py-2 bg-surfaceSubtle rounded-xl border border-border/80"
            onPress={() => setSearchQuery('')}
          >
            <Text className="text-xs font-bold text-textPrimary">{t('vocabExtra.clearSearch')}</Text>
          </TouchableOpacity>
        </View>
      )
    }

    return (
      <View className="p-6 items-center justify-center bg-surface rounded-3xl border border-border/80 shadow-xs mt-2">
        <View className="w-12 h-12 rounded-2xl bg-primarySoft items-center justify-center mb-3">
          <BookA size={24} color={theme.colors.primary} />
        </View>
        <Text className="text-sm font-bold text-textPrimary text-center">{t('vocabExtra.noDecksForTopic')}</Text>
        <Text className="text-xs text-textSecondary text-center mt-1.5 leading-5 max-w-[270px]">
          {t('vocabExtra.topicLexicalNotice', { count: lexicalCount })}
        </Text>
        <View className="flex-row gap-2 mt-4">
          <TouchableOpacity
            className="px-4 py-2 bg-surfaceSubtle rounded-xl border border-border/80"
            onPress={() => router.push('/vocabulary/lookup')}
          >
            <Text className="text-xs font-bold text-textPrimary">{t('vocabExtra.lookupDict')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="px-4 py-2 bg-primary rounded-xl"
            onPress={() => router.back()}
          >
            <Text className="text-xs font-bold text-white">{t('vocabExtra.otherTopic')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  return (
    <SafeAreaView
      className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'}
      edges={['top', 'left', 'right']}
    >
      <View className="flex-row items-center justify-between px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <View className="flex-1 items-center mx-2">
          <Text className="text-base font-black text-textPrimary" numberOfLines={1}>
            {topicNameVi}
          </Text>
          <View className="flex-row items-center gap-1.5 mt-0.5">
            <View className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <Text className="text-[11px] text-textTertiary font-semibold">{t('vocabExtra.cefrLevelStandard', { level: cefrLevel })}</Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => router.push('/vocabulary/lookup')}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
          activeOpacity={0.7}
        >
          <BookA size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <View className="flex-1 bg-background">
      <FlatList
        data={filteredDecks}
        keyExtractor={(item, index) => item._id || item.id || String(index)}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListHeaderComponent={renderHeader}
        renderItem={renderDeckItem}
        ListEmptyComponent={renderEmptyState}
      />
      </View>
    </SafeAreaView>
  )
}
