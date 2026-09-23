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
  StyleSheet,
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
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.wordInfo}>
          <Text style={styles.wordText}>{item.word}</Text>
          {item.ipa ? <Text style={styles.ipaText}>/{item.ipa}/</Text> : null}
          <View style={styles.tagRow}>
            {item.part_of_speech ? (
              <View style={styles.posBadge}>
                <Text style={styles.posBadgeText}>{item.part_of_speech}</Text>
              </View>
            ) : null}
            {item.cefr ? (
              <View style={styles.cefrBadge}>
                <Text style={styles.cefrBadgeText}>{item.cefr}</Text>
              </View>
            ) : null}
          </View>
        </View>

        <TouchableOpacity
          onPress={() => onUnsave(item)}
          disabled={isUnsaving}
          style={styles.deleteButton}
          activeOpacity={0.7}
        >
          {isUnsaving ? (
            <ActivityIndicator size="small" color={theme.colors.error} />
          ) : (
            <Trash2 size={18} color={theme.colors.error} />
          )}
        </TouchableOpacity>
      </View>

      <Text style={styles.meaningText}>{item.meaning}</Text>

      {item.examples && item.examples.length > 0 ? (
        <View style={styles.exampleContainer}>
          {item.examples.slice(0, 2).map((ex, idx) => (
            <View key={idx} style={styles.exampleItem}>
              <Text style={styles.exampleEn}>"{ex.en}"</Text>
              {ex.vi ? <Text style={styles.exampleVi}>{ex.vi}</Text> : null}
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.cardFooter}>
        <View style={styles.audioRow}>
          {item.audio_us ? (
            <TouchableOpacity
              style={styles.audioButton}
              onPress={() => handlePlay(item.audio_us)}
              activeOpacity={0.7}
            >
              <Volume2 size={16} color={theme.colors.primary} />
              <Text style={styles.audioButtonText}>US</Text>
            </TouchableOpacity>
          ) : null}
          {item.audio_uk ? (
            <TouchableOpacity
              style={styles.audioButton}
              onPress={() => handlePlay(item.audio_uk)}
              activeOpacity={0.7}
            >
              <Volume2 size={16} color={theme.colors.primary} />
              <Text style={styles.audioButtonText}>UK</Text>
            </TouchableOpacity>
          ) : null}
        </View>
        <Text style={styles.dateText}>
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
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>Sổ tay từ vựng</Text>
          <Text style={styles.headerSubtitle}>{totalItems} từ đã lưu</Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push('/vocabulary/lookup')}
          style={styles.headerActionButton}
          activeOpacity={0.7}
        >
          <Search size={20} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.searchBarContainer}>
        <View style={styles.searchInputWrap}>
          <Search size={18} color={theme.colors.textTertiary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm kiếm từ đã lưu..."
            placeholderTextColor={theme.colors.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            clearButtonMode="while-editing"
          />
        </View>
      </View>

      {!isAuthenticated ? (
        <View style={styles.emptyContainer}>
          <Bookmark size={54} color={theme.colors.textTertiary} />
          <Text style={styles.emptyTitle}>Chưa đăng nhập</Text>
          <Text style={styles.emptyDesc}>
            Vui lòng đăng nhập để xem và quản lý sổ tay từ vựng cá nhân của bạn.
          </Text>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => router.push('/(auth)/login')}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryBtnText}>Đăng nhập ngay</Text>
          </TouchableOpacity>
        </View>
      ) : isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Đang tải sổ tay từ vựng...</Text>
        </View>
      ) : filteredItems.length === 0 ? (
        <View style={styles.emptyContainer}>
          <BookOpen size={54} color={theme.colors.textTertiary} />
          <Text style={styles.emptyTitle}>Chưa có từ vựng nào</Text>
          <Text style={styles.emptyDesc}>
            {searchQuery
              ? 'Không tìm thấy từ phù hợp với từ khóa.'
              : 'Hãy lưu các từ mới khi học bài để dễ dàng ôn tập lại sau này.'}
          </Text>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => router.push('/vocabulary/lookup')}
            activeOpacity={0.8}
          >
            <Sparkles size={16} color="#FFF" style={{ marginRight: 6 }} />
            <Text style={styles.primaryBtnText}>Tra từ điển ngay</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item.saved_id}
          contentContainerStyle={styles.listContent}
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: {
    flex: 1,
    marginLeft: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },
  headerActionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBarContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: theme.colors.card,
  },
  searchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 15,
    color: theme.colors.textPrimary,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  wordInfo: {
    flex: 1,
  },
  wordText: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  ipaText: {
    fontSize: 13,
    color: theme.colors.textTertiary,
    fontFamily: 'monospace',
    marginTop: 2,
  },
  tagRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  posBadge: {
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  posBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  cefrBadge: {
    backgroundColor: theme.colors.successLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  cefrBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.success,
  },
  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.errorLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meaningText: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginTop: 10,
    lineHeight: 22,
  },
  exampleContainer: {
    marginTop: 10,
    backgroundColor: theme.colors.background,
    borderRadius: 8,
    padding: 10,
    gap: 6,
  },
  exampleItem: {
    gap: 2,
  },
  exampleEn: {
    fontSize: 13,
    fontStyle: 'italic',
    color: theme.colors.textSecondary,
  },
  exampleVi: {
    fontSize: 12,
    color: theme.colors.textTertiary,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderLight,
  },
  audioRow: {
    flexDirection: 'row',
    gap: 8,
  },
  audioButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 4,
  },
  audioButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  dateText: {
    fontSize: 11,
    color: theme.colors.textTertiary,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginTop: 16,
  },
  emptyDesc: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 20,
  },
  primaryBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
  },
})
