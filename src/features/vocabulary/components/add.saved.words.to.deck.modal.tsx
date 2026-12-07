// Modal đóng gói các từ vựng đã chọn từ Sổ tay vào Bộ thẻ Flashcard (Min 5 từ, Max 100 từ)
import { useRef, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Share,
} from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { randomUUID } from 'expo-crypto'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'expo-router'
import {
  Layers,
  Plus,
  Check,
  AlertCircle,
  Sparkles,
  Trash2,
  Lock,
  Globe,
  Share2,
  CheckCircle2,
  Play,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { AppModal } from '@/components/ui/modal/app.modal'
import { showConfirm, showToast } from '@/components/ui/feedback/feedback.service'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useFreeDeckLimitsQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import {
  extractDeckQuotaError,
  FREE_MAX_OWNED_DECKS,
  isDeckOwnedByUser,
  isVocabularyVipUser,
} from '@/features/vocabulary/utils/deck.filter.utils'
import {
  vocabularyService,
  type SavedMeaningItem,
  type Deck,
} from '@/features/vocabulary/services/vocabulary.service'

export const MIN_DECK_WORDS = 5
export const MAX_DECK_WORDS = 100

interface AddSavedWordsToDeckModalProps {
  visible: boolean
  onClose: () => void
  selectedWords: SavedMeaningItem[]
  existingDecks: Deck[]
  userId?: string
  onSuccess: (removedWordIds: string[]) => void
}

export function AddSavedWordsToDeckModal({
  visible,
  onClose,
  selectedWords,
  existingDecks,
  userId,
  onSuccess,
}: AddSavedWordsToDeckModalProps) {
  const { i18n } = useTranslation()
  const isEn = i18n.language === 'en'
  const router = useRouter()
  const queryClient = useQueryClient()
  const activeOpRef = useRef<{ fingerprint: string; operationId: string } | null>(null)

  const [mode, setMode] = useState<'create' | 'existing'>('create')
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null)
  const [deckName, setDeckName] = useState('')
  const [deckDescription, setDeckDescription] = useState('')
  const [targetBand, setTargetBand] = useState('500-650')
  const [visibility, setVisibility] = useState<'PRIVATE' | 'PUBLIC'>('PRIVATE')
  const [removeAfterAdd, setRemoveAfterAdd] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [createdSuccess, setCreatedSuccess] = useState<{
    deckId: string
    deckName: string
    visibility: 'PRIVATE' | 'PUBLIC'
    removedIds: string[]
  } | null>(null)

  const selectedCount = selectedWords.length
  const isMinSatisfied = selectedCount >= MIN_DECK_WORDS
  const isMaxSatisfied = selectedCount <= MAX_DECK_WORDS

  const editableDecks = existingDecks.filter(
    (d) => (d.creator_type || 'USER').toUpperCase() !== 'SYSTEM',
  )
  const authUser = useAuthStore((state) => state.user)
  const { data: freeDeckLimits } = useFreeDeckLimitsQuery()
  const ownedDecksLimit = freeDeckLimits?.free_owned_decks_limit ?? FREE_MAX_OWNED_DECKS
  const isVipUser = isVocabularyVipUser(authUser)
  const ownedDecksCount = existingDecks.filter((d) => isDeckOwnedByUser(d, userId)).length
  const isCreateLimitReached = !isVipUser && ownedDecksCount >= ownedDecksLimit

  const targetExistingDeck = editableDecks.find((d) => (d._id || d.id) === selectedDeckId)
  const currentDeckCount = targetExistingDeck?.card_count || 0
  const isExistingDeckOverflow =
    mode === 'existing' && targetExistingDeck && currentDeckCount + selectedCount > MAX_DECK_WORDS
  const isForkCreateBlocked =
    mode === 'existing' &&
    Boolean(targetExistingDeck) &&
    !isDeckOwnedByUser(targetExistingDeck!, userId) &&
    isCreateLimitReached

  const canSubmit =
    !isSubmitting &&
    isMinSatisfied &&
    isMaxSatisfied &&
    (mode === 'create'
      ? deckName.trim().length > 0 && !isCreateLimitReached
      : Boolean(selectedDeckId) && !isExistingDeckOverflow && !isForkCreateBlocked)

  const handleClose = () => {
    if (isSubmitting) return
    setDeckName('')
    setDeckDescription('')
    setSelectedDeckId(null)
    setMode('create')
    setVisibility('PRIVATE')
    setCreatedSuccess(null)
    onClose()
  }

  const handleShareDeck = async () => {
    if (!createdSuccess) return
    const appShareUrl = `https://lingosphere.edu.vn/vocabulary/learn/${createdSuccess.deckId}`
    try {
      await Share.share({
        title: createdSuccess.deckName,
        message: `${createdSuccess.deckName} - LingoSphere Flashcard Deck:\n${appShareUrl}`,
      })
    } catch {}
  }

  const handleSubmit = async () => {
    if (!canSubmit) return

    const sortedWordKeys = selectedWords
      .map((w) => `${w.lexical_item_id}:${w.meaning_index}`)
      .sort()
      .join(',')
    const fingerprint = JSON.stringify({
      mode,
      deckId: selectedDeckId || '',
      deckName: deckName.trim(),
      visibility,
      removeAfterAdd,
      words: sortedWordKeys,
    })
    const storageKey = `vocab-package-op:${userId || 'guest'}:${fingerprint}`

    try {
      setIsSubmitting(true)
      let operationId =
        activeOpRef.current?.fingerprint === fingerprint
          ? activeOpRef.current.operationId
          : null

      if (!operationId) {
        try {
          operationId = await AsyncStorage.getItem(storageKey)
        } catch {}
      }
      if (!operationId) {
        operationId = randomUUID()
        activeOpRef.current = { fingerprint, operationId }
        try {
          await AsyncStorage.setItem(storageKey, operationId)
        } catch {}
      }

      const res = await vocabularyService.packageSavedWords({
        operation_id: operationId,
        ...(mode === 'existing' && selectedDeckId ? { deck_id: selectedDeckId } : {}),
        ...(mode === 'create'
          ? {
              name: deckName.trim(),
              description:
                deckDescription.trim() ||
                (isEn ? 'Personal notebook deck' : 'Bộ thẻ tạo từ sổ tay cá nhân'),
              visibility,
              settings: { target_band: targetBand },
            }
          : {}),
        words: selectedWords.map((word) => ({
          lexical_item_id: word.lexical_item_id,
          meaning_index: word.meaning_index,
          word: word.word,
          meaning: word.meaning,
          part_of_speech: word.part_of_speech,
          ipa: word.ipa,
          cefr: word.cefr,
          examples: word.examples,
          audio_us: word.audio_us,
          audio_uk: word.audio_uk,
        })),
        remove_after_add: removeAfterAdd,
      })

      const targetDeckId = res.deck_id || selectedDeckId || ''
      const removedIds =
        Array.isArray(res.removed_ids) && res.removed_ids.length > 0
          ? res.removed_ids
          : removeAfterAdd
            ? selectedWords.map((w) => w.saved_id)
            : []

      activeOpRef.current = null
      try {
        await AsyncStorage.removeItem(storageKey)
      } catch {}
      void queryClient.invalidateQueries({ queryKey: ['vocabulary'] })

      if (mode === 'create' && targetDeckId) {
        setCreatedSuccess({
          deckId: targetDeckId,
          deckName: res.deck_name || deckName.trim(),
          visibility,
          removedIds,
        })
      } else {
        onSuccess(removedIds)
        handleClose()
      }
    } catch (err) {
      const quotaErr = extractDeckQuotaError(err)
      if (quotaErr) {
        showConfirm({
          title: isEn ? 'Free Plan Limit Reached' : 'Đạt giới hạn gói Miễn phí',
          message:
            quotaErr.message ||
            (isEn
              ? `Free plan allows creating up to ${FREE_MAX_OWNED_DECKS} personal decks. Upgrade to VIP for unlimited decks!`
              : `Gói Miễn phí chỉ tạo tối đa ${FREE_MAX_OWNED_DECKS} bộ thẻ cá nhân. Vui lòng nâng cấp VIP để tạo không giới hạn!`),
          confirmText: isEn ? 'Upgrade VIP' : 'Nâng cấp VIP',
          cancelText: isEn ? 'Later' : 'Để sau',
          variant: 'primary',
          onConfirm: () => {
            handleClose()
            router.push('/upgrade')
          },
        })
        return
      }
      showToast({
        title: isEn ? 'Error' : 'Lỗi',
        message:
          isEn
            ? 'Failed to add words to deck. Please try again.'
            : 'Thêm từ vào bộ thẻ thất bại. Vui lòng thử lại!',
        type: 'error',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const renderFooter = () => {
    if (createdSuccess) return null

    return (
      <View className="flex-row items-center justify-between pt-2 border-t border-border/60">
        <Text className="text-xs text-textTertiary font-medium">
          {isEn ? `Selected: ${selectedCount} words` : `Đã chọn: ${selectedCount} từ`}
        </Text>
        <View className="flex-row gap-2">
          <TouchableOpacity
            className="px-3.5 py-2 rounded-xl bg-surfaceSubtle border border-border/80"
            onPress={handleClose}
            disabled={isSubmitting}
            activeOpacity={0.7}
          >
            <Text className="text-xs font-bold text-textSecondary">{isEn ? 'Cancel' : 'Hủy'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            className={`px-4 py-2 rounded-xl flex-row items-center gap-1.5 shadow-xs ${
              canSubmit ? 'bg-primary' : 'bg-primary/50'
            }`}
            onPress={handleSubmit}
            disabled={!canSubmit}
            activeOpacity={0.8}
          >
            {isSubmitting ? (
              <>
                <ActivityIndicator size="small" color="#ffffff" />
                <Text className="text-xs font-black text-white">{isEn ? 'Processing...' : 'Đang xử lý...'}</Text>
              </>
            ) : (
              <>
                <Check size={14} color="#ffffff" />
                <Text className="text-xs font-black text-white">
                  {mode === 'create'
                    ? isEn
                      ? `Create & Add (${selectedCount})`
                      : `Tạo & Thêm (${selectedCount})`
                    : isEn
                    ? `Add (${selectedCount})`
                    : `Thêm (${selectedCount})`}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  return (
    <AppModal
      visible={visible}
      onClose={handleClose}
      title={
        createdSuccess
          ? isEn
            ? '🎉 Deck is Ready!'
            : '🎉 Bộ thẻ đã sẵn sàng!'
          : isEn
          ? 'Package into Flashcards'
          : 'Đóng gói vào Bộ thẻ Flashcard'
      }
      subtitle={
        createdSuccess
          ? undefined
          : isEn
          ? `Min ${MIN_DECK_WORDS} - Max ${MAX_DECK_WORDS} words per deck`
          : `Tối thiểu ${MIN_DECK_WORDS} từ, tối đa ${MAX_DECK_WORDS} từ`
      }
      footer={renderFooter()}
      maxWidth={460}
      maxHeightRatio={0.9}
    >
      {createdSuccess ? (
        <View className="items-center py-3 gap-4">
          <View className="w-16 h-16 rounded-3xl bg-emerald-500/15 items-center justify-center border border-emerald-500/30">
            <CheckCircle2 size={36} color={theme.colors.success} />
          </View>

          <View className="items-center px-4">
            <Text className="text-base font-black text-textPrimary text-center">
              {isEn ? 'Deck Created Successfully!' : 'Tạo bộ thẻ thành công!'}
            </Text>
            <Text className="text-xs text-textSecondary text-center mt-1">
              {isEn
                ? `Added ${selectedCount} words to "${createdSuccess.deckName}"`
                : `Đã thêm ${selectedCount} từ vào bộ thẻ "${createdSuccess.deckName}"`}
            </Text>
            <View className="flex-row items-center gap-1.5 mt-2 bg-primarySoft px-3 py-1 rounded-full border border-primary/20">
              {createdSuccess.visibility === 'PUBLIC' ? (
                <Globe size={13} color={theme.colors.primary} />
              ) : (
                <Lock size={13} color={theme.colors.primary} />
              )}
              <Text className="text-[11px] font-bold text-primary">
                {createdSuccess.visibility === 'PUBLIC'
                  ? isEn
                    ? 'Public Deck'
                    : 'Chế độ Công khai (Public)'
                  : isEn
                  ? 'Private Deck'
                  : 'Chế độ Riêng tư (Private)'}
              </Text>
            </View>
          </View>

          {/* Chia sẻ bộ thẻ */}
          <View className="w-full bg-surfaceSubtle p-3.5 rounded-2xl border border-border/80 gap-2">
            <View className="flex-row items-center justify-between">
              <Text className="text-xs font-bold text-textPrimary flex-row items-center">
                {isEn ? 'Share Deck' : 'Chia sẻ bộ thẻ'}
              </Text>
              <Text className="text-[10px] text-textTertiary">
                {createdSuccess.visibility === 'PUBLIC'
                  ? isEn
                    ? 'Anyone can study'
                    : 'Mọi người đều có thể học'
                  : isEn
                  ? 'Only you can study'
                  : 'Chỉ bạn có thể học'}
              </Text>
            </View>
            <TouchableOpacity
              className="flex-row items-center justify-center bg-surface border border-border/80 py-2.5 rounded-xl gap-2"
              onPress={handleShareDeck}
              activeOpacity={0.7}
            >
              <Share2 size={15} color={theme.colors.primary} />
              <Text className="text-xs font-bold text-primary">
                {isEn ? 'Share Link / Copy' : 'Chia sẻ liên kết bộ thẻ'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Action buttons */}
          <View className="w-full flex-row gap-2.5 pt-2">
            <TouchableOpacity
              className="flex-1 py-3 rounded-2xl bg-surfaceSubtle border border-border/80 items-center justify-center"
              onPress={() => {
                onSuccess(createdSuccess.removedIds)
                handleClose()
              }}
              activeOpacity={0.7}
            >
              <Text className="text-xs font-bold text-textSecondary">{isEn ? 'Done & Close' : 'Hoàn tất & Đóng'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 py-3 rounded-2xl bg-primary items-center justify-center flex-row gap-1.5 shadow-xs"
              onPress={() => {
                onSuccess(createdSuccess.removedIds)
                handleClose()
                router.push({
                  pathname: '/vocabulary/[deckId]',
                  params: { deckId: createdSuccess.deckId },
                })
              }}
              activeOpacity={0.85}
            >
              <Play size={14} color="#ffffff" fill="#ffffff" />
              <Text className="text-xs font-black text-white">{isEn ? 'Study Now' : 'Vào học ngay'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} className="gap-3.5">
          {/* Banner SRS Chunking */}
          <View className="bg-primarySoft/60 border border-primary/20 rounded-2xl p-3 flex-row items-start gap-2.5">
            <Sparkles size={16} color={theme.colors.primary} style={{ marginTop: 2 }} />
            <View className="flex-1">
              <Text className="text-xs font-bold text-primary">
                {isEn ? 'Effective Chunking (SRS Method)' : 'Quy tắc bộ thẻ hiệu quả (SRS Chunking):'}
              </Text>
              <Text className="text-[11px] text-textSecondary mt-0.5 leading-4">
                {isEn
                  ? `Each deck requires min ${MIN_DECK_WORDS} and max ${MAX_DECK_WORDS} words to optimize memory retention without cognitive overload.`
                  : `Mỗi bộ thẻ cần tối thiểu ${MIN_DECK_WORDS} từ và tối đa ${MAX_DECK_WORDS} từ để tối ưu khả năng ghi nhớ dài hạn mà không gây quá tải.`}
              </Text>
            </View>
          </View>

          {/* Cảnh báo thiếu từ */}
          {!isMinSatisfied && (
            <View className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-2.5 flex-row items-center gap-2">
              <AlertCircle size={15} color="#d97706" />
              <Text className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 flex-1">
                {isEn
                  ? `Select at least ${MIN_DECK_WORDS} words (currently ${selectedCount}/${MIN_DECK_WORDS}).`
                  : `Cần chọn ít nhất ${MIN_DECK_WORDS} từ để tạo bộ thẻ (hiện tại: ${selectedCount}/${MIN_DECK_WORDS}).`}
              </Text>
            </View>
          )}

          {/* Cảnh báo giới hạn tạo bộ thẻ gói Free */}
          {isCreateLimitReached && (mode === 'create' || isForkCreateBlocked) ? (
            <View className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3 flex-row items-center justify-between gap-2">
              <View className="flex-row items-start gap-2 flex-1">
                <AlertCircle size={15} color="#d97706" style={{ marginTop: 1 }} />
                <Text className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 flex-1 leading-4">
                  {isEn
                    ? `Free plan allows max ${ownedDecksLimit} personal decks (${ownedDecksCount}/${ownedDecksLimit}). Upgrade to VIP for unlimited decks.`
                    : `Gói Miễn phí tạo tối đa ${ownedDecksLimit} bộ thẻ cá nhân (${ownedDecksCount}/${ownedDecksLimit}). Nâng cấp VIP để tạo không giới hạn.`}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  handleClose()
                  router.push('/upgrade')
                }}
                activeOpacity={0.8}
                className="bg-amber-500 px-2.5 py-1.5 rounded-xl shrink-0"
              >
                <Text className="text-[10px] font-black text-white">
                  {isEn ? 'Go VIP' : 'Nâng cấp'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Mode Switcher */}
          <View className="flex-row bg-surfaceSubtle p-1 rounded-2xl border border-border/80">
            <TouchableOpacity
              className={`flex-1 flex-row items-center justify-center py-2 rounded-xl gap-1.5 ${
                mode === 'create' ? 'bg-surface shadow-xs border border-border/60' : ''
              }`}
              onPress={() => setMode('create')}
              activeOpacity={0.7}
            >
              <Plus size={14} color={mode === 'create' ? theme.colors.primary : theme.colors.textTertiary} />
              <Text
                className={`text-xs font-bold ${
                  mode === 'create' ? 'text-primary' : 'text-textTertiary'
                }`}
              >
                {isEn ? 'Create New Deck' : 'Tạo bộ thẻ mới'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className={`flex-1 flex-row items-center justify-center py-2 rounded-xl gap-1.5 ${
                mode === 'existing' ? 'bg-surface shadow-xs border border-border/60' : ''
              }`}
              onPress={() => setMode('existing')}
              activeOpacity={0.7}
            >
              <Layers size={14} color={mode === 'existing' ? theme.colors.primary : theme.colors.textTertiary} />
              <Text
                className={`text-xs font-bold ${
                  mode === 'existing' ? 'text-primary' : 'text-textTertiary'
                }`}
              >
                {isEn ? 'Existing Deck' : 'Bộ thẻ có sẵn'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Mode 1: Create New Deck Form */}
          {mode === 'create' ? (
            <View className="gap-3 bg-surface p-3.5 rounded-2xl border border-border/80">
              <View>
                <Text className="text-xs font-bold text-textPrimary mb-1">
                  {isEn ? 'Deck Name *' : 'Tên bộ thẻ *'}
                </Text>
                <TextInput
                  className="bg-surfaceSubtle border border-border/80 rounded-xl px-3 py-2 text-xs text-textPrimary"
                  placeholder={
                    isEn ? 'E.g: TOEIC Part 7 High-Frequency...' : 'VD: Từ vựng TOEIC Part 7 tuần 1...'
                  }
                  placeholderTextColor={theme.colors.textTertiary}
                  value={deckName}
                  onChangeText={setDeckName}
                  maxLength={60}
                />
              </View>

              <View>
                <Text className="text-xs font-bold text-textPrimary mb-1">
                  {isEn ? 'Description (optional)' : 'Mô tả bộ thẻ (tùy chọn)'}
                </Text>
                <TextInput
                  className="bg-surfaceSubtle border border-border/80 rounded-xl px-3 py-2 text-xs text-textPrimary"
                  placeholder={
                    isEn ? 'E.g: Essential business terms...' : 'VD: Các từ hay gặp trong hợp đồng...'
                  }
                  placeholderTextColor={theme.colors.textTertiary}
                  value={deckDescription}
                  onChangeText={setDeckDescription}
                  maxLength={120}
                />
              </View>

              {/* Target Band */}
              <View>
                <Text className="text-xs font-bold text-textPrimary mb-1">
                  {isEn ? 'Target Band' : 'Mục tiêu điểm số (Target Band)'}
                </Text>
                <View className="flex-row gap-1.5">
                  {['350-500', '500-650', '650-800', '800-990'].map((band) => (
                    <TouchableOpacity
                      key={band}
                      className={`flex-1 py-1.5 rounded-xl items-center border ${
                        targetBand === band
                          ? 'bg-primary border-primary'
                          : 'bg-surfaceSubtle border-border/80'
                      }`}
                      onPress={() => setTargetBand(band)}
                      activeOpacity={0.7}
                    >
                      <Text
                        className={`text-[11px] font-black ${
                          targetBand === band ? 'text-white' : 'text-textSecondary'
                        }`}
                      >
                        {band}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Privacy */}
              <View>
                <Text className="text-xs font-bold text-textPrimary mb-1.5">
                  {isEn ? 'Privacy' : 'Quyền riêng tư (Mặc định: Riêng tư)'}
                </Text>
                <View className="flex-row gap-2">
                  <TouchableOpacity
                    className={`flex-1 p-2.5 rounded-xl border flex-row items-center gap-2 ${
                      visibility === 'PRIVATE'
                        ? 'bg-primarySoft/50 border-primary'
                        : 'bg-surfaceSubtle border-border/80'
                    }`}
                    onPress={() => setVisibility('PRIVATE')}
                    activeOpacity={0.7}
                  >
                    <Lock
                      size={15}
                      color={visibility === 'PRIVATE' ? theme.colors.primary : theme.colors.textTertiary}
                    />
                    <View className="flex-1">
                      <Text className="text-xs font-bold text-textPrimary">
                        {isEn ? 'Private' : 'Riêng tư'}
                      </Text>
                      <Text className="text-[10px] text-textTertiary leading-3.5 mt-0.5">
                        {isEn ? 'Only you can study' : 'Chỉ mình tôi'}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    className={`flex-1 p-2.5 rounded-xl border flex-row items-center gap-2 ${
                      visibility === 'PUBLIC'
                        ? 'bg-primarySoft/50 border-primary'
                        : 'bg-surfaceSubtle border-border/80'
                    }`}
                    onPress={() => setVisibility('PUBLIC')}
                    activeOpacity={0.7}
                  >
                    <Globe
                      size={15}
                      color={visibility === 'PUBLIC' ? theme.colors.primary : theme.colors.textTertiary}
                    />
                    <View className="flex-1">
                      <Text className="text-xs font-bold text-textPrimary">
                        {isEn ? 'Public' : 'Công khai'}
                      </Text>
                      <Text className="text-[10px] text-textTertiary leading-3.5 mt-0.5">
                        {isEn ? 'Shared to everyone' : 'Chia sẻ cộng đồng'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ) : (
            /* Mode 2: Existing Decks List (loại trừ bộ thẻ hệ thống vượt ngưỡng 30 thẻ) */
            <View className="gap-2">
              {editableDecks.length > 0 ? (
                editableDecks.map((deck, idx) => {
                  const deckId = deck._id || deck.id || ''
                  const isSelected = selectedDeckId === deckId
                  const count = deck.card_count || 0
                  const isFull = count >= MAX_DECK_WORDS
                  const wouldOverflow = count + selectedCount > MAX_DECK_WORDS

                  return (
                    <TouchableOpacity
                      key={deckId || idx}
                      disabled={isFull || wouldOverflow || !deckId}
                      onPress={() => setSelectedDeckId(deckId)}
                      className={`flex-row items-center justify-between p-3 rounded-2xl border ${
                        isSelected
                          ? 'bg-primarySoft/50 border-primary'
                          : isFull || wouldOverflow
                          ? 'bg-surfaceSubtle opacity-50 border-border/60'
                          : 'bg-surface border-border/80'
                      }`}
                      activeOpacity={0.7}
                    >
                      <View className="flex-row items-center gap-2.5 flex-1 pr-2">
                        <Layers
                          size={18}
                          color={isSelected ? theme.colors.primary : theme.colors.textTertiary}
                        />
                        <View className="flex-1">
                          <Text className="text-xs font-bold text-textPrimary" numberOfLines={1}>
                            {(!isEn && deck.name_vi) ? deck.name_vi : deck.name}
                          </Text>
                          <Text className="text-[10px] text-textTertiary mt-0.5">
                            {count}/{MAX_DECK_WORDS} {isEn ? 'cards' : 'thẻ'}
                            {wouldOverflow && !isFull ? (
                              <Text className="text-rose-500 font-semibold">
                                {' '}
                                ({isEn ? `${MAX_DECK_WORDS - count} left` : `Còn trống ${MAX_DECK_WORDS - count} chỗ`})
                              </Text>
                            ) : null}
                          </Text>
                        </View>
                      </View>
                      {isSelected ? <Check size={16} color={theme.colors.primary} /> : null}
                    </TouchableOpacity>
                  )
                })
              ) : (
                <View className="bg-surfaceSubtle p-4 rounded-2xl border border-dashed border-border items-center">
                  <Text className="text-xs text-textSecondary text-center">
                    {isEn
                      ? 'No personal decks found. Please switch to "Create New Deck" tab.'
                      : 'Bạn chưa có bộ thẻ cá nhân nào. Hãy chuyển sang tab "Tạo bộ thẻ mới" bên trên!'}
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Remove after add checkbox */}
          <TouchableOpacity
            className="flex-row items-start gap-2.5 bg-surfaceSubtle p-3 rounded-2xl border border-border/80"
            onPress={() => setRemoveAfterAdd((prev) => !prev)}
            activeOpacity={0.7}
          >
            <View
              className={`w-5 h-5 rounded-md items-center justify-center border mt-0.5 ${
                removeAfterAdd ? 'bg-primary border-primary' : 'bg-surface border-border/80'
              }`}
            >
              {removeAfterAdd ? <Check size={12} color="#ffffff" /> : null}
            </View>
            <View className="flex-1">
              <View className="flex-row items-center gap-1.5">
                <Trash2 size={13} color={theme.colors.error} />
                <Text className="text-xs font-bold text-textPrimary">
                  {isEn ? 'Remove from notebook after adding' : 'Xóa các từ này khỏi Sổ tay sau khi thêm'}
                </Text>
              </View>
              <Text className="text-[10px] text-textTertiary leading-3.5 mt-0.5">
                {isEn
                  ? 'Clean notebook to focus on practicing these words via Flashcards & SRS.'
                  : 'Dọn dẹp sổ tay để tập trung ôn luyện các từ này bằng Flashcard & thuật toán SRS.'}
              </Text>
            </View>
          </TouchableOpacity>
        </ScrollView>
      )}
    </AppModal>
  )
}
