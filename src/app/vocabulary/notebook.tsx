// Màn hình Sổ tay từ vựng cá nhân hiển thị danh sách các từ đã lưu, phát âm và xóa từ
import React, { useState, useEffect, useCallback } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useAudioPlayer } from 'expo-audio'
import {
  ArrowLeft,
  Bookmark,
  Search,
  Volume2,
  Trash2,
  BookOpen,
  Sparkles,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  vocabularyService,
  type SavedMeaningItem,
} from '@/features/vocabulary/services/vocabulary.service'

const ITEMS_PER_PAGE = 20

function SavedItemCard({
  item,
  onUnsave,
  isUnsaving,
}: {
  item: SavedMeaningItem
  onUnsave: (item: SavedMeaningItem) => void
  isUnsaving: boolean
}) {
  const [activeAudio, setActiveAudio] = useState<string | null>(null)
  const player = useAudioPlayer(activeAudio)

  const handlePlay = (url?: string) => {
    if (!url) return
    setActiveAudio(url)
    player.replace(url)
    player.play()
  }

  return (
    <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-sm">
      <View className="flex-row justify-between items-start">
        <View className="flex-1 mr-2">
          <Text className="text-lg font-black text-primary tracking-tight">{item.word}</Text>
          {item.ipa ? <Text className="text-xs text-textTertiary font-mono mt-0.5">/{item.ipa}/</Text> : null}
          <View className="flex-row gap-1.5 mt-1.5">
            {item.part_of_speech ? (
              <View className="bg-primarySoft px-2 py-0.5 rounded-md border border-primary/20">
                <Text className="text-[10px] font-extrabold text-primary">{item.part_of_speech}</Text>
              </View>
            ) : null}
            {item.cefr ? (
              <View className="bg-successSoft px-2 py-0.5 rounded-md border border-success/20">
                <Text className="text-[10px] font-extrabold text-success">{item.cefr}</Text>
              </View>
            ) : null}
          </View>
        </View>

        <TouchableOpacity
          onPress={() => onUnsave(item)}
          disabled={isUnsaving}
          className="w-8 h-8 rounded-xl bg-errorSoft items-center justify-center border border-error/20"
          activeOpacity={0.7}
        >
          {isUnsaving ? (
            <ActivityIndicator size="small" color={theme.colors.error} />
          ) : (
            <Trash2 size={15} color={theme.colors.error} />
          )}
        </TouchableOpacity>
      </View>

      <Text className="text-xs font-bold text-textPrimary mt-2.5 leading-5">{item.meaning}</Text>

      {item.examples && item.examples.length > 0 ? (
        <View className="mt-2.5 bg-surfaceSubtle rounded-xl p-3 gap-1 border border-border/60">
          {item.examples.slice(0, 2).map((ex, idx) => (
            <View key={idx} className="gap-0.5">
              <Text className="text-xs italic text-textSecondary leading-5">"{ex.en}"</Text>
              {ex.vi ? <Text className="text-[11px] text-textTertiary">{ex.vi}</Text> : null}
            </View>
          ))}
        </View>
      ) : null}

      <View className="flex-row justify-between items-center mt-3 pt-2.5 border-t border-border/60">
        <View className="flex-row gap-1.5">
          {item.audio_us ? (
            <TouchableOpacity
              className="flex-row items-center bg-primarySoft px-2.5 py-1 rounded-lg gap-1 border border-primary/20"
              onPress={() => handlePlay(item.audio_us)}
              activeOpacity={0.7}
            >
              <Volume2 size={13} color={theme.colors.primary} />
              <Text className="text-[11px] font-extrabold text-primary">US</Text>
            </TouchableOpacity>
          ) : null}
          {item.audio_uk ? (
            <TouchableOpacity
              className="flex-row items-center bg-primarySoft px-2.5 py-1 rounded-lg gap-1 border border-primary/20"
              onPress={() => handlePlay(item.audio_uk)}
              activeOpacity={0.7}
            >
              <Volume2 size={13} color={theme.colors.primary} />
              <Text className="text-[11px] font-extrabold text-primary">UK</Text>
            </TouchableOpacity>
          ) : null}
        </View>
        <Text className="text-[10px] text-textTertiary font-medium">
          {new Date(item.saved_at).toLocaleDateString('vi-VN')}
        </Text>
      </View>
    </View>
  )
}

