// Màn hình Sổ tay từ vựng cá nhân: quản lý từ đã lưu, phát âm và đóng gói vào Bộ thẻ Flashcard (Min 5, Max 100)
import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import {
  ArrowLeft,
  Search,
  Volume2,
  Trash2,
  BookOpen,
  Sparkles,
  Layers,
  Check,
  X,
  AlertTriangle,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  vocabularyService,
  subscribeSavedVocabularyUpdated,
  type SavedMeaningItem,
} from '@/features/vocabulary/services/vocabulary.service'
import { useMyEnrollmentsQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import {
  AddSavedWordsToDeckModal,
  MIN_DECK_WORDS,
  MAX_DECK_WORDS,
} from '@/features/vocabulary/components/add.saved.words.to.deck.modal'
import { showToast, showConfirm } from '@/components/ui/feedback/feedback.service'

const ITEMS_PER_PAGE = 50

interface SavedItemCardProps {
  item: SavedMeaningItem
  isSelected: boolean
  isMaxReached: boolean
  onToggleSelect: () => void
  onUnsave: (item: SavedMeaningItem) => void
  isUnsaving: boolean
}

function SavedItemCard({
  item,
  isSelected,
  isMaxReached,
  onToggleSelect,
  onUnsave,
  isUnsaving,
}: SavedItemCardProps) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { playPronunciation } = useImperativeAudioPlayer()

  const handlePlay = (accent: 'us' | 'uk', url?: string) => {
    void playPronunciation({
      word: item.word,
      accent,
      audioUrl: url,
    })
  }

  return (
    <View
      className={`rounded-2xl p-4 border shadow-xs transition ${
        isSelected
          ? 'bg-primarySoft/40 border-primary shadow-sm'
          : 'bg-surface border-border/80'
      }`}
    >
      <View className="flex-row justify-between items-start">
        
        <TouchableOpacity
          onPress={onToggleSelect}
          disabled={isMaxReached && !isSelected}
          className={`w-6 h-6 rounded-lg mr-3 items-center justify-center border mt-0.5 ${
            isSelected
              ? 'bg-primary border-primary'
              : isMaxReached
              ? 'bg-surfaceSubtle border-border/50 opacity-40'
              : 'bg-surfaceSubtle border-border/80'
          }`}
          activeOpacity={0.7}
        >
          {isSelected ? <Check size={14} color="#ffffff" /> : null}
        </TouchableOpacity>

        <TouchableOpacity
          className="flex-1 mr-2"
          onPress={onToggleSelect}
          activeOpacity={0.8}
        >
          <View className="flex-row items-baseline gap-2">
            <Text className="text-base font-black text-primary tracking-tight">{item.word}</Text>
            {item.ipa ? <Text className="text-xs text-textTertiary font-mono">/{item.ipa}/</Text> : null}
          </View>
          <View className="flex-row flex-wrap gap-1.5 mt-1.5">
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
            {Array.isArray(item.speaking_sources) &&
              item.speaking_sources.slice(0, 2).map((src, idx) => (
                <View
                  key={`spk-${idx}`}
                  className="bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/25"
                >
                  <Text className="text-[10px] font-extrabold text-amber-700 dark:text-amber-400">
                    Speaking {src.part ? `Part ${src.part}` : 'AI'}
                  </Text>
                </View>
              ))}
          </View>
        </TouchableOpacity>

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

      <Text className="text-xs font-bold text-textPrimary mt-2.5 leading-5 pl-9">{item.meaning}</Text>

      {item.examples && item.examples.length > 0 ? (
        <View className="mt-2.5 ml-9 bg-surfaceSubtle rounded-xl p-3 gap-1 border border-border/60">
          {item.examples.slice(0, 2).map((ex, idx) => (
            <View key={idx} className="gap-0.5">
              <Text className="text-xs italic text-textSecondary leading-5">"{ex.en}"</Text>
              {ex.vi ? <Text className="text-[11px] text-textTertiary">{ex.vi}</Text> : null}
            </View>
          ))}
        </View>
      ) : null}

      <View className="flex-row justify-between items-center mt-3 pt-2.5 border-t border-border/60 pl-9">
        <View className="flex-row gap-1.5">
          {item.audio_us ? (
            <TouchableOpacity
              className="flex-row items-center bg-primarySoft px-2.5 py-1 rounded-lg gap-1 border border-primary/20"
              onPress={() => handlePlay('us', item.audio_us)}
              activeOpacity={0.7}
            >
              <Volume2 size={13} color={theme.colors.primary} />
              <Text className="text-[11px] font-extrabold text-primary">US</Text>
            </TouchableOpacity>
          ) : null}
          {item.audio_uk ? (
            <TouchableOpacity
              className="flex-row items-center bg-primarySoft px-2.5 py-1 rounded-lg gap-1 border border-primary/20"
              onPress={() => handlePlay('uk', item.audio_uk)}
              activeOpacity={0.7}
            >
              <Volume2 size={13} color={theme.colors.primary} />
              <Text className="text-[11px] font-extrabold text-primary">UK</Text>
            </TouchableOpacity>
          ) : null}
        </View>
        <Text className="text-[10px] text-textTertiary font-medium">
          {new Date(item.saved_at).toLocaleDateString(isVi ? 'vi-VN' : 'en-US')}
        </Text>
      </View>
    </View>
  )
}

