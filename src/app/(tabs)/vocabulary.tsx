// Màn hình sổ từ vựng, bộ thẻ flashcard SRS và các chủ đề từ vựng tiếng Anh trên ứng dụng di động
import { useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Layers, Flame, BookA, Sparkles, ChevronRight, Bookmark, FolderOpen, ArrowRight } from 'lucide-react-native'
import { useRouter } from 'expo-router'
import { usePublicDecksQuery, useTopicsQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import { theme } from '@/styles/theme'

export default function VocabularyScreen() {
  const router = useRouter()
  const { data: decks = [], isLoading: decksLoading, refetch: refetchDecks } = usePublicDecksQuery()
  const { data: topics = [], isLoading: topicsLoading, refetch: refetchTopics } = useTopicsQuery()

  const [refreshing, setRefreshing] = useState(false)

  const onRefresh = async () => {
    setRefreshing(true)
    await Promise.all([refetchDecks(), refetchTopics()])
    setRefreshing(false)
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerClassName="px-5 pt-3 pb-28"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
        }
      >
        <View className="mb-5">
          <Text className="text-2xl font-black text-textPrimary tracking-tight">Sổ Từ Vựng & Flashcards</Text>
          <Text className="text-xs text-textTertiary mt-1 leading-5">
            Ghi nhớ từ vựng sâu với thuật toán lặp lại ngắt quãng Spaced Repetition (SRS)
          </Text>
        </View>

        <View className="flex-row gap-2.5 mb-5">
          <TouchableOpacity
            className="flex-1 bg-surface rounded-2xl py-3.5 items-center border border-border/80 shadow-xs"
            onPress={() => router.push('/vocabulary/notebook')}
            activeOpacity={0.8}
          >
            <View className="w-11 h-11 rounded-2xl items-center justify-center mb-1.5 bg-primarySoft">
              <Bookmark size={20} color={theme.colors.primary} />
            </View>
            <Text className="text-xs font-bold text-textPrimary">Sổ tay từ</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 bg-surface rounded-2xl py-3.5 items-center border border-border/80 shadow-xs"
            onPress={() => router.push('/vocabulary/lookup')}
            activeOpacity={0.8}
          >
            <View className="w-11 h-11 rounded-2xl items-center justify-center mb-1.5 bg-amber-50">
              <BookA size={20} color={theme.colors.warning} />
            </View>
            <Text className="text-xs font-bold text-textPrimary">Tra từ điển</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 bg-surface rounded-2xl py-3.5 items-center border border-border/80 shadow-xs"
            onPress={() => router.push('/vocabulary/topics')}
            activeOpacity={0.8}
          >
            <View className="w-11 h-11 rounded-2xl items-center justify-center mb-1.5 bg-successSoft">
              <FolderOpen size={20} color={theme.colors.success} />
            </View>
            <Text className="text-xs font-bold text-textPrimary">Chủ đề từ</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 bg-surface rounded-2xl py-3.5 items-center border border-border/80 shadow-xs"
            onPress={() => router.push('/vocabulary/ipa')}
            activeOpacity={0.8}
          >
            <View className="w-11 h-11 rounded-2xl items-center justify-center mb-1.5 bg-aiSoft">
              <Sparkles size={20} color={theme.colors.ai} />
            </View>
            <Text className="text-xs font-bold text-textPrimary">Bảng IPA</Text>
          </TouchableOpacity>
        </View>

        <View className="bg-surface rounded-3xl p-5 border border-streak/20 shadow-xs mb-6">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2.5">
              <View className="w-11 h-11 rounded-2xl bg-streakSoft items-center justify-center">
                <Flame size={24} color={theme.colors.streak} />
              </View>
              <View>
                <Text className="text-sm font-black text-streak tracking-wide uppercase">Ôn tập SRS hôm nay</Text>
                <Text className="text-xs text-textSecondary mt-0.5">
                  Chuyển từ vựng vào vùng trí nhớ dài hạn
                </Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            className="bg-streak py-3 rounded-2xl flex-row items-center justify-center gap-2 shadow-xs mt-1"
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
            <Text className="text-white text-sm font-bold">Bắt đầu ôn tập</Text>
            <ArrowRight size={15} color="#ffffff" />
          </TouchableOpacity>
        </View>

        <View className="flex-row justify-between items-center mb-3">
          <Text className="text-base font-extrabold text-textPrimary tracking-tight">Chủ đề từ vựng (Topics)</Text>
          <TouchableOpacity onPress={() => router.push('/vocabulary/topics')}>
            <Text className="text-xs font-bold text-primary">Xem tất cả</Text>
          </TouchableOpacity>
        </View>

        {topicsLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : topics.length > 0 ? (
          <View className="flex-row flex-wrap gap-2.5 mb-6">
            {topics.slice(0, 6).map((topic) => (
              <TouchableOpacity
                key={topic._id}
                className="w-[48.5%] bg-surface p-4 rounded-3xl border border-border/80 items-center shadow-xs"
                onPress={() =>
                  router.push({
                    pathname: '/vocabulary/topic/[topicId]',
                    params: {
                      topicId: topic._id || topic.id || '',
                      title: topic.name_vi || topic.name_en || '',
                      name_en: topic.name_en || '',
                      name_vi: topic.name_vi || '',
                      cefr_level: topic.cefr_level || 'A1',
                      description_vi: topic.description_vi || '',
                      lexical_count: String(topic.lexical_count || 0),
                    },
                  })
                }
                activeOpacity={0.8}
              >
                <View className="w-12 h-12 rounded-2xl bg-primarySoft items-center justify-center mb-2.5">
                  <BookA size={22} color={theme.colors.primary} />
                </View>
                <Text className="text-xs font-bold text-textPrimary text-center" numberOfLines={1}>
                  {topic.name_vi || topic.name_en}
                </Text>
                <View className="bg-surfaceSubtle px-2.5 py-0.5 rounded-full mt-1.5">
                  <Text className="text-[10px] font-bold text-textTertiary">{topic.lexical_count} từ vựng</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <Text className="text-xs text-textTertiary text-center my-4">Chưa có chủ đề từ vựng</Text>
        )}

        <View className="flex-row justify-between items-center mb-3">
          <Text className="text-base font-extrabold text-textPrimary tracking-tight">Bộ thẻ Flashcards cộng đồng</Text>
        </View>

        {decksLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : decks.length > 0 ? (
          <View className="gap-2.5 mb-6">
            {decks.slice(0, 5).map((deck, idx) => {
              const currentDeckId = deck._id || deck.id || String(idx)
              return (
                <TouchableOpacity
                  key={currentDeckId}
                  className="flex-row items-center bg-surface p-4 rounded-3xl border border-border/80 shadow-xs"
                  activeOpacity={0.88}
                  onPress={() =>
                    router.push({
                      pathname: '/vocabulary/[deckId]',
                      params: { deckId: currentDeckId },
                    })
                  }
                >
                <View className="w-12 h-12 rounded-2xl bg-streakSoft items-center justify-center mr-3.5">
                  <Layers size={22} color={theme.colors.streak} />
                </View>
                <View className="flex-1 mr-2">
                  <Text className="text-sm font-extrabold text-textPrimary" numberOfLines={1}>
                    {deck.name || deck.name_vi || 'Bộ từ vựng'}
                  </Text>
                  <View className="flex-row items-center gap-2 mt-1.5">
                    <Text className="text-xs text-textTertiary font-medium">
                      {deck.card_count || deck.total_cards || 0} thẻ
                    </Text>
                    <View className="w-1 h-1 rounded-full bg-border" />
                    <View className="bg-primarySoft px-2 py-0.5 rounded-md">
                      <Text className="text-[10px] font-extrabold text-primary">{deck.cefr_level || 'A2-B1'}</Text>
                    </View>
                  </View>
                </View>
                <View className="p-2.5 bg-surfaceSubtle rounded-2xl">
                  <ChevronRight size={16} color={theme.colors.textTertiary} />
                </View>
              </TouchableOpacity>
            )
          })}
          </View>
        ) : (
          <Text className="text-xs text-textTertiary text-center my-4">Chưa có bộ thẻ flashcard</Text>
        )}

        <TouchableOpacity
          className="flex-row items-center bg-surface p-4 rounded-3xl border border-ai/20 shadow-xs"
          onPress={() => router.push('/vocabulary/ipa')}
          activeOpacity={0.88}
        >
          <View className="w-12 h-12 rounded-2xl bg-aiSoft items-center justify-center mr-3.5">
            <Sparkles size={22} color={theme.colors.ai} />
          </View>
          <View className="flex-1 mr-2">
            <Text className="text-sm font-extrabold text-textPrimary">Bảng Phiên Âm IPA Chuẩn Quốc Tế</Text>
            <Text className="text-xs text-textSecondary mt-0.5 leading-4">
              44 âm tiết nguyên âm & phụ âm kèm phát âm mẫu US/UK
            </Text>
          </View>
          <ChevronRight size={18} color={theme.colors.textTertiary} />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}
