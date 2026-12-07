// Màn hình tra cứu từ điển nhanh và lưu vào sổ tay từ vựng trên ứng dụng di động
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Platform,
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
  Volume2,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import {
  vocabularyService,
  type LookupResultItem,
} from '@/features/vocabulary/services/vocabulary.service'
import { VocabularyDetailModal } from '@/features/vocabulary/components/vocabulary.detail.modal'
import { showToast } from '@/components/ui/feedback/feedback.service'

export default function DictionaryLookupScreen() {
  const { t } = useTranslation()
  const user = useAuthStore((state) => state.user)
  const userId = user?.user_id

  const { playPronunciation } = useImperativeAudioPlayer()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<LookupResultItem[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [lookupError, setLookupError] = useState(false)
  const [history, setHistory] = useState<string[]>([])
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set())
  const [savingId, setSavingId] = useState<string | null>(null)
  const [selectedWordId, setSelectedWordId] = useState<string | null>(null)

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
    // Web chỉ tra khi có ít nhất 2 ký tự, tránh gọi API cho từng chữ cái.
    if (query.trim().length < 2) {
      setResults([])
      setLookupError(false)
      setIsLoading(false)
      return
    }

    const timer = setTimeout(async () => {
      try {
        setIsLoading(true)
        setLookupError(false)
        const res = await vocabularyService.lookup(query.trim(), 10)
        setResults(res.results || [])
        if (userId && res.results && res.results.length > 0) {
          // Kiểm tra xem các từ tìm được đã được lưu trong sổ tay từ trước hay chưa
          Promise.all(
            res.results.map((item) =>
              vocabularyService.getSavedMeaningIndices(userId, item.id).catch(() => []),
            ),
          )
            .then((indicesArray) => {
              setSavedIds((prev) => {
                const next = new Set(prev)
                res.results?.forEach((item, idx) => {
                  if (indicesArray[idx] && indicesArray[idx].length > 0) {
                    next.add(item.id)
                  }
                })
                return next
              })
            })
            .catch(() => {})
        }
      } catch {
        // Lỗi mạng/dịch vụ khác với \"không có kết quả\": báo riêng để người học thử lại.
        setResults([])
        setLookupError(true)
      } finally {
        setIsLoading(false)
      }
    }, 400)

    return () => clearTimeout(timer)
  }, [query, userId])

  const handleOpenWordDetail = (item: LookupResultItem) => {
    setSelectedWordId(item.id)
    if (userId) {
      vocabularyService
        .saveSearchHistory(userId, { vocabularyId: item.id, searchQuery: item.word })
        .catch(() => {})
      setHistory((prev) => {
        const filtered = prev.filter((w) => w.toLowerCase() !== item.word.toLowerCase())
        return [item.word, ...filtered].slice(0, 6)
      })
    }
  }

  const handleToggleSave = async (item: LookupResultItem) => {
    if (!userId) {
      showToast({
        title: t('auth.login'),
        message: t('vocabExtra.loginToSave'),
        type: 'info',
      })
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
      showToast({
        title: t('common.error'),
        message: t('vocabExtra.cannotUpdateSaveStatus'),
        type: 'error',
      })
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
    <SafeAreaView
      className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'}
      edges={['top']}
    >
      <View className="flex-row items-center px-4 py-2.5 bg-surface border-b border-border/70 gap-2.5">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 flex-row items-center bg-surfaceSubtle border border-border/80 rounded-2xl px-3.5 h-11">
          <Search size={16} color={theme.colors.textTertiary} />
          <TextInput
            className="flex-1 ml-2 text-xs text-textPrimary"
            placeholder={t('vocabExtra.lookupPlaceholder')}
            placeholderTextColor={theme.colors.textTertiary}
            value={query}
            onChangeText={setQuery}
            autoFocus
            clearButtonMode="while-editing"
          />
        </View>
        <TouchableOpacity
          onPress={() => router.push('/vocabulary/notebook')}
          className="w-9 h-9 rounded-xl bg-primarySoft items-center justify-center border border-primary/20"
          activeOpacity={0.7}
        >
          <Bookmark size={17} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      <View className="flex-1 bg-background">
      {query.trim().length < 2 ? (
        <View className="p-4 flex-1">
          {history.length > 0 ? (
            <View className="flex-row justify-between items-center mb-3">
              <View className="flex-row items-center gap-1.5">
                <Clock size={14} color={theme.colors.textTertiary} />
                <Text className="text-xs font-bold text-textSecondary">{t('vocabExtra.recentSearchTitle')}</Text>
              </View>
              <TouchableOpacity onPress={handleClearHistory} activeOpacity={0.7} className="p-1">
                <Trash2 size={14} color={theme.colors.textTertiary} />
              </TouchableOpacity>
            </View>
          ) : null}

          <View className="flex-row flex-wrap gap-2">
            {history.map((word, idx) => (
              <TouchableOpacity
                key={idx}
                className="bg-surface border border-border/80 px-3.5 py-1.5 rounded-full shadow-sm"
                onPress={() => setQuery(word)}
                activeOpacity={0.7}
              >
                <Text className="text-xs font-semibold text-textPrimary">{word}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View className="mt-16 items-center px-8">
            <View className="w-16 h-16 rounded-3xl bg-surfaceSubtle items-center justify-center mb-4 border border-border">
              <BookOpen size={30} color={theme.colors.textTertiary} />
            </View>
            <Text className="text-base font-bold text-textPrimary">{t('vocabExtra.instantLookupTitle')}</Text>
            <Text className="text-xs text-textSecondary text-center mt-1.5 leading-5 max-w-[280px]">
              {t('vocabExtra.instantLookupDesc')}
            </Text>
          </View>
        </View>
      ) : isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-2 text-xs text-textSecondary font-medium">{t('vocabExtra.lookingUpDict')}</Text>
        </View>
      ) : lookupError ? (
        <View className="flex-1 items-center justify-center px-8">
          <Text accessibilityRole="alert" className="text-base font-bold text-textPrimary text-center">{t('vocabExtra.lookupFailed')}</Text>
        </View>
      ) : results.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Text className="text-base font-bold text-textPrimary">{t('vocabExtra.noResultFound')}</Text>
          <Text className="text-xs text-textSecondary text-center mt-1.5 leading-5 max-w-[280px]">
            {t('vocabExtra.noResultForQuery', { query })}
          </Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          contentContainerClassName="p-4 gap-3 pb-8"
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const isSaved = savedIds.has(item.id)
            const isItemSaving = savingId === item.id

            return (
              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => handleOpenWordDetail(item)}
                className="bg-surface rounded-2xl p-4 border border-border/80 shadow-sm"
              >
                <View className="flex-row justify-between items-start">
                  <View className="flex-1 mr-2">
                    <Text className="text-lg font-black text-primary tracking-tight">{item.word}</Text>
                    {item.ipa ? (
                      <Text className="text-xs text-textTertiary font-mono mt-0.5">/{item.ipa}/</Text>
                    ) : null}
                    <View className="flex-row gap-1.5 mt-1.5">
                      {item.pos?.map((p: string, idx: number) => (
                        <View key={idx} className="bg-primarySoft px-2 py-0.5 rounded-md border border-primary/20">
                          <Text className="text-[10px] font-extrabold text-primary">{p}</Text>
                        </View>
                      ))}
                      {item.cefr ? (
                        <View className="bg-successSoft px-2 py-0.5 rounded-md border border-success/20">
                          <Text className="text-[10px] font-extrabold text-success">{item.cefr}</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>

                  <View className="flex-row items-center gap-2">
                    <TouchableOpacity
                      className="w-9 h-9 rounded-xl items-center justify-center border border-primary/20 bg-primarySoft"
                      onPress={() => void playPronunciation({ word: item.word, accent: 'us' })}
                      activeOpacity={0.7}
                    >
                      <Volume2 size={16} color={theme.colors.primary} />
                    </TouchableOpacity>

                    <TouchableOpacity
                      className={`w-9 h-9 rounded-xl items-center justify-center border shadow-sm ${
                        isSaved
                          ? 'bg-primary border-primary'
                          : 'bg-primarySoft border-primary/20'
                      }`}
                      onPress={() => handleToggleSave(item)}
                      disabled={isItemSaving}
                      activeOpacity={0.7}
                    >
                      {isItemSaving ? (
                        <ActivityIndicator
                          size="small"
                          color={isSaved ? theme.colors.white : theme.colors.primary}
                        />
                      ) : (
                        <Bookmark
                          size={16}
                          color={isSaved ? theme.colors.white : theme.colors.primary}
                          fill={isSaved ? theme.colors.white : 'transparent'}
                        />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                {item.meaning ? (
                  <Text className="text-xs font-medium text-textPrimary mt-2.5 leading-5">{item.meaning}</Text>
                ) : null}
              </TouchableOpacity>
            )
          }}
        />
      )}
      </View>

      <VocabularyDetailModal
        visible={Boolean(selectedWordId)}
        wordId={selectedWordId}
        userId={userId}
        onClose={() => setSelectedWordId(null)}
        onSavedChange={(wordId, hasAnySaved) => {
          setSavedIds((prev) => {
            const next = new Set(prev)
            if (hasAnySaved) next.add(wordId)
            else next.delete(wordId)
            return next
          })
        }}
      />
    </SafeAreaView>
  )
}