export default function VocabularyNotebookScreen() {
  const { t, i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors } = useTheme()
  
  const insets = useSafeAreaInsets()
  const user = useAuthStore((state) => state.user)
  const userId = user?.user_id

  const [savedItems, setSavedItems] = useState<SavedMeaningItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [loadError, setLoadError] = useState(false)
  const [totalItems, setTotalItems] = useState(0)
  const [unsavingId, setUnsavingId] = useState<string | null>(null)

  const [selectedWordIds, setSelectedWordIds] = useState<Set<string>>(new Set())
  const [isAddToDeckModalOpen, setIsAddToDeckModalOpen] = useState(false)
  const lastLocalMutationAtRef = useRef(0)

  const { data: myDecks = [], refetch: refetchDecks } = useMyEnrollmentsQuery(Boolean(userId))

  const fetchSavedWords = useCallback(async (pageNum: number, search: string) => {
    try {
      setIsLoading(true)
      setLoadError(false)
      const res = await vocabularyService.getSavedVocabulary({
        page: pageNum,
        limit: ITEMS_PER_PAGE,
        search: search || undefined,
      })
      const incoming = res.items || []
      // Trang 1 thay danh sách, các trang sau nối tiếp (không còn giới hạn 50 từ đầu tiên).
      setSavedItems((prev) => {
        if (pageNum === 1) return incoming
        const seen = new Set(prev.map((item) => item.saved_id))
        return [...prev, ...incoming.filter((item) => !seen.has(item.saved_id))]
      })
      setTotalItems(res.pagination?.total || 0)
    } catch {
      setLoadError(true)
      showToast({
        title: t('common.error'),
        message: t('vocabExtra.cannotLoadSavedWords'),
        type: 'error',
      })
    } finally {
      setIsLoading(false)
    }
  }, [t])

  // Tìm kiếm chạy ở server (trễ 350 ms) và đưa danh sách về trang 1.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim())
      setPage(1)
    }, 350)
    return () => clearTimeout(timer)
  }, [searchQuery])

  useEffect(() => {
    void fetchSavedWords(page, debouncedSearch)
  }, [fetchSavedWords, page, debouncedSearch])

  useEffect(() => {
    if (!userId) return
    return subscribeSavedVocabularyUpdated((event) => {
      if (!debouncedSearch && typeof event.saved_count === 'number') {
        setTotalItems(Math.max(0, event.saved_count))
      }
      const isRecentLocal = Date.now() - lastLocalMutationAtRef.current < 800
      if (event.source === 'sse' && isRecentLocal) return
      if (event.source === 'sse' || event.action === 'SAVED') {
        void fetchSavedWords(1, debouncedSearch)
      }
    })
  }, [userId, debouncedSearch, fetchSavedWords])

  const handleRefresh = useCallback(async () => {
    try {
      setRefreshing(true)
      setPage(1)
      await Promise.all([
        fetchSavedWords(1, debouncedSearch),
        userId ? refetchDecks() : Promise.resolve(),
      ])
    } finally {
      setRefreshing(false)
    }
  }, [fetchSavedWords, debouncedSearch, userId, refetchDecks])

  const filteredItems = savedItems
  const hasMore = savedItems.length < totalItems
  const selectedWords = useMemo(() => {
    return savedItems.filter((item) => selectedWordIds.has(item.saved_id))
  }, [savedItems, selectedWordIds])

  const selectedCount = selectedWordIds.size

  const handleToggleSelect = (item: SavedMeaningItem) => {
    setSelectedWordIds((prev) => {
      const next = new Set(prev)
      if (next.has(item.saved_id)) {
        next.delete(item.saved_id)
      } else {
        if (next.size >= MAX_DECK_WORDS) {
          showToast({
            type: 'warning',
            title: t('vocabulary.limitReached'),
            message: t('vocabulary.maxDeckWords', { max: MAX_DECK_WORDS }),
          })
          return prev
        }
        next.add(item.saved_id)
      }
      return next
    })
  }

  const handleSelectAllCurrentPage = () => {
    setSelectedWordIds((prev) => {
      const next = new Set(prev)
      for (const item of filteredItems) {
        if (next.size >= MAX_DECK_WORDS) break
        next.add(item.saved_id)
      }
      return next
    })
  }

  const handleClearSelection = () => {
    setSelectedWordIds(new Set())
  }

  const handleUnsave = (item: SavedMeaningItem) => {
    if (!userId) {
      showToast({
        title: t('auth.login'),
        message: t('vocabExtra.loginRequired'),
        type: 'info',
      })
      return
    }

    showConfirm({
      title: t('vocabExtra.unsaveConfirmTitle'),
      message: t('vocabExtra.unsaveConfirmMsg', { word: item.word }),
      confirmText: t('common.delete'),
      cancelText: t('common.cancel'),
      variant: 'destructive',
      onConfirm: async () => {
        try {
          setUnsavingId(item.saved_id)
          lastLocalMutationAtRef.current = Date.now()
          await vocabularyService.unsaveVocabulary(
            userId,
            item.lexical_item_id,
            item.meaning_index,
          )
          setSavedItems((prev) => prev.filter((i) => i.saved_id !== item.saved_id))
          setSelectedWordIds((prev) => {
            const next = new Set(prev)
            next.delete(item.saved_id)
            return next
          })
          setTotalItems((prev) => Math.max(0, prev - 1))
        } catch {
          showToast({
            title: t('common.error'),
            message: t('vocabExtra.cannotUnsaveWord'),
            type: 'error',
          })
        } finally {
          setUnsavingId(null)
        }
      },
    })
  }

  const handleAddToDeckSuccess = (removedWordIds: string[]) => {
    lastLocalMutationAtRef.current = Date.now()
    if (removedWordIds.length > 0) {
      setSavedItems((prev) => prev.filter((i) => !removedWordIds.includes(i.saved_id)))
      setTotalItems((prev) => Math.max(0, prev - removedWordIds.length))
    }
    setSelectedWordIds(new Set())
    refetchDecks()
  }

  return (
    <SafeAreaView
      className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'}
      edges={['top']}
    >
      
      <View className="flex-row items-center px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-2.5">
          <Text className="text-base font-black text-textPrimary">{t('vocabExtra.notebookTitle')}</Text>
          <Text className="text-[11px] text-textTertiary font-medium">
            {t('vocabExtra.savedWordsCount', { count: totalItems })}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <TouchableOpacity
            onPress={() => router.push('/vocabulary/wrong-words' as never)}
            className="w-9 h-9 rounded-xl bg-rose-500/10 items-center justify-center border border-rose-500/20"
            activeOpacity={0.7}
            accessibilityLabel={isVi ? 'Từ hay sai' : 'Wrong words'}
          >
            <AlertTriangle size={17} color="#f43f5e" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push('/vocabulary/lookup')}
            className="w-9 h-9 rounded-xl bg-primarySoft items-center justify-center border border-primary/20"
            activeOpacity={0.7}
          >
            <Search size={18} color={theme.colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <View className="px-4 py-3 bg-surface border-b border-border/60">
        <View className="flex-row items-center bg-surfaceSubtle border border-border/80 rounded-2xl px-3.5 h-11">
          <Search size={16} color={theme.colors.textTertiary} />
          <TextInput
            className="flex-1 ml-2 text-xs text-textPrimary"
            placeholder={t('vocabExtra.searchNotebookPlaceholder')}
            placeholderTextColor={theme.colors.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            clearButtonMode="while-editing"
          />
        </View>

        {filteredItems.length > 0 && (
          <View className="flex-row items-center justify-between mt-2.5 pt-2 border-t border-border/60">
            <View className="flex-row items-center gap-2">
              <TouchableOpacity
                onPress={handleSelectAllCurrentPage}
                activeOpacity={0.7}
              >
                <Text className="text-xs font-bold text-primary">
                  {t('vocabulary.selectAll')}
                </Text>
              </TouchableOpacity>
              {selectedCount > 0 && (
                <>
                  <Text className="text-xs text-border">•</Text>
                  <TouchableOpacity
                    onPress={handleClearSelection}
                    activeOpacity={0.7}
                  >
                    <Text className="text-xs font-bold text-rose-500">
                      {t('vocabulary.deselect')}
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>

            <Text className="text-[11px] text-textTertiary font-medium">
              {t('vocabulary.maxWordsPerDeck', { max: MAX_DECK_WORDS })}
            </Text>
          </View>
        )}
      </View>

      <View className="flex-1 bg-background">
      {isLoading && savedItems.length === 0 ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-2 text-xs text-textSecondary font-medium">{t('vocabExtra.loadingNotebook')}</Text>
        </View>
      ) : loadError && savedItems.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Text accessibilityRole="alert" className="text-sm font-bold text-textPrimary text-center">{t('vocabExtra.cannotLoadSavedWords')}</Text>
          <TouchableOpacity
            accessibilityRole="button"
            className="mt-4 bg-primary px-6 py-3 rounded-2xl"
            onPress={() => void fetchSavedWords(1, debouncedSearch)}
            activeOpacity={0.85}
          >
            <Text className="text-white text-xs font-bold">{t('common.retry', { defaultValue: 'Thử lại' })}</Text>
          </TouchableOpacity>
        </View>
      ) : filteredItems.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-16 h-16 rounded-3xl bg-surfaceSubtle items-center justify-center mb-4 border border-border">
            <BookOpen size={30} color={theme.colors.textTertiary} />
          </View>
          <Text className="text-base font-bold text-textPrimary">{t('vocabExtra.noWordsInNotebook')}</Text>
          <Text className="text-xs text-textSecondary text-center mt-2 leading-5 max-w-[280px]">
            {searchQuery ? t('vocabExtra.noWordMatchQuery') : t('vocabExtra.saveWordsPrompt')}
          </Text>
          <TouchableOpacity
            className="flex-row items-center bg-primary px-6 py-3 rounded-2xl mt-5 shadow-sm gap-2"
            onPress={() => router.push('/vocabulary/lookup')}
            activeOpacity={0.85}
          >
            <Sparkles size={16} color="#ffffff" />
            <Text className="text-white text-xs font-bold">{t('vocabExtra.lookupDictNow')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item.saved_id}
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (hasMore && !isLoading) setPage((current) => current + 1)
          }}
          ListHeaderComponent={
            totalItems > 0 && totalItems < MIN_DECK_WORDS && myDecks.length === 0 ? (
              <View className="bg-amber-500/10 border border-amber-500/25 rounded-2xl px-3.5 py-2.5 flex-row items-center gap-2">
                <Sparkles size={15} color="#d97706" />
                <Text className="flex-1 text-xs font-semibold text-amber-800 dark:text-amber-300 leading-4">
                  {t('vocabExtra.notebookMinPackageHint', { min: MIN_DECK_WORDS, current: totalItems })}
                </Text>
              </View>
            ) : undefined
          }
          ListFooterComponent={isLoading && !refreshing && savedItems.length > 0 ? <ActivityIndicator color={colors.primary} /> : undefined}
          contentContainerStyle={{
            padding: 16,
            gap: 12,
            paddingBottom: selectedCount > 0 ? 110 : 32,
          }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          renderItem={({ item }) => {
            const isSelected = selectedWordIds.has(item.saved_id)
            const isMaxReached = selectedCount >= MAX_DECK_WORDS && !isSelected

            return (
              <SavedItemCard
                item={item}
                isSelected={isSelected}
                isMaxReached={isMaxReached}
                onToggleSelect={() => handleToggleSelect(item)}
                onUnsave={handleUnsave}
                isUnsaving={unsavingId === item.saved_id}
              />
            )
          }}
        />
      )}

      {selectedCount > 0 && (
        <View
          className="absolute left-4 right-4 bg-surface rounded-3xl border border-primary/30 p-3.5 shadow-xl flex-row items-center justify-between"
          style={{ bottom: Math.max(insets.bottom, 16) }}
        >
          <View className="flex-row items-center gap-2.5 flex-1 pr-2">
            <View className="w-8 h-8 rounded-full bg-primary items-center justify-center shadow-xs">
              <Text className="text-xs font-black text-white">{selectedCount}</Text>
            </View>
            <View className="flex-1">
              <Text className="text-xs font-bold text-textPrimary">
                {t('vocabulary.selectedCountOfMax', { count: selectedCount, max: MAX_DECK_WORDS })}
              </Text>
              {selectedCount < MIN_DECK_WORDS ? (
                <Text className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 mt-0.5">
                  {myDecks.length > 0
                    ? isVi
                      ? `Có thể thêm vào bộ có sẵn · Tạo mới cần ${MIN_DECK_WORDS} từ`
                      : `Can add to existing deck · New deck needs ${MIN_DECK_WORDS}`
                    : t('vocabulary.needMoreWords', { count: MIN_DECK_WORDS - selectedCount })}
                </Text>
              ) : null}
            </View>
          </View>

          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              className={`px-3.5 py-2.5 rounded-2xl flex-row items-center gap-1.5 shadow-xs ${
                selectedCount >= MIN_DECK_WORDS || myDecks.length > 0 ? 'bg-primary' : 'bg-primary/40'
              }`}
              disabled={selectedCount < MIN_DECK_WORDS && myDecks.length === 0}
              onPress={() => setIsAddToDeckModalOpen(true)}
              activeOpacity={0.85}
            >
              <Layers size={14} color="#ffffff" />
              <Text className="text-xs font-black text-white">
                {t('vocabulary.packageDeck')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="w-9 h-9 rounded-2xl bg-surfaceSubtle border border-border/80 items-center justify-center"
              onPress={handleClearSelection}
              activeOpacity={0.7}
            >
              <X size={15} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>
      )}
      </View>

      <AddSavedWordsToDeckModal
        visible={isAddToDeckModalOpen}
        onClose={() => setIsAddToDeckModalOpen(false)}
        selectedWords={selectedWords}
        existingDecks={myDecks}
        userId={userId}
        onSuccess={handleAddToDeckSuccess}
      />
    </SafeAreaView>
  )
}
