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
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-3 border-b border-border bg-card gap-2.5">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full items-center justify-center"
          activeOpacity={0.7}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 flex-row items-center bg-background border border-border rounded-xl px-3 h-[42px]">
          <Search size={18} color={theme.colors.textTertiary} />
          <TextInput
            className="flex-1 ml-2 text-[15px] text-textPrimary"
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
          className="w-10 h-10 rounded-full bg-primaryLight items-center justify-center"
          activeOpacity={0.7}
        >
          <Bookmark size={20} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      {!query.trim() ? (
        <View className="p-4 flex-1">
          {history.length > 0 ? (
            <View className="flex-row justify-between items-center mb-3">
              <View className="flex-row items-center gap-1.5">
                <Clock size={16} color={theme.colors.textTertiary} />
                <Text className="text-[13px] font-semibold text-textSecondary">Tìm kiếm gần đây</Text>
              </View>
              <TouchableOpacity onPress={handleClearHistory} activeOpacity={0.7}>
                <Trash2 size={15} color={theme.colors.textTertiary} />
              </TouchableOpacity>
            </View>
          ) : null}

          <View className="flex-row flex-wrap gap-2">
            {history.map((word, idx) => (
              <TouchableOpacity
                key={idx}
                className="bg-card border border-border px-3 py-1.5 rounded-full"
                onPress={() => setQuery(word)}
                activeOpacity={0.7}
              >
                <Text className="text-[13px] text-textPrimary">{word}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View className="mt-[60px] items-center px-8">
            <BookOpen size={48} color={theme.colors.textTertiary} />
            <Text className="text-base font-bold text-textPrimary mt-3">Tra cứu tức thì</Text>
            <Text className="text-[13px] text-textSecondary text-center mt-1.5 leading-[18px]">
              Nhập từ cần tra để xem phiên âm IPA, nghĩa tiếng Việt, phân loại từ và lưu ngay vào sổ tay.
            </Text>
          </View>
        </View>
      ) : isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm text-textSecondary">Đang tra cứu từ điển...</Text>
        </View>
      ) : results.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Text className="text-base font-bold text-textPrimary">Không tìm thấy kết quả</Text>
          <Text className="text-[13px] text-textSecondary text-center mt-1.5">
            Không tìm thấy từ "{query}". Thử kiểm tra chính tả hoặc tìm từ khóa khác.
          </Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          contentContainerClassName="p-4 gap-3"
          renderItem={({ item }) => {
            const isSaved = savedIds.has(item.id)
            const isItemSaving = savingId === item.id

            return (
              <View className="bg-card rounded-xl p-3.5 border border-border">
                <View className="flex-row justify-between items-start">
                  <View className="flex-1">
                    <Text className="text-lg font-extrabold text-primary">{item.word}</Text>
                    {item.ipa ? (
                      <Text className="text-[13px] text-textTertiary font-mono mt-0.5">/{item.ipa}/</Text>
                    ) : null}
                    <View className="flex-row gap-1.5 mt-1.5">
                      {item.pos?.map((p: string, idx: number) => (
                        <View key={idx} className="bg-primaryLight px-2 py-0.5 rounded-md">
                          <Text className="text-[11px] font-semibold text-primary">{p}</Text>
                        </View>
                      ))}
                      {item.cefr ? (
                        <View className="bg-successLight px-2 py-0.5 rounded-md">
                          <Text className="text-[11px] font-bold text-success">{item.cefr}</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>

                  <TouchableOpacity
                    className={`w-[38px] h-[38px] rounded-full items-center justify-center ${
                      isSaved ? 'bg-primary' : 'bg-primaryLight'
                    }`}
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
                  <Text className="text-sm font-medium text-textPrimary mt-2.5 leading-5">{item.meaning}</Text>
                ) : null}
              </View>
            )
          }}
        />
      )}
    </SafeAreaView>
  )
}