export default function VocabularyNotebookScreen() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const user = useAuthStore((state) => state.user)
  const userId = user?.user_id

  const [savedItems, setSavedItems] = useState<SavedMeaningItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [unsavingId, setUnsavingId] = useState<string | null>(null)

  const fetchSavedWords = useCallback(async (pageNum: number) => {
    if (!isAuthenticated) {
      setSavedItems([])
      setTotalItems(0)
      setIsLoading(false)
      return
    }

    try {
      setIsLoading(true)
      const res = await vocabularyService.getSavedVocabulary({
        page: pageNum,
        limit: ITEMS_PER_PAGE,
      })
      setSavedItems(res.items || [])
      setTotalItems(res.pagination?.total || 0)
    } catch {
      Alert.alert('Lỗi', 'Không thể tải danh sách từ vựng đã lưu')
    } finally {
      setIsLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    fetchSavedWords(page)
  }, [fetchSavedWords, page])

  const handleUnsave = (item: SavedMeaningItem) => {
    if (!userId) {
      Alert.alert('Yêu cầu đăng nhập', 'Vui lòng đăng nhập để thao tác')
      return
    }

    Alert.alert(
      'Bỏ lưu từ',
      `Bạn có chắc chắn muốn xóa "${item.word}" khỏi sổ tay?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            try {
              setUnsavingId(item.saved_id)
              await vocabularyService.unsaveVocabulary(
                userId,
                item.lexical_item_id,
                item.meaning_index,
              )
              setSavedItems((prev) => prev.filter((i) => i.saved_id !== item.saved_id))
              setTotalItems((prev) => Math.max(0, prev - 1))
            } catch {
              Alert.alert('Lỗi', 'Không thể bỏ lưu từ này')
            } finally {
              setUnsavingId(null)
            }
          },
        },
      ],
    )
  }

  const filteredItems = searchQuery.trim()
    ? savedItems.filter(
        (it) =>
          it.word.toLowerCase().includes(searchQuery.toLowerCase()) ||
          it.meaning.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : savedItems

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-2.5">
          <Text className="text-base font-black text-textPrimary">Sổ tay từ vựng</Text>
          <Text className="text-[11px] text-textTertiary font-medium">{totalItems} từ đã lưu</Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push('/vocabulary/lookup')}
          className="w-9 h-9 rounded-xl bg-primarySoft items-center justify-center border border-primary/20"
          activeOpacity={0.7}
        >
          <Search size={18} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      <View className="px-4 py-3 bg-surface border-b border-border/60">
        <View className="flex-row items-center bg-surfaceSubtle border border-border/80 rounded-2xl px-3.5 h-11">
          <Search size={16} color={theme.colors.textTertiary} />
          <TextInput
            className="flex-1 ml-2 text-xs text-textPrimary"
            placeholder="Tìm kiếm từ đã lưu trong sổ tay..."
            placeholderTextColor={theme.colors.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            clearButtonMode="while-editing"
          />
        </View>
      </View>

      {!isAuthenticated ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-16 h-16 rounded-3xl bg-surfaceSubtle items-center justify-center mb-4 border border-border">
            <Bookmark size={30} color={theme.colors.textTertiary} />
          </View>
          <Text className="text-base font-bold text-textPrimary">Chưa đăng nhập</Text>
          <Text className="text-xs text-textSecondary text-center mt-2 leading-5 max-w-[280px]">
            Vui lòng đăng nhập để xem và quản lý sổ tay từ vựng cá nhân của bạn.
          </Text>
          <TouchableOpacity
            className="bg-primary px-6 py-3 rounded-2xl mt-5 shadow-sm"
            onPress={() => router.push('/(auth)/login')}
            activeOpacity={0.85}
          >
            <Text className="text-primaryForeground text-xs font-bold">Đăng nhập ngay</Text>
          </TouchableOpacity>
        </View>
      ) : isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-2 text-xs text-textSecondary font-medium">Đang tải sổ tay từ vựng...</Text>
        </View>
      ) : filteredItems.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-16 h-16 rounded-3xl bg-surfaceSubtle items-center justify-center mb-4 border border-border">
            <BookOpen size={30} color={theme.colors.textTertiary} />
          </View>
          <Text className="text-base font-bold text-textPrimary">Chưa có từ vựng nào</Text>
          <Text className="text-xs text-textSecondary text-center mt-2 leading-5 max-w-[280px]">
            {searchQuery
              ? 'Không tìm thấy từ vựng phù hợp với từ khóa tìm kiếm.'
              : 'Hãy lưu các từ mới khi học bài để dễ dàng ôn tập lại sau này.'}
          </Text>
          <TouchableOpacity
            className="flex-row items-center bg-primary px-6 py-3 rounded-2xl mt-5 shadow-sm gap-2"
            onPress={() => router.push('/vocabulary/lookup')}
            activeOpacity={0.85}
          >
            <Sparkles size={16} color="#FFF" />
            <Text className="text-primaryForeground text-xs font-bold">Tra từ điển ngay</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item.saved_id}
          contentContainerClassName="p-4 gap-3 pb-8"
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <SavedItemCard
              item={item}
              onUnsave={handleUnsave}
              isUnsaving={unsavingId === item.saved_id}
            />
          )}
        />
      )}
    </SafeAreaView>
  )
}
