// Màn hình tra cứu từ điển nhanh và lưu vào sổ tay từ vựng trên ứng dụng di động
import React, { useState, useEffect } from 'react'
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
import {
  ArrowLeft,
  Search,
  Bookmark,
  Clock,
  Trash2,
  BookOpen,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  vocabularyService,
  type LookupResultItem,
} from '@/features/vocabulary/services/vocabulary.service'

export default function DictionaryLookupScreen() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const user = useAuthStore((state) => state.user)
  const userId = user?.user_id

  const [query, setQuery] = useState('')
  const [results, setResults] = useState<LookupResultItem[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [history, setHistory] = useState<string[]>([])
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set())
  const [savingId, setSavingId] = useState<string | null>(null)

  useEffect(() => {
    if (userId) {
      vocabularyService
        .getSearchHistory(userId, 6)
        .then((res) => {
          const words = (res.results || [])
            .map((r) => r.searchQuery || r.word)
            .filter((w): w is string => Boolean(w))
          setHistory(words)
        })
        .catch(() => {})
    }
  }, [userId])

  useEffect(() => {
    if (!query.trim()) {
      setResults([])
      setIsLoading(false)
      return
    }

    const timer = setTimeout(async () => {
      try {
        setIsLoading(true)
        const res = await vocabularyService.lookup(query.trim(), 10)
        setResults(res.results || [])
        if (userId && res.results && res.results.length > 0) {
          vocabularyService
            .saveSearchHistory(userId, { searchQuery: query.trim() })
            .catch(() => {})
        }
      } catch {
        setResults([])
      } finally {
        setIsLoading(false)
      }
    }, 400)

    return () => clearTimeout(timer)
  }, [query, userId])

  const handleToggleSave = async (item: LookupResultItem) => {
    if (!userId) {
      Alert.alert('Đăng nhập', 'Vui lòng đăng nhập để lưu từ vựng vào sổ tay cá nhân.')
      return
    }

    const isAlreadySaved = savedIds.has(item.id)
    setSavingId(item.id)

    try {
      if (isAlreadySaved) {
        await vocabularyService.unsaveVocabulary(userId, item.id, 0)
        setSavedIds((prev) => {
          const next = new Set(prev)
          next.delete(item.id)
          return next
        })
      } else {
        await vocabularyService.saveVocabulary(userId, item.id, 0)
        setSavedIds((prev) => new Set(prev).add(item.id))
      }
    } catch {
      Alert.alert('Lỗi', 'Không thể cập nhật trạng thái lưu từ')
    } finally {
      setSavingId(null)
    }
  }

  const handleClearHistory = async () => {
    if (!userId) return
    try {
      await vocabularyService.clearSearchHistory(userId)
      setHistory([])
    } catch {}
  }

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
        <View style={styles.searchInputWrap}>
          <Search size={18} color={theme.colors.textTertiary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tra cứu từ vựng tiếng Anh..."
            placeholderTextColor={theme.colors.textTertiary}
            value={query}
            onChangeText={setQuery}
            autoFocus
            clearButtonMode="while-editing"
          />
        </View>
        <TouchableOpacity
          onPress={() => router.push('/vocabulary/notebook')}
          style={styles.headerActionButton}
          activeOpacity={0.7}
        >
          <Bookmark size={20} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      {!query.trim() ? (
        <View style={styles.historyContainer}>
          {history.length > 0 ? (
            <View style={styles.historyHeader}>
              <View style={styles.historyTitleWrap}>
                <Clock size={16} color={theme.colors.textTertiary} />
                <Text style={styles.historyTitle}>Tìm kiếm gần đây</Text>
              </View>
              <TouchableOpacity onPress={handleClearHistory} activeOpacity={0.7}>
                <Trash2 size={15} color={theme.colors.textTertiary} />
              </TouchableOpacity>
            </View>
          ) : null}

          <View style={styles.historyChips}>
            {history.map((word, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.chip}
                onPress={() => setQuery(word)}
                activeOpacity={0.7}
              >
                <Text style={styles.chipText}>{word}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.emptyGuide}>
            <BookOpen size={48} color={theme.colors.textTertiary} />
            <Text style={styles.emptyGuideTitle}>Tra cứu tức thì</Text>
            <Text style={styles.emptyGuideDesc}>
              Nhập từ cần tra để xem phiên âm IPA, nghĩa tiếng Việt, phân loại từ và lưu ngay vào sổ tay.
            </Text>
          </View>
        </View>
      ) : isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Đang tra cứu từ điển...</Text>
        </View>
      ) : results.length === 0 ? (
        <View style={styles.emptyResults}>
          <Text style={styles.emptyResultsTitle}>Không tìm thấy kết quả</Text>
          <Text style={styles.emptyResultsDesc}>
            Không tìm thấy từ "{query}". Thử kiểm tra chính tả hoặc tìm từ khóa khác.
          </Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const isSaved = savedIds.has(item.id)
            const isItemSaving = savingId === item.id

            return (
              <View style={styles.resultCard}>
                <View style={styles.resultHeader}>
                  <View style={styles.resultWordInfo}>
                    <Text style={styles.resultWord}>{item.word}</Text>
                    {item.ipa ? (
                      <Text style={styles.resultIpa}>/{item.ipa}/</Text>
                    ) : null}
                    <View style={styles.tagRow}>
                      {item.pos?.map((p: string, idx: number) => (
                        <View key={idx} style={styles.posBadge}>
                          <Text style={styles.posBadgeText}>{p}</Text>
                        </View>
                      ))}
                      {item.cefr ? (
                        <View style={styles.cefrBadge}>
                          <Text style={styles.cefrBadgeText}>{item.cefr}</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[styles.saveBtn, isSaved && styles.saveBtnActive]}
                    onPress={() => handleToggleSave(item)}
                    disabled={isItemSaving}
                    activeOpacity={0.7}
                  >
                    {isItemSaving ? (
                      <ActivityIndicator
                        size="small"
                        color={isSaved ? '#FFF' : theme.colors.primary}
                      />
                    ) : (
                      <Bookmark
                        size={18}
                        color={isSaved ? '#FFF' : theme.colors.primary}
                        fill={isSaved ? '#FFF' : 'transparent'}
                      />
                    )}
                  </TouchableOpacity>
                </View>

                {item.meaning ? (
                  <Text style={styles.resultMeaning}>{item.meaning}</Text>
                ) : null}
              </View>
            )
          }}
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
    gap: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 15,
    color: theme.colors.textPrimary,
  },
  headerActionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyContainer: {
    padding: 16,
    flex: 1,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  historyTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  historyTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  historyChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  chipText: {
    fontSize: 13,
    color: theme.colors.textPrimary,
  },
  emptyGuide: {
    marginTop: 60,
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyGuideTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginTop: 12,
  },
  emptyGuideDesc: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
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
  emptyResults: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyResultsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  emptyResultsDesc: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  resultCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  resultWordInfo: {
    flex: 1,
  },
  resultWord: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  resultIpa: {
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
  saveBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnActive: {
    backgroundColor: theme.colors.primary,
  },
  resultMeaning: {
    fontSize: 14,
    fontWeight: '500',
    color: theme.colors.textPrimary,
    marginTop: 10,
    lineHeight: 20,
  },
})
