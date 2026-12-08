// Màn hình tra cứu từ điển nhanh đồng bộ trải nghiệm tìm kiếm, lịch sử và chi tiết từ vựng với Web.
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
import { useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Search,
  Bookmark,
  BookmarkCheck,
  Clock,
  Trash2,
  BookOpen,
  Volume2,
  X,
  RefreshCw,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import { vocabularyKeys } from '@/features/vocabulary/keys/vocabulary.keys'
import {
  vocabularyService,
  type LookupResultItem,
  type SearchHistoryItem,
} from '@/features/vocabulary/services/vocabulary.service'
import { VocabularyDetailModal } from '@/features/vocabulary/components/vocabulary.detail.modal'
import { normalizeIpaPronunciation } from '@/features/vocabulary/lib/meaning.presentation'
import { showToast } from '@/components/ui/feedback/feedback.service'

export default function DictionaryLookupScreen() {
  const { t, i18n } = useTranslation()
  const { colors } = useTheme()
  const queryClient = useQueryClient()
  const isEn = i18n.language.startsWith('en')
  const user = useAuthStore((state) => state.user)
  const userId = user?.user_id

  const { playPronunciation } = useImperativeAudioPlayer()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<LookupResultItem[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [lookupError, setLookupError] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const [history, setHistory] = useState<SearchHistoryItem[]>([])
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set())
  const [savingId, setSavingId] = useState<string | null>(null)
  const [selectedWordId, setSelectedWordId] = useState<string | null>(null)

  const trimmedQuery = query.trim()

  useEffect(() => {
    if (!userId) {
      setHistory([])
      return
    }
    let cancelled = false
    vocabularyService
      .getSearchHistory(userId, 10)
      .then((res) => {
        if (!cancelled) setHistory((res.results || []).slice(0, 6))
      })
      .catch(() => {
        if (!cancelled) setHistory([])
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  useEffect(() => {
    if (trimmedQuery.length < 2) {
      setResults([])
      setLookupError(false)
      setIsLoading(false)
      return
    }

    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        setIsLoading(true)
        setLookupError(false)
        const res = await vocabularyService.lookup(trimmedQuery, 10)
        if (cancelled) return
        const items = res.results || []
        setResults(items)
        if (userId && items.length > 0) {
          Promise.all(
            items.map((item) =>
              vocabularyService
                .getSavedMeaningIndices(userId, item.id)
                .catch(() => [] as number[]),
            ),
          )
            .then((indicesArray) => {
              if (cancelled) return
              setSavedIds((prev) => {
                const next = new Set(prev)
                items.forEach((item, idx) => {
                  if (indicesArray[idx] && indicesArray[idx].length > 0) {
                    next.add(item.id)
                  }
                })
                return next
              })
            })
            .catch(() => undefined)
        }
      } catch {
        if (cancelled) return
        setResults([])
        setLookupError(true)
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }, 250)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [trimmedQuery, userId, retryCount])

  const handleOpenWordDetail = (item: LookupResultItem) => {
    setSelectedWordId(item.id)
    if (userId) {
      vocabularyService
        .saveSearchHistory(userId, {
          vocabularyId: item.id,
          searchQuery: item.word,
          searchType: item.matchType.toUpperCase(),
        })
        .catch(() => undefined)
      setHistory((prev) => {
        const filtered = prev.filter(
          (entry) =>
            (entry.searchQuery || entry.word || '').toLowerCase() !==
            item.word.toLowerCase(),
        )
        const synthetic: SearchHistoryItem = {
          _id: `local-${item.id}`,
          vocabularyId: item.id,
          word: item.word,
          searchQuery: item.word,
          ipa: item.ipa,
          cefr: item.cefr,
          searchedAt: new Date().toISOString(),
        }
        return [synthetic, ...filtered].slice(0, 6)
      })
    }
  }

  const handleSelectHistory = (entry: SearchHistoryItem) => {
    const id = entry.vocabularyId || entry.clicked_item_id
    if (id) {
      setSelectedWordId(id)
      return
    }
    const text = entry.searchQuery || entry.word || ''
    if (text) setQuery(text)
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
      void queryClient.invalidateQueries({ queryKey: vocabularyKeys.all })
      void queryClient.invalidateQueries({
        queryKey: ['vocabulary', 'saved', 'summary', userId],
      })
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
    } catch {
      showToast({
        title: t('common.error'),
        message: isEn
          ? 'Could not clear history. Please try again.'
          : 'Không thể xóa lịch sử. Vui lòng thử lại.',
        type: 'error',
      })
    }
  }

  return (
    <SafeAreaView
      className={
        Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'
      }
      edges={['top']}
    >
      <View className="flex-row items-center px-4 py-2.5 bg-surface border-b border-border/70 gap-2.5">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 flex-row items-center bg-surfaceSubtle border border-border/80 rounded-2xl px-3.5 h-11">
          <Search size={16} color={colors.textTertiary} />
          <TextInput
            className="flex-1 ml-2 text-xs text-textPrimary"
            placeholder={t('vocabExtra.lookupPlaceholder')}
            placeholderTextColor={colors.textTertiary}
            value={query}
            onChangeText={setQuery}
            autoFocus
            returnKeyType="search"
          />
          {query.length > 0 ? (
            <TouchableOpacity
              accessibilityLabel={isEn ? 'Clear search' : 'Xóa từ đang tìm'}
              onPress={() => setQuery('')}
              className="p-1"
              activeOpacity={0.7}
            >
              <X size={15} color={colors.textTertiary} />
            </TouchableOpacity>
          ) : null}
        </View>
        <TouchableOpacity
          onPress={() => router.push('/vocabulary/notebook')}
          className="w-9 h-9 rounded-xl bg-primarySoft items-center justify-center border border-primary/20"
          activeOpacity={0.7}
        >
          <Bookmark size={17} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <View className="flex-1 bg-background">
        {trimmedQuery.length === 0 ? (
          <View className="p-4 flex-1">
            {history.length > 0 ? (
              <View className="mb-4">
                <View className="flex-row justify-between items-center mb-3">
                  <View className="flex-row items-center gap-1.5">
                    <Clock size={14} color={colors.textTertiary} />
                    <Text className="text-xs font-bold text-textSecondary">
                      {t('vocabExtra.recentSearchTitle')}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => void handleClearHistory()}
                    activeOpacity={0.7}
                    className="flex-row items-center gap-1 px-2 py-1"
                  >
                    <Trash2 size={13} color={colors.textTertiary} />
                    <Text className="text-[11px] font-semibold text-textTertiary">
                      {isEn ? 'Clear all' : 'Xóa tất cả'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View className="bg-surface rounded-2xl border border-border/80 overflow-hidden">
                  {history.map((entry, idx) => {
                    const label = entry.searchQuery || entry.word || ''
                    const ipa = normalizeIpaPronunciation(entry.ipa, label)
                    return (
                      <TouchableOpacity
                        key={entry._id || idx}
                        className={`flex-row items-center justify-between px-4 py-3 ${
                          idx < history.length - 1
                            ? 'border-b border-borderLight'
                            : ''
                        }`}
                        onPress={() => handleSelectHistory(entry)}
                        activeOpacity={0.7}
                      >
                        <View className="flex-row items-center gap-2.5 flex-1">
                          <Clock size={14} color={colors.textTertiary} />
                          <Text className="text-sm font-semibold text-textPrimary">
                            {label}
                          </Text>
                          {entry.cefr ? (
                            <View className="bg-primarySoft px-2 py-0.5 rounded-full">
                              <Text className="text-[10px] font-bold text-primary">
                                {entry.cefr}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                        {ipa ? (
                          <Text className="font-mono text-xs text-textTertiary">
                            /{ipa}/
                          </Text>
                        ) : null}
                      </TouchableOpacity>
                    )
                  })}
                </View>
              </View>
            ) : null}

            <View className="mt-10 items-center px-8">
              <View className="w-16 h-16 rounded-3xl bg-surfaceSubtle items-center justify-center mb-4 border border-border">
                <BookOpen size={30} color={colors.textTertiary} />
              </View>
              <Text className="text-base font-bold text-textPrimary">
                {t('vocabExtra.instantLookupTitle')}
              </Text>
              <Text className="text-xs text-textSecondary text-center mt-1.5 leading-5 max-w-[280px]">
                {t('vocabExtra.instantLookupDesc')}
              </Text>
            </View>
          </View>
        ) : trimmedQuery.length === 1 ? (
          <View className="flex-1 items-center justify-center px-8">
            <Text className="text-xs font-medium text-textSecondary text-center">
              {isEn
                ? 'Enter at least one more character to search.'
                : 'Nhập thêm ít nhất một ký tự để tìm kiếm.'}
            </Text>
          </View>
        ) : isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color={colors.primary} />
            <Text className="mt-2 text-xs text-textSecondary font-medium">
              {t('vocabExtra.lookingUpDict')}
            </Text>
          </View>
        ) : lookupError ? (
          <View className="flex-1 items-center justify-center px-8 gap-3">
            <Text
              accessibilityRole="alert"
              className="text-sm font-bold text-textPrimary text-center"
            >
              {t('vocabExtra.lookupFailed')}
            </Text>
            <TouchableOpacity
              onPress={() => setRetryCount((count) => count + 1)}
              className="flex-row items-center gap-1.5 bg-surface border border-border rounded-xl px-4 py-2.5"
              activeOpacity={0.75}
            >
              <RefreshCw size={14} color={colors.primary} />
              <Text className="text-xs font-bold text-primary">
                {isEn ? 'Try again' : 'Thử lại'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : results.length === 0 ? (
          <View className="flex-1 items-center justify-center px-8">
            <Text className="text-base font-bold text-textPrimary">
              {t('vocabExtra.noResultFound')}
            </Text>
            <Text className="text-xs text-textSecondary text-center mt-1.5 leading-5 max-w-[280px]">
              {t('vocabExtra.noResultForQuery', { query: trimmedQuery })}
            </Text>
          </View>
        ) : (
          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="p-4 gap-3 pb-8"
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              const isSaved = savedIds.has(item.id)
              const isItemSaving = savingId === item.id
              const ipa = normalizeIpaPronunciation(item.ipa, item.word)

              return (
                <TouchableOpacity
                  activeOpacity={0.82}
                  onPress={() => handleOpenWordDetail(item)}
                  className="bg-surface rounded-2xl p-4 border border-border/80"
                >
                  <View className="flex-row justify-between items-start gap-2">
                    <View className="flex-1">
                      <View className="flex-row flex-wrap items-center gap-2">
                        <Text className="text-base font-black text-textPrimary tracking-tight">
                          {item.word}
                        </Text>
                        {item.cefr ? (
                          <View className="bg-primarySoft px-2 py-0.5 rounded-full">
                            <Text className="text-[10px] font-extrabold text-primary">
                              {item.cefr}
                            </Text>
                          </View>
                        ) : null}
                        {item.matchType === 'fuzzy' ? (
                          <View className="bg-warningSoft px-2 py-0.5 rounded-full">
                            <Text className="text-[10px] font-bold text-warning">
                              {isEn ? 'Did you mean?' : 'Gợi ý'}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      {ipa ? (
                        <Text className="text-xs text-textTertiary font-mono mt-0.5">
                          /{ipa}/
                        </Text>
                      ) : null}
                      {item.pos.length > 0 ? (
                        <View className="flex-row flex-wrap gap-1.5 mt-1.5">
                          {item.pos.map((posItem, idx) => (
                            <View
                              key={idx}
                              className="bg-surfaceSubtle px-2 py-0.5 rounded-md border border-border/70"
                            >
                              <Text className="text-[10px] font-bold text-textSecondary">
                                {posItem}
                              </Text>
                            </View>
                          ))}
                        </View>
                      ) : null}
                    </View>

                    <View className="flex-row items-center gap-2">
                      <TouchableOpacity
                        className="w-9 h-9 rounded-xl items-center justify-center border border-primary/20 bg-primarySoft"
                        onPress={() =>
                          void playPronunciation({
                            word: item.word,
                            accent: 'us',
                          })
                        }
                        activeOpacity={0.7}
                      >
                        <Volume2 size={16} color={colors.primary} />
                      </TouchableOpacity>

                      <TouchableOpacity
                        className={`w-9 h-9 rounded-xl items-center justify-center border ${
                          isSaved
                            ? 'bg-primary border-primary'
                            : 'bg-primarySoft border-primary/20'
                        }`}
                        onPress={() => void handleToggleSave(item)}
                        disabled={isItemSaving}
                        activeOpacity={0.7}
                      >
                        {isItemSaving ? (
                          <ActivityIndicator
                            size="small"
                            color={
                              isSaved
                                ? colors.primaryForeground
                                : colors.primary
                            }
                          />
                        ) : isSaved ? (
                          <BookmarkCheck
                            size={16}
                            color={colors.primaryForeground}
                          />
                        ) : (
                          <Bookmark size={16} color={colors.primary} />
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>

                  {item.meaning ? (
                    <Text
                      numberOfLines={2}
                      className="text-xs font-medium text-textSecondary mt-2.5 leading-5"
                    >
                      {item.meaning}
                    </Text>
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
