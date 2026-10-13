// Màn hình chi tiết bộ thẻ flashcard hiển thị danh sách từ vựng và nút bắt đầu ôn tập trên ứng dụng di động
import { useState } from 'react'
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAudioPlayer } from 'expo-audio'
import { ArrowLeft, Play, Layers, Volume2, AlertCircle } from 'lucide-react-native'
import { useDeckDetailQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import { getCardDisplayInfo, type LexicalItem } from '@/features/vocabulary/schemas/vocabulary.schema'
import { theme } from '@/styles/theme'

export default function DeckDetailScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ deckId: string }>()
  const deckId = params.deckId || ''

  const { data: deck, isLoading, isError, refetch } = useDeckDetailQuery(deckId)
  const [activeAudio, setActiveAudio] = useState<string | null>(null)
  const player = useAudioPlayer(activeAudio)

  const cards: LexicalItem[] = deck?.cards || []

  const handlePlayWord = (word?: string) => {
    if (!word) return
    const audioUrl = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(word)}&type=2`
    setActiveAudio(audioUrl)
    player.replace(audioUrl)
    player.play()
  }

  const renderCardItem = ({ item, index }: { item: LexicalItem; index: number }) => {
    const cardInfo = getCardDisplayInfo(item)

    return (
      <View className="flex-row items-center bg-surface p-4 rounded-2xl border border-primary/10 mb-2.5 shadow-sm">
        <View className="w-7 h-7 rounded-full bg-primarySoft items-center justify-center mr-3 border border-primary/15">
          <Text className="text-xs font-black text-primary">{index + 1}</Text>
        </View>
        <View className="flex-1">
          <View className="flex-row items-center flex-wrap gap-1.5 mb-1">
            <Text className="text-base font-bold text-textPrimary">{cardInfo.word}</Text>
            {cardInfo.pronunciation ? (
              <Text className="text-xs text-textSecondary font-mono">/{cardInfo.pronunciation}/</Text>
            ) : null}
            {cardInfo.cefrLevel ? (
              <View className="bg-primarySoft px-2 py-0.5 rounded-md border border-primary/20">
                <Text className="text-[10px] font-bold text-primary">{cardInfo.cefrLevel}</Text>
              </View>
            ) : null}
          </View>
          <Text className="text-xs text-textSecondary leading-relaxed">
            {cardInfo.meaning || 'Đang cập nhật nghĩa'}
          </Text>
        </View>
        <TouchableOpacity
          className="w-9 h-9 rounded-xl bg-primarySoft items-center justify-center ml-2 border border-primary/20"
          onPress={() => handlePlayWord(cardInfo.word)}
          activeOpacity={0.7}
        >
          <Volume2 size={18} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-3.5 bg-surface border-b border-primary/10">
        <TouchableOpacity
          className="w-10 h-10 rounded-full items-center justify-center bg-surfaceSubtle border border-primary/10"
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-3">
          <Text className="text-lg font-bold text-textPrimary" numberOfLines={1}>
            {deck?.name || deck?.name_vi || 'Chi tiết bộ thẻ'}
          </Text>
          <Text className="text-xs text-textSecondary font-medium">{cards.length} thẻ từ vựng</Text>
        </View>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center p-8">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="text-sm font-medium text-textSecondary mt-3">Đang tải nội dung bộ thẻ...</Text>
        </View>
      ) : isError || !deck ? (
        <View className="flex-1 items-center justify-center p-8">
          <View className="w-14 h-14 rounded-2xl bg-error/10 items-center justify-center mb-3">
            <AlertCircle size={28} color={theme.colors.error} />
          </View>
          <Text className="text-base font-bold text-textPrimary mb-1">Không thể tải thông tin bộ thẻ</Text>
          <Text className="text-xs text-textSecondary text-center mb-4">Vui lòng kiểm tra lại kết nối mạng.</Text>
          <TouchableOpacity className="bg-primary px-5 py-2.5 rounded-xl shadow-sm" onPress={() => refetch()}>
            <Text className="text-white text-sm font-bold">Thử lại</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View className="flex-row bg-surface p-4 mx-4 mt-4 rounded-3xl border border-primary/10 shadow-sm">
            <View className="w-14 h-14 rounded-2xl bg-streakSoft items-center justify-center mr-3.5 border border-streak/20">
              <Layers size={28} color={theme.colors.streak} />
            </View>
            <View className="flex-1">
              <Text className="text-base font-bold text-textPrimary">{deck.name || deck.name_vi}</Text>
              <Text className="text-xs text-textSecondary mt-1 leading-snug">
                {deck.description || deck.description_vi || 'Bộ từ vựng phục vụ luyện thi và giao tiếp'}
              </Text>
              <View className="flex-row gap-2 mt-2.5">
                <View className="bg-surfaceSubtle px-2.5 py-1 rounded-full border border-primary/10">
                  <Text className="text-[11px] font-bold text-textSecondary">{cards.length} thẻ từ vựng</Text>
                </View>
                {deck.cefr_level ? (
                  <View className="bg-primarySoft px-2.5 py-1 rounded-full border border-primary/20">
                    <Text className="text-[11px] font-bold text-primary">
                      {deck.cefr_level}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          </View>

          <View className="px-4 pt-4 pb-2">
            <Text className="text-sm font-bold text-textPrimary">Danh sách thẻ từ ({cards.length})</Text>
          </View>

          <FlatList
            data={cards}
            renderItem={renderCardItem}
            keyExtractor={(item, index) => item._id || `card-${index}`}
            contentContainerClassName="px-4 pb-28"
            ListEmptyComponent={
              <View className="py-12 items-center">
                <Text className="text-xs text-textSecondary text-center">Chưa có thẻ từ vựng nào trong bộ này</Text>
              </View>
            }
          />

          <View className="absolute bottom-0 left-0 right-0 bg-surface px-4 py-4 border-t border-primary/10 shadow-lg">
            <TouchableOpacity
              className={`bg-primary py-4 rounded-2xl flex-row items-center justify-center shadow-md ${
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
              <Play size={18} color="#ffffff" fill="#ffffff" style={{ marginRight: 8 }} />
              <Text className="text-base font-bold text-white">Bắt đầu học thẻ nhớ</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </SafeAreaView>
  )
}
