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
import { Layers, Flame, BookA, Sparkles, ChevronRight, Bookmark, FolderOpen } from 'lucide-react-native'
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
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView
        contentContainerClassName="px-6 pt-4 pb-12"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
        }
      >
        <View className="mb-4">
          <Text className="text-[22px] font-bold text-textPrimary">Sổ Từ Vựng & Flashcards</Text>
          <Text className="text-[13px] text-textSecondary mt-0.5 leading-[18px]">
            Ghi nhớ từ vựng sâu với thuật toán lặp lại ngắt quãng Spaced Repetition (SRS)
          </Text>
        </View>

        <View className="flex-row gap-2 mb-6">
          <TouchableOpacity
            className="flex-1 bg-card rounded-lg py-3 items-center border border-border"
            onPress={() => router.push('/vocabulary/notebook')}
            activeOpacity={0.8}
          >
            <View className="w-[38px] h-[38px] rounded-full items-center justify-center mb-1.5 bg-primaryLight">
              <Bookmark size={18} color={theme.colors.primary} />
            </View>
            <Text className="text-[11px] font-bold text-textPrimary">Sổ tay từ</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 bg-card rounded-lg py-3 items-center border border-border"
            onPress={() => router.push('/vocabulary/lookup')}
            activeOpacity={0.8}
          >
            <View className="w-[38px] h-[38px] rounded-full items-center justify-center mb-1.5 bg-[#fef3c7]">
              <BookA size={18} color="#d97706" />
            </View>
            <Text className="text-[11px] font-bold text-textPrimary">Tra từ điển</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 bg-card rounded-lg py-3 items-center border border-border"
            onPress={() => router.push('/vocabulary/topics')}
            activeOpacity={0.8}
          >
            <View className="w-[38px] h-[38px] rounded-full items-center justify-center mb-1.5 bg-[#ecfdf5]">
              <FolderOpen size={18} color="#059669" />
            </View>
            <Text className="text-[11px] font-bold text-textPrimary">Chủ đề từ</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 bg-card rounded-lg py-3 items-center border border-border"
            onPress={() => router.push('/vocabulary/ipa')}
            activeOpacity={0.8}
          >
            <View className="w-[38px] h-[38px] rounded-full items-center justify-center mb-1.5 bg-[#e0e7ff]">
              <Sparkles size={18} color="#4f46e5" />
            </View>
            <Text className="text-[11px] font-bold text-textPrimary">Bảng IPA</Text>
          </TouchableOpacity>
        </View>

        <View className="flex-row items-center bg-streakSoft rounded-xl p-4 border border-[#fed7aa] mb-6">
          <View className="w-12 h-12 rounded-lg bg-[#ffedd5] items-center justify-center mr-2.5">
            <Flame size={28} color={theme.colors.streak} />
          </View>
          <View className="flex-1">
            <Text className="text-[15px] font-bold text-streak">Ôn tập ngắt quãng hôm nay</Text>
            <Text className="text-[11px] text-textSecondary mt-0.5 leading-[15px]">Luyện tập thẻ nhớ giúp chuyển từ vựng vào trí nhớ dài hạn</Text>
          </View>
          <TouchableOpacity
            className="bg-streak px-3 py-1.5 rounded-lg ml-1.5"
            activeOpacity={0.85}
            onPress={() => {
              if (decks.length > 0 && decks[0]?._id) {
                router.push({
                  pathname: '/vocabulary/srs-review',
                  params: { deckId: decks[0]._id },
                })
              }
            }}
          >
            <Text className="text-white text-xs font-bold">Bắt đầu</Text>
          </TouchableOpacity>
        </View>

        <View className="mt-2 mb-2">
          <Text className="text-[17px] font-bold text-textPrimary">Chủ đề từ vựng (Topics)</Text>
        </View>

        {topicsLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : topics.length > 0 ? (
          <View className="flex-row flex-wrap gap-2 mb-4">
            {topics.slice(0, 6).map((topic) => (
              <View key={topic._id} className="w-[48.5%] bg-surface p-4 rounded-lg border border-border items-center">
                <View className="w-10 h-10 rounded-full bg-primarySoft items-center justify-center mb-1.5">
                  <BookA size={20} color={theme.colors.primary} />
                </View>
                <Text className="text-sm font-semibold text-textPrimary text-center" numberOfLines={1}>
                  {topic.name_vi || topic.name_en}
                </Text>
                <Text className="text-[11px] text-textTertiary mt-0.5">{topic.lexical_count} từ vựng</Text>
              </View>
            ))}
          </View>
        ) : (
          <Text className="text-[13px] text-textTertiary text-center my-3">Chưa có chủ đề từ vựng</Text>
        )}

        <View className="mt-2 mb-2">
          <Text className="text-[17px] font-bold text-textPrimary">Bộ thẻ Flashcards cộng đồng</Text>
        </View>

        {decksLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : decks.length > 0 ? (
          decks.slice(0, 5).map((deck) => (
            <TouchableOpacity
              key={deck._id}
              className="flex-row items-center bg-surface p-4 rounded-lg border border-border mb-2"
              activeOpacity={0.8}
              onPress={() =>
                router.push({
                  pathname: '/vocabulary/[deckId]',
                  params: { deckId: deck._id },
                })
              }
            >
              <View className="w-10 h-10 rounded-sm bg-streakSoft items-center justify-center mr-2.5">
                <Layers size={22} color={theme.colors.streak} />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-bold text-textPrimary" numberOfLines={1}>
                  {deck.name || deck.name_vi || 'Bộ từ vựng'}
                </Text>
                <Text className="text-xs text-textTertiary mt-0.5">
                  {deck.card_count || deck.total_cards || 0} thẻ • Trình độ {deck.cefr_level || 'A2-B1'}
                </Text>
              </View>
              <View className="p-2 bg-surfaceSubtle rounded-sm">
                <Bookmark size={16} color={theme.colors.primary} />
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <Text className="text-[13px] text-textTertiary text-center my-3">Chưa có bộ thẻ flashcard</Text>
        )}

        <View className="mt-4">
          <TouchableOpacity
            className="flex-row items-center bg-surface p-4 rounded-xl border border-border"
            onPress={() => router.push('/vocabulary/ipa')}
            activeOpacity={0.8}
          >
            <Sparkles size={24} color={theme.colors.ai} />
            <View className="flex-1 ml-3 mr-2">
              <Text className="text-sm font-bold text-textPrimary">Bảng Phiên Âm IPA Chuẩn</Text>
              <Text className="text-[11px] text-textSecondary mt-0.5">44 âm tiết nguyên âm & phụ âm kèm phát âm mẫu US/UK</Text>
            </View>
            <ChevronRight size={20} color={theme.colors.textTertiary} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
