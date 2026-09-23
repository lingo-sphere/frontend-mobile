// Màn hình chi tiết bộ thẻ flashcard hiển thị danh sách từ vựng và nút bắt đầu ôn tập trên ứng dụng di động
import { useState } from 'react'
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAudioPlayer } from 'expo-audio'
import { ArrowLeft, Play, Layers, Volume2, AlertCircle } from 'lucide-react-native'
import { useDeckDetailQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import type { LexicalItem } from '@/features/vocabulary/schemas/vocabulary.schema'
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

  const renderCardItem = ({ item, index }: { item: LexicalItem; index: number }) => (
    <View className="flex-row items-center bg-surface p-4 rounded-lg border border-border mb-2">
      <View className="w-6 h-6 rounded-full bg-surfaceSubtle items-center justify-center mr-2.5">
        <Text className="text-[11px] font-bold text-textTertiary">{index + 1}</Text>
      </View>
      <View className="flex-1">
        <View className="flex-row items-center flex-wrap gap-1.5 mb-0.5">
          <Text className="text-[15px] font-bold text-textPrimary">{item.word}</Text>
          {item.pronunciation ? (
            <Text className="text-xs text-textTertiary">/{item.pronunciation}/</Text>
          ) : null}
          {item.cefr_level ? (
            <View className="bg-primarySoft px-1.5 py-0.5 rounded">
              <Text className="text-[10px] font-bold text-primary">{item.cefr_level}</Text>
            </View>
          ) : null}
        </View>
        <Text className="text-[13px] text-textSecondary">
          {item.primary_meaning?.sm || item.primary_meaning?.d || 'Đang cập nhật nghĩa'}
        </Text>
      </View>
      <TouchableOpacity
        className="p-2 rounded-sm bg-surfaceSubtle ml-2"
        onPress={() => handlePlayWord(item.word)}
        activeOpacity={0.7}
      >
        <Volume2 size={18} color={theme.colors.primary} />
      </TouchableOpacity>
    </View>
  )

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-6 py-4 bg-surface border-b border-border">
        <TouchableOpacity
          className="p-1"
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text className="text-base font-bold text-textPrimary" numberOfLines={1}>
          {deck?.name || deck?.name_vi || 'Chi tiết bộ thẻ'}
        </Text>
        <View style={{ width: 22 }} />
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center p-8">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="text-sm text-textSecondary mt-2">Đang tải nội dung bộ thẻ...</Text>
        </View>
      ) : isError || !deck ? (
        <View className="flex-1 items-center justify-center p-8">
          <AlertCircle size={36} color={theme.colors.error} />
          <Text className="text-[15px] font-semibold text-error mt-2 mb-3">Không thể tải thông tin bộ thẻ</Text>
          <TouchableOpacity className="bg-primary px-4 py-2 rounded-lg" onPress={() => refetch()}>
            <Text className="text-white font-semibold">Thử lại</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View className="flex-row bg-surface p-4 mx-6 mt-4 rounded-xl border border-border">
            <View className="w-[52px] h-[52px] rounded-lg bg-streakSoft items-center justify-center mr-3">
              <Layers size={28} color={theme.colors.streak} />
            </View>
            <View className="flex-1">
              <Text className="text-[17px] font-bold text-textPrimary">{deck.name || deck.name_vi}</Text>
              <Text className="text-xs text-textSecondary mt-0.5 leading-4">
                {deck.description || deck.description_vi || 'Bộ từ vựng phục vụ luyện thi và giao tiếp'}
              </Text>
              <View className="flex-row gap-1.5 mt-2">
                <View className="bg-surfaceSubtle px-2 py-0.5 rounded-sm">
                  <Text className="text-[11px] font-semibold text-textSecondary">{cards.length} thẻ từ vựng</Text>
                </View>
                {deck.cefr_level ? (
                  <View className="bg-primarySoft px-2 py-0.5 rounded-sm">
                    <Text className="text-[11px] font-semibold text-primary">
                      {deck.cefr_level}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          </View>

          <View className="px-6 pt-4 pb-1">
            <Text className="text-[15px] font-bold text-textPrimary">Danh sách từ ({cards.length})</Text>
          </View>

          <FlatList
            data={cards}
            renderItem={renderCardItem}
            keyExtractor={(item, index) => item._id || item.id || `card-${index}`}
            contentContainerClassName="px-6 pb-[90px]"
            ListEmptyComponent={
              <Text className="text-[13px] text-textTertiary text-center mt-5">Chưa có thẻ từ vựng nào trong bộ này</Text>
            }
          />

          <View className="absolute bottom-0 left-0 right-0 bg-surface px-6 py-4 border-t border-border">
            <TouchableOpacity
              className={`bg-primary h-12 rounded-lg flex-row items-center justify-center ${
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
              <Text className="text-[15px] font-bold text-white">Bắt đầu học thẻ nhớ</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </SafeAreaView>
  )
}
