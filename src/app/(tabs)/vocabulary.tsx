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
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView
        contentContainerClassName="px-5 pt-3 pb-12"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
        }
      >
        <View className="mb-4">
          <Text className="text-xl font-extrabold text-textPrimary tracking-tight">Sổ Từ Vựng & Flashcards</Text>
          <Text className="text-xs text-textTertiary mt-0.5 leading-4">
            Ghi nhớ từ vựng sâu với thuật toán lặp lại ngắt quãng Spaced Repetition (SRS)
          </Text>
        </View>

        <View className="flex-row gap-2 mb-5">
          <TouchableOpacity
            className="flex-1 bg-surface rounded-2xl py-3.5 items-center border border-border shadow-xs"
            onPress={() => router.push('/vocabulary/notebook')}
            activeOpacity={0.8}
          >
            <View className="w-10 h-10 rounded-full items-center justify-center mb-1.5 bg-primarySoft">
              <Bookmark size={18} color={theme.colors.primary} />
            </View>
            <Text className="text-xs font-bold text-textPrimary">Sổ tay từ</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 bg-surface rounded-2xl py-3.5 items-center border border-border shadow-xs"
            onPress={() => router.push('/vocabulary/lookup')}
            activeOpacity={0.8}
          >
            <View className="w-10 h-10 rounded-full items-center justify-center mb-1.5 bg-[#fef3c7]">
              <BookA size={18} color="#d97706" />
            </View>
            <Text className="text-xs font-bold text-textPrimary">Tra từ điển</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 bg-surface rounded-2xl py-3.5 items-center border border-border shadow-xs"
            onPress={() => router.push('/vocabulary/topics')}
            activeOpacity={0.8}
          >
            <View className="w-10 h-10 rounded-full items-center justify-center mb-1.5 bg-successSoft">
              <FolderOpen size={18} color={theme.colors.success} />
            </View>
            <Text className="text-xs font-bold text-textPrimary">Chủ đề từ</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 bg-surface rounded-2xl py-3.5 items-center border border-border shadow-xs"
            onPress={() => router.push('/vocabulary/ipa')}
            activeOpacity={0.8}
          >
            <View className="w-10 h-10 rounded-full items-center justify-center mb-1.5 bg-aiSoft">
              <Sparkles size={18} color={theme.colors.ai} />
            </View>
            <Text className="text-xs font-bold text-textPrimary">Bảng IPA</Text>
          </TouchableOpacity>
        </View>

        <View className="flex-row items-center bg-surface rounded-3xl p-4 border border-[#fed7aa] shadow-sm mb-5">
          <View className="w-12 h-12 rounded-2xl bg-streakSoft items-center justify-center mr-3 border border-[#fed7aa]">
            <Flame size={26} color={theme.colors.streak} />
          </View>
          <View className="flex-1 mr-2">
            <Text className="text-sm font-extrabold text-streak">Ôn tập ngắt quãng hôm nay</Text>
            <Text className="text-xs text-textSecondary mt-0.5 leading-4">
              Luyện tập thẻ nhớ giúp chuyển từ vựng vào trí nhớ dài hạn
            </Text>
          </View>
          <TouchableOpacity
            className="bg-streak px-3.5 py-2 rounded-xl flex-row items-center gap-1 shadow-xs"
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
            <ArrowRight size={13} color="#ffffff" />
          </TouchableOpacity>
        </View>

        <View className="mb-2.5">
          <Text className="text-base font-extrabold text-textPrimary">Chủ đề từ vựng (Topics)</Text>
        </View>

        {topicsLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : topics.length > 0 ? (
          <View className="flex-row flex-wrap gap-2.5 mb-5">
            {topics.slice(0, 6).map((topic) => (
              <View
                key={topic._id}
                className="w-[48.5%] bg-surface p-4 rounded-2xl border border-border items-center shadow-xs"
              >
                <View className="w-11 h-11 rounded-2xl bg-primarySoft items-center justify-center mb-2">
                  <BookA size={20} color={theme.colors.primary} />
                </View>
                <Text className="text-xs font-bold text-textPrimary text-center" numberOfLines={1}>
                  {topic.name_vi || topic.name_en}
                </Text>
                <View className="bg-surfaceSubtle px-2 py-0.5 rounded-full mt-1.5 border border-borderLight">
                  <Text className="text-[10px] font-semibold text-textTertiary">{topic.lexical_count} từ vựng</Text>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <Text className="text-xs text-textTertiary text-center my-3">Chưa có chủ đề từ vựng</Text>
        )}

        <View className="mb-2.5">
          <Text className="text-base font-extrabold text-textPrimary">Bộ thẻ Flashcards cộng đồng</Text>
        </View>

        {decksLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : decks.length > 0 ? (
          <View className="gap-2.5 mb-5">
            {decks.slice(0, 5).map((deck) => (
              <TouchableOpacity
                key={deck._id}
                className="flex-row items-center bg-surface p-4 rounded-2xl border border-border shadow-xs"
                activeOpacity={0.8}
                onPress={() =>
                  router.push({
                    pathname: '/vocabulary/[deckId]',
                    params: { deckId: deck._id },
                  })
                }
              >
                <View className="w-11 h-11 rounded-2xl bg-streakSoft items-center justify-center mr-3 border border-[#fed7aa]">
                  <Layers size={22} color={theme.colors.streak} />
                </View>
                <View className="flex-1 mr-2">
                  <Text className="text-sm font-bold text-textPrimary" numberOfLines={1}>
                    {deck.name || deck.name_vi || 'Bộ từ vựng'}
                  </Text>
                  <View className="flex-row items-center gap-2 mt-1">
                    <Text className="text-xs text-textTertiary">
                      {deck.card_count || deck.total_cards || 0} thẻ
                    </Text>
                    <View className="w-1 h-1 rounded-full bg-border" />
                    <View className="bg-primarySoft px-1.5 py-0.5 rounded">
                      <Text className="text-[10px] font-bold text-primary">{deck.cefr_level || 'A2-B1'}</Text>
                    </View>
                  </View>
                </View>
                <View className="p-2 bg-surfaceSubtle rounded-xl border border-borderLight">
                  <Bookmark size={15} color={theme.colors.primary} />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <Text className="text-xs text-textTertiary text-center my-3">Chưa có bộ thẻ flashcard</Text>
        )}

        <TouchableOpacity
          className="flex-row items-center bg-surface p-4 rounded-3xl border border-border shadow-xs"
          onPress={() => router.push('/vocabulary/ipa')}
          activeOpacity={0.8}
        >
          <View className="w-11 h-11 rounded-2xl bg-aiSoft items-center justify-center mr-3 border border-[#e9d5ff]">
            <Sparkles size={22} color={theme.colors.ai} />
          </View>
          <View className="flex-1 mr-2">
            <Text className="text-sm font-bold text-textPrimary">Bảng Phiên Âm IPA Chuẩn Quốc Tế</Text>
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
