// Bảng lưu từ vựng từ bài Speaking: chọn nghĩa đúng với câu đã nói rồi lưu vào sổ từ và thêm nhanh vào bộ thẻ.
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { BookmarkCheck, BookOpen, Check, Layers, Plus, X } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { SpeakingVocabularyContributeForm } from '@/features/practice/components/speaking.vocabulary.contribute.form'
import { vocabularyService, type LookupResultItem } from '@/features/vocabulary/services/vocabulary.service'
import {
  speakingVocabularyService,
  validSpeakingWordTarget,
  type SpeakingWordDetail,
  type SpeakingWordSource,
  type SpeakingWordTarget,
} from '@/features/practice/services/speaking.vocabulary.service'

const normalize = (word: string) => word.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ')

interface SavedWordInfo {
  word: string
  lexical_item_id: string
  meaning_index: number
  meaning_text?: string
}

export function SpeakingVocabularySaveSheet({
  target,
  onClose,
}: {
  target: SpeakingWordTarget | null
  onClose: () => void
}) {
  const { i18n } = useTranslation()
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const vi = i18n.language !== 'en'
  const userId = useAuthStore((s) => s.user?.user_id)
  const queryClient = useQueryClient()
  const [source, setSource] = useState<SpeakingWordSource | null>(null)
  const [items, setItems] = useState<LookupResultItem[]>([])
  const [item, setItem] = useState<LookupResultItem | null>(null)
  const [detail, setDetail] = useState<SpeakingWordDetail | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [savedInfo, setSavedInfo] = useState<SavedWordInfo | null>(null)
  const [addedDeckIds, setAddedDeckIds] = useState<string[]>([])
  const [addingDeckId, setAddingDeckId] = useState<string | null>(null)
  const [addDeckError, setAddDeckError] = useState('')
  const [error, setError] = useState('')
  const [query, setQuery] = useState(target?.word || '')
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    setQuery(target?.word || '')
  }, [target?.word])

  const load = useCallback(async () => {
    if (!target) return
    setLoading(true)
    setError('')
    setItem(null)
    setDetail(null)
    setSaved(false)
    setSavedInfo(null)
    setAddedDeckIds([])
    setAddingDeckId(null)
    setAddDeckError('')
    setConfirmed(false)
    try {
      if (!validSpeakingWordTarget(target)) throw new Error('invalid')
      const [src, lookup] = await Promise.all([
        speakingVocabularyService.source(target),
        vocabularyService.lookup(target.word, 5),
      ])
      setSource(src)
      setItems(lookup.results)
    } catch {
      setError(
        vi
          ? 'Chưa tải được thông tin từ này. Hãy thử lại.'
          : 'Could not load this word. Please retry.',
      )
    } finally {
      setLoading(false)
    }
  }, [target, vi])

  useEffect(() => {
    void load()
  }, [load])

  const decksQuery = useQuery({
    queryKey: ['vocabulary', 'my-enrollments', userId],
    queryFn: () => vocabularyService.getMyEnrollments(),
    enabled: Boolean(saved && userId),
  })

  const ownedDecks = useMemo(
    () =>
      (decksQuery.data || []).filter(
        (deck) => deck.creator_id === userId && deck.creator_type === 'USER',
      ),
    [decksQuery.data, userId],
  )

  const search = async () => {
    const next = query.trim()
    if (!next || searching) return
    setSearching(true)
    setError('')
    setItem(null)
    setDetail(null)
    try {
      const lookup = await vocabularyService.lookup(next, 5)
      setItems(lookup.results)
    } catch {
      setError(vi ? 'Chưa tra được từ điển.' : 'Dictionary lookup failed.')
    } finally {
      setSearching(false)
    }
  }

  /** Từ vừa được đóng góp: lưu ngay với nghĩa đầu tiên, đã xác nhận. */
  const saveCreated = async (created: SpeakingWordDetail) => {
    const id = created.id || created._id
    if (!target || !id) return
    setSaving(true)
    setError('')
    try {
      const res = await speakingVocabularyService.save(target, id, 0, true)
      const firstMeaning = created.meanings?.[0]
      setSavedInfo({
        word: res?.word || created.word || target.word,
        lexical_item_id: id,
        meaning_index: 0,
        meaning_text: vi
          ? firstMeaning?.definition_vi || firstMeaning?.definition_en
          : firstMeaning?.definition_en || firstMeaning?.definition_vi,
      })
      setSaved(true)
      void queryClient.invalidateQueries({ queryKey: ['vocabulary'] })
    } catch {
      setError(
        vi
          ? 'Đã gửi đóng góp nhưng chưa lưu được vào sổ từ. Hãy thử lại.'
          : 'The contribution was sent but saving to your notebook failed. Please retry.',
      )
    } finally {
      setSaving(false)
    }
  }

  const choose = async (next: LookupResultItem) => {
    setItem(next)
    setDetail(null)
    setError('')
    try {
      setDetail(await speakingVocabularyService.detail(next.id))
    } catch {
      setError(vi ? 'Chưa tải được nghĩa của từ.' : 'Could not load the meanings.')
    }
  }

  const needsConfirmation =
    Boolean(source?.requires_confirmation) ||
    normalize(item?.word || '') !== normalize(source?.original_word || target?.word || '')

  const save = async (meaningIndex: number) => {
    if (!target || !item) return
    if (needsConfirmation && !confirmed) {
      setError(
        vi
          ? 'Hãy xác nhận đây đúng là từ bạn đã nói trước khi lưu.'
          : 'Please confirm this is the word you said before saving.',
      )
      return
    }
    setSaving(true)
    setError('')
    try {
      const res = await speakingVocabularyService.save(
        target,
        item.id,
        meaningIndex,
        confirmed || !needsConfirmation,
      )
      const chosenMeaning = detail?.meanings?.[meaningIndex]
      setSavedInfo({
        word: res?.word || item.word || target.word,
        lexical_item_id: item.id,
        meaning_index: meaningIndex,
        meaning_text: vi
          ? chosenMeaning?.definition_vi || chosenMeaning?.definition_en
          : chosenMeaning?.definition_en || chosenMeaning?.definition_vi,
      })
      setSaved(true)
      void queryClient.invalidateQueries({ queryKey: ['vocabulary'] })
    } catch {
      setError(vi ? 'Chưa lưu được từ vựng. Hãy thử lại.' : 'Could not save the word. Please retry.')
    } finally {
      setSaving(false)
    }
  }

  const handleAddToDeck = async (deckId: string) => {
    if (!savedInfo || !deckId || addingDeckId || addedDeckIds.includes(deckId)) return
    setAddingDeckId(deckId)
    setAddDeckError('')
    try {
      await vocabularyService.addCardToDeck(deckId, {
        lexical_item_id: savedInfo.lexical_item_id,
        meaning_index: savedInfo.meaning_index,
      })
      setAddedDeckIds((prev) => (prev.includes(deckId) ? prev : [...prev, deckId]))
      void queryClient.invalidateQueries({ queryKey: ['vocabulary'] })
    } catch {
      setAddDeckError(
        vi
          ? 'Chưa thêm được vào bộ thẻ. Từ vẫn được giữ trong Sổ tay; bạn có thể thử lại.'
          : 'Could not add to the deck. The word remains saved in your notebook; you can retry.',
      )
    } finally {
      setAddingDeckId(null)
    }
  }

  const handleOpenNotebook = () => {
    onClose()
    router.push('/vocabulary/notebook')
  }

  return (
    <Modal visible={!!target} transparent statusBarTranslucent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 justify-end bg-black/40"
      >
        <View
          className="bg-surface rounded-t-3xl px-5 pt-5 gap-3 max-h-[85%]"
          style={{ paddingBottom: Math.max(insets.bottom, 20) }}
        >
          <View className="flex-row items-center justify-between gap-2">
            <Text className="text-lg font-black text-textPrimary flex-1" numberOfLines={1}>
              {vi ? 'Lưu từ để học' : 'Save word to learn'}: {target?.word}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={vi ? 'Đóng' : 'Close'}
              hitSlop={8}
              onPress={onClose}
              className="w-9 h-9 rounded-full bg-surfaceSubtle items-center justify-center"
            >
              <X size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ gap: 10, paddingBottom: 12 }}
          >
            {loading ? <ActivityIndicator size="small" color={colors.primary} /> : null}
            {source ? (
              <View className="bg-surfaceSubtle rounded-2xl p-3 gap-1">
                <Text className="text-[11px] font-bold text-textTertiary">
                  {source.exercise_title}
                  {source.turn_number ? ` · ${vi ? 'Lượt' : 'Turn'} ${source.turn_number}` : ''}
                </Text>
                <Text className="text-xs text-textSecondary">“{source.transcript}”</Text>
              </View>
            ) : null}
            {!saved && source ? (
              <View className="flex-row items-center gap-2">
                <TextInput
                  value={query}
                  maxLength={120}
                  onChangeText={setQuery}
                  onSubmitEditing={() => void search()}
                  returnKeyType="search"
                  placeholderTextColor={colors.textTertiary}
                  accessibilityLabel={vi ? 'Từ bạn muốn học' : 'Word you want to learn'}
                  className="flex-1 border border-border/70 rounded-xl px-3 py-2 text-sm text-textPrimary bg-surface"
                />
                <TouchableOpacity
                  accessibilityRole="button"
                  disabled={!query.trim() || searching}
                  onPress={() => void search()}
                  className="px-3 py-2.5 rounded-xl border border-border bg-surface"
                >
                  <Text className="text-xs font-bold text-primary">
                    {searching ? '…' : vi ? 'Tra từ' : 'Look up'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}
            {error ? (
              <View className="flex-row items-center justify-between bg-errorSoft border border-error/20 p-3 rounded-xl">
                <Text className="text-xs text-error flex-1">{error}</Text>
                {!source ? (
                  <TouchableOpacity onPress={() => void load()}>
                    <Text className="text-xs font-bold text-error">{vi ? 'Thử lại' : 'Retry'}</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : null}
            {saved ? (
              <View className="gap-3">
                <View className="bg-successSoft border border-success/25 p-3.5 rounded-2xl gap-2.5">
                  <View className="flex-row items-center justify-between gap-2">
                    <View className="flex-row items-center gap-2 flex-1">
                      <BookmarkCheck size={18} color={colors.success} />
                      <Text className="text-xs font-bold text-success flex-1">
                        {vi ? 'Đã lưu vào sổ từ vựng.' : 'Saved to your vocabulary.'}
                      </Text>
                    </View>
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={handleOpenNotebook}
                      activeOpacity={0.8}
                      className="flex-row items-center gap-1 px-2.5 py-1.5 rounded-xl bg-surface border border-success/30"
                    >
                      <BookOpen size={13} color={colors.primary} />
                      <Text className="text-[11px] font-bold text-primary">
                        {vi ? 'Xem trong Sổ tay' : 'View notebook'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  {savedInfo?.meaning_text ? (
                    <Text className="text-xs text-textSecondary leading-4">
                      {vi ? 'Nghĩa' : 'Meaning'} #{savedInfo.meaning_index + 1}: {savedInfo.meaning_text}
                    </Text>
                  ) : null}
                </View>

                <Text className="text-xs text-textSecondary leading-4 px-0.5">
                  {vi
                    ? 'Thêm từ vào bộ thẻ rồi bắt đầu học để cập nhật tiến độ và lịch ôn SRS từ vựng.'
                    : 'Add this word to a deck and start learning to update vocabulary progress and SRS scheduling.'}
                </Text>

                {savedInfo ? (
                  <View className="rounded-2xl border border-border/80 bg-surfaceSubtle/60 p-3.5 gap-2.5">
                    <View className="flex-row items-center gap-1.5">
                      <Layers size={14} color={colors.primary} />
                      <Text className="text-xs font-extrabold text-textPrimary">
                        {vi ? 'Thêm vào bộ thẻ của bạn' : 'Add to your deck'}
                      </Text>
                    </View>

                    {decksQuery.isPending ? (
                      <View className="flex-row items-center gap-2 py-2">
                        <ActivityIndicator size="small" color={colors.primary} />
                        <Text className="text-xs text-textSecondary">
                          {vi ? 'Đang tải bộ thẻ…' : 'Loading decks…'}
                        </Text>
                      </View>
                    ) : decksQuery.isError ? (
                      <View className="flex-row items-center justify-between gap-2 rounded-xl border border-error/25 bg-errorSoft p-2.5">
                        <Text className="text-xs text-error flex-1">
                          {vi
                            ? 'Từ đã lưu, nhưng chưa tải được bộ thẻ.'
                            : 'The word is saved, but decks could not be loaded.'}
                        </Text>
                        <TouchableOpacity
                          accessibilityRole="button"
                          onPress={() => void decksQuery.refetch()}
                          className="px-2.5 py-1 rounded-lg bg-surface border border-error/30"
                        >
                          <Text className="text-[11px] font-bold text-error">
                            {vi ? 'Tải lại' : 'Retry'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    ) : ownedDecks.length > 0 ? (
                      <View className="gap-2">
                        {ownedDecks.map((deck) => {
                          const deckId = deck._id || deck.id || ''
                          if (!deckId) return null
                          const cardCount = deck.card_count ?? 0
                          const isFull = cardCount >= 100
                          const isAdded = addedDeckIds.includes(deckId)
                          const isAdding = addingDeckId === deckId
                          const disabled = isFull || isAdded || Boolean(addingDeckId)
                          return (
                            <TouchableOpacity
                              key={deckId}
                              accessibilityRole="button"
                              disabled={disabled}
                              onPress={() => void handleAddToDeck(deckId)}
                              activeOpacity={0.8}
                              className={`flex-row items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 ${
                                isAdded
                                  ? 'border-success/35 bg-successSoft'
                                  : isFull
                                    ? 'border-border/50 bg-surfaceSubtle opacity-60'
                                    : 'border-border/80 bg-surface'
                              }`}
                            >
                              <View className="flex-1 min-w-0">
                                <Text
                                  className="text-xs font-bold text-textPrimary"
                                  numberOfLines={1}
                                >
                                  {deck.name}
                                </Text>
                                <Text className="text-[11px] text-textTertiary mt-0.5">
                                  {isFull
                                    ? vi
                                      ? `${cardCount} thẻ · Đã đủ 100 thẻ`
                                      : `${cardCount} cards · 100-card limit reached`
                                    : vi
                                      ? `${cardCount} thẻ`
                                      : `${cardCount} cards`}
                                </Text>
                              </View>

                              {isAdded ? (
                                <View className="flex-row items-center gap-1 px-2.5 py-1 rounded-lg bg-surface border border-success/30">
                                  <Check size={13} color={colors.success} />
                                  <Text className="text-[11px] font-bold text-success">
                                    {vi ? 'Đã thêm' : 'Added'}
                                  </Text>
                                </View>
                              ) : isAdding ? (
                                <ActivityIndicator size="small" color={colors.primary} />
                              ) : isFull ? (
                                <Text className="text-[11px] font-semibold text-textTertiary">
                                  {vi ? 'Đầy' : 'Full'}
                                </Text>
                              ) : (
                                <View className="flex-row items-center gap-1 px-2.5 py-1 rounded-lg bg-primarySoft border border-primary/25">
                                  <Plus size={13} color={colors.primary} />
                                  <Text className="text-[11px] font-bold text-primary">
                                    {vi ? 'Thêm' : 'Add'}
                                  </Text>
                                </View>
                              )}
                            </TouchableOpacity>
                          )
                        })}
                      </View>
                    ) : (
                      <Text className="text-xs text-textSecondary leading-4">
                        {vi
                          ? 'Bạn chưa có bộ thẻ cá nhân phù hợp. Có thể tích lũy từ trong Sổ tay và tạo bộ thẻ khi có ít nhất 5 từ.'
                          : 'No personal deck is available yet. Collect words in your notebook and create a deck once you have at least 5 words.'}
                      </Text>
                    )}

                    {addDeckError ? (
                      <View className="rounded-xl border border-error/25 bg-errorSoft px-3 py-2">
                        <Text accessibilityRole="alert" className="text-xs text-error">
                          {addDeckError}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </View>
            ) : null}
            {!loading && !items.length && source && !saved ? (
              <SpeakingVocabularyContributeForm
                key={target?.word}
                initialWord={query}
                vi={vi}
                disabled={saving}
                onCreated={(created) => void saveCreated(created)}
              />
            ) : null}
            {!saved && items.map((entry) => (
              <TouchableOpacity
                key={entry.id}
                onPress={() => void choose(entry)}
                className={`border rounded-2xl p-3 ${
                  item?.id === entry.id ? 'border-primary bg-primarySoft' : 'border-border/70'
                }`}
              >
                <Text className="text-sm font-black text-textPrimary">
                  {entry.word}
                  {entry.ipa ? ` /${entry.ipa.replace(/^\/|\/$/g, '')}/` : ''}
                </Text>
                <Text className="text-xs text-textSecondary">
                  {entry.meaning || entry.pos.join(', ')}
                </Text>
              </TouchableOpacity>
            ))}
            {!saved && item && needsConfirmation ? (
              <TouchableOpacity
                accessibilityRole="checkbox"
                accessibilityState={{ checked: confirmed }}
                onPress={() => setConfirmed((value) => !value)}
                className="flex-row items-center gap-2 p-2"
              >
                <View
                  className={`w-5 h-5 rounded border items-center justify-center ${
                    confirmed ? 'bg-primary border-primary' : 'border-border'
                  }`}
                >
                  {confirmed ? (
                    <Text className="text-[11px] text-primaryForeground font-black">✓</Text>
                  ) : null}
                </View>
                <Text className="text-xs text-textPrimary flex-1">
                  {vi
                    ? `Tôi xác nhận đây là từ “${target?.word}” tôi đã nói.`
                    : `I confirm this is the word “${target?.word}” I said.`}
                </Text>
              </TouchableOpacity>
            ) : null}
            {!saved && item && detail
              ? detail.meanings.map((meaning, index) => (
                  <TouchableOpacity
                    key={`${meaning.part_of_speech}-${index}`}
                    disabled={saving}
                    onPress={() => void save(index)}
                    className="border border-border/70 rounded-2xl p-3 gap-1"
                  >
                    <Text className="text-[11px] font-bold text-primary">{meaning.part_of_speech}</Text>
                    <Text className="text-sm text-textPrimary">{meaning.definition_vi}</Text>
                    {meaning.examples?.[0] ? (
                      <Text className="text-xs text-textSecondary">{meaning.examples[0].sentence_en}</Text>
                    ) : null}
                    <Text className="text-[11px] font-bold text-primary">
                      {saving ? (vi ? 'Đang lưu…' : 'Saving…') : vi ? 'Lưu nghĩa này' : 'Save this meaning'}
                    </Text>
                  </TouchableOpacity>
                ))
              : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}
