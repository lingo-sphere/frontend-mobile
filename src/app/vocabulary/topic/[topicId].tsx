// Màn hình chi tiết chủ đề từ vựng hiển thị thông tin cấp độ CEFR và danh sách bộ thẻ ôn tập SRS cho người học
import React from 'react'
import { View, Text, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { ArrowLeft, BookOpen, Layers, Sparkles, ChevronRight, Play, BookA, AlertCircle, RefreshCw } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useTopicDetailQuery, usePublicDecksQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import type { Deck } from '@/features/vocabulary/schemas/vocabulary.schema'

export default function TopicDetailScreen() {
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

  const {
    data: topicDetail,
    isLoading: isTopicLoading,
    isError: isTopicError,
    refetch: refetchTopic,
  } = useTopicDetailQuery(topicId, Boolean(topicId))

  const {
    data: decks = [],
    isLoading: isDecksLoading,
    isError: isDecksError,
    refetch: refetchDecks,
  } = usePublicDecksQuery(topicId ? { topic_id: topicId } : undefined, Boolean(topicId))

  const topicNameVi = topicDetail?.name_vi || params.name_vi || params.title || 'Chủ đề từ vựng'
  const topicNameEn = topicDetail?.name_en || params.name_en || ''
  const cefrLevel = topicDetail?.cefr_level || params.cefr_level || 'A1'
  const descriptionVi = topicDetail?.description_vi || params.description_vi || ''
  const lexicalCount = topicDetail?.lexical_count ?? Number(params.lexical_count || 0)

  const getCefrBadgeStyle = (level: string) => {
    switch (level.toUpperCase()) {
      case 'A1':
      case 'A2':
        return 'bg-emerald-500/10 border-emerald-500/30 text-success'
      case 'B1':
      case 'B2':
        return 'bg-sky-500/10 border-sky-500/30 text-sky-600'
      case 'C1':
      case 'C2':
        return 'bg-purple-500/10 border-purple-500/30 text-purple-600'
      default:
        return 'bg-surfaceSubtle border-border/80 text-textSecondary'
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
    const deckName = item.name_vi || item.name || 'Bộ thẻ từ vựng'

    return (
      <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-xs mb-3">
        <TouchableOpacity
          className="flex-row items-center justify-between mb-2.5"
          onPress={() => handleOpenDeck(item)}
          activeOpacity={0.85}
        >
          <View className="flex-row items-center gap-3 flex-1 mr-2">
            <View className="w-11 h-11 rounded-2xl bg-streakSoft items-center justify-center border border-streak/20">
              <Layers size={20} color={theme.colors.streak} />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-bold text-textPrimary leading-5" numberOfLines={2}>
                {deckName}
              </Text>
              <View className="flex-row items-center gap-2 mt-1">
                <Text className="text-xs text-textTertiary font-semibold">{cardCount} thẻ</Text>
                <View className="w-1 h-1 rounded-full bg-border" />
                <View className="bg-primarySoft px-2 py-0.5 rounded-md">
                  <Text className="text-[10px] font-bold text-primary">{item.cefr_level || cefrLevel}</Text>
                </View>
              </View>
            </View>
          </View>
          <View className="p-2 bg-surfaceSubtle rounded-xl border border-border/60">
            <ChevronRight size={16} color={theme.colors.textTertiary} />
          </View>
        </TouchableOpacity>

        {item.description_vi || item.description ? (
          <Text className="text-xs text-textSecondary leading-5 mb-3" numberOfLines={2}>
            {item.description_vi || item.description}
          </Text>
        ) : null}

        <View className="flex-row items-center gap-2 pt-2.5 border-t border-border/60">
          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center bg-surfaceSubtle py-2.5 rounded-xl border border-border/80 gap-1.5"
            onPress={() => handleOpenDeck(item)}
            activeOpacity={0.8}
          >
            <BookOpen size={14} color={theme.colors.textPrimary} />
            <Text className="text-xs font-bold text-textPrimary">Xem từ vựng</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center bg-primary py-2.5 rounded-xl gap-1.5 shadow-xs"
            onPress={() => handleStartReview(item)}
            activeOpacity={0.85}
          >
            <Play size={14} color="#ffffff" fill="#ffffff" />
            <Text className="text-xs font-bold text-white">Ôn tập SRS</Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  const renderHeader = () => (
    <View className="mb-4">
      <View className="bg-surface rounded-3xl p-4.5 border border-border/80 shadow-xs mb-4">
        <View className="flex-row items-center justify-between mb-2">
          <View className="flex-row items-center gap-2.5 flex-1 mr-2">
            <View className="w-11 h-11 rounded-2xl bg-primarySoft items-center justify-center border border-primary/20">
              <BookOpen size={20} color={theme.colors.primary} />
            </View>
            <View className="flex-1">
              <Text className="text-base font-black text-textPrimary leading-5">{topicNameVi}</Text>
              {topicNameEn ? (
                <Text className="text-xs text-textTertiary font-medium mt-0.5">{topicNameEn}</Text>
              ) : null}
            </View>
          </View>
          <View className={`px-2.5 py-1 rounded-xl border ${getCefrBadgeStyle(cefrLevel)}`}>
            <Text className="text-[11px] font-black">{cefrLevel}</Text>
          </View>
        </View>

        {descriptionVi ? (
          <Text className="text-xs text-textSecondary leading-5 mb-3">{descriptionVi}</Text>
        ) : null}

        <View className="flex-row items-center justify-between pt-3 border-t border-border/60">
          <View className="flex-row items-center gap-1.5">
            <Sparkles size={14} color={theme.colors.warning} />
            <Text className="text-xs font-bold text-textPrimary">{lexicalCount} từ vựng cốt lõi</Text>
          </View>
          <Text className="text-xs text-textTertiary font-semibold">{decks.length} bộ thẻ khả dụng</Text>
        </View>
      </View>

      <View className="flex-row items-center justify-between px-1 mb-2">
        <Text className="text-sm font-black text-textPrimary uppercase tracking-wider">
          Bộ Thẻ Flashcard ({decks.length})
        </Text>
      </View>
    </View>
  )

  const renderEmptyState = () => {
    if (isDecksLoading) {
      return (
        <View className="p-8 items-center justify-center bg-surface rounded-3xl border border-border/80 shadow-xs mt-2">
          <ActivityIndicator size="small" color={theme.colors.primary} />
          <Text className="text-xs font-semibold text-textSecondary mt-2">Đang tải các bộ thẻ ôn tập...</Text>
        </View>
      )
    }

    if (isDecksError) {
      return (
        <View className="p-6 items-center justify-center bg-surface rounded-3xl border border-border/80 shadow-xs mt-2">
          <AlertCircle size={28} color={theme.colors.error} />
          <Text className="text-xs font-bold text-textPrimary mt-2">Không thể tải bộ thẻ</Text>
          <TouchableOpacity
            className="flex-row items-center bg-primary px-4 py-2 rounded-xl mt-3 gap-1.5"
            onPress={() => refetchDecks()}
          >
            <RefreshCw size={13} color="#ffffff" />
            <Text className="text-xs font-bold text-white">Thử lại</Text>
          </TouchableOpacity>
        </View>
      )
    }

    return (
      <View className="p-6 items-center justify-center bg-surface rounded-3xl border border-border/80 shadow-xs mt-2">
        <View className="w-12 h-12 rounded-2xl bg-primarySoft items-center justify-center mb-3">
          <BookA size={24} color={theme.colors.primary} />
        </View>
        <Text className="text-sm font-bold text-textPrimary text-center">Chưa có bộ thẻ cho chủ đề này</Text>
        <Text className="text-xs text-textSecondary text-center mt-1.5 leading-5 max-w-[270px]">
          Chủ đề này có {lexicalCount} từ vựng cốt lõi đang tiếp tục được bổ sung thêm bộ thẻ. Bạn có thể tra từ điển hoặc chọn chủ đề khác.
        </Text>
        <View className="flex-row gap-2 mt-4">
          <TouchableOpacity
            className="px-4 py-2 bg-surfaceSubtle rounded-xl border border-border/80"
            onPress={() => router.push('/vocabulary/lookup')}
          >
            <Text className="text-xs font-bold text-textPrimary">Tra từ điển</Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="px-4 py-2 bg-primary rounded-xl"
            onPress={() => router.back()}
          >
            <Text className="text-xs font-bold text-white">Chủ đề khác</Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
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
          <Text className="text-[11px] text-textTertiary font-medium">Khung chuẩn năng lực {cefrLevel}</Text>
        </View>
        <View className="w-9" />
      </View>

      <FlatList
        data={decks}
        keyExtractor={(item, index) => item._id || item.id || String(index)}
        contentContainerClassName="p-4 pb-12"
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={renderHeader}
        renderItem={renderDeckItem}
        ListEmptyComponent={renderEmptyState}
      />
    </SafeAreaView>
  )
}
