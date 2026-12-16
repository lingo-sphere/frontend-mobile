// Modal thêm từ vựng từ Sổ tay vào Bộ thẻ có sẵn (≥ 1 từ, tự kiểm tra trùng & khóa bộ thẻ) hoặc tạo Bộ thẻ mới (5–100 từ)
import { useEffect, useMemo, useRef, useState } from 'react'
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
  GitFork,
  ShieldCheck,
  Users,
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
  type PackageDeckCheckItem,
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

  const selectedCount = selectedWords.length
  const [mode, setMode] = useState<'create' | 'existing'>(
    selectedCount < MIN_DECK_WORDS && existingDecks.length > 0 ? 'existing' : 'create',
  )
  const [selectedDeckIds, setSelectedDeckIds] = useState<string[]>([])
  const [checkNonce, setCheckNonce] = useState(0)
  const [deckName, setDeckName] = useState('')
  const [deckDescription, setDeckDescription] = useState('')
  const [targetBand, setTargetBand] = useState('500-650')
  const [visibility, setVisibility] = useState<'PRIVATE' | 'PUBLIC'>('PRIVATE')
  const [removeAfterAdd, setRemoveAfterAdd] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isCheckingDecks, setIsCheckingDecks] = useState(false)
  const [checkedDecks, setCheckedDecks] = useState<PackageDeckCheckItem[] | null>(null)
  const [serverQuota, setServerQuota] = useState<{
    is_premium: boolean
    owned_count: number
    owned_limit: number | null
  } | null>(null)
  const [createdSuccess, setCreatedSuccess] = useState<{
    deckId: string
    deckName: string
    visibility: 'PRIVATE' | 'PUBLIC'
    removedIds: string[]
  } | null>(null)

  const wordsPayload = useMemo(
    () =>
      selectedWords.map((word) => ({
        lexical_item_id: word.lexical_item_id,
        meaning_index: word.meaning_index,
      })),
    [selectedWords],
  )
  const wordsFingerprint = useMemo(() => JSON.stringify(wordsPayload), [wordsPayload])

  useEffect(() => {
    if (!visible) return
    if (selectedCount < MIN_DECK_WORDS && existingDecks.length > 0) {
      setMode('existing')
    } else if (existingDecks.length === 0) {
      setMode('create')
    }
  }, [visible, selectedCount, existingDecks.length])

  useEffect(() => {
    if (!visible || wordsPayload.length === 0) {
      setCheckedDecks(null)
      return
    }
    let cancelled = false
    setIsCheckingDecks(true)
    vocabularyService
      .checkPackageDecks(wordsPayload)
      .then((res) => {
        if (cancelled) return
        setCheckedDecks(res.decks || [])
        if (res.quota) {
          setServerQuota({
            is_premium: res.quota.is_premium,
            owned_count: res.quota.owned_count,
            owned_limit: res.quota.owned_limit,
          })
        }
        setSelectedDeckIds((prev) =>
          prev.filter((id) => (res.decks || []).some((d) => d.deck_id === id && !d.locked)),
        )
      })
      .catch(() => {
        if (!cancelled) setCheckedDecks(null)
      })
      .finally(() => {
        if (!cancelled) setIsCheckingDecks(false)
      })
    return () => {
      cancelled = true
    }
  }, [visible, wordsFingerprint, wordsPayload, checkNonce])

  const isMinCreateSatisfied = selectedCount >= MIN_DECK_WORDS
  const isMaxSatisfied = selectedCount >= 1 && selectedCount <= MAX_DECK_WORDS

  const authUser = useAuthStore((state) => state.user)
  const { data: freeDeckLimits } = useFreeDeckLimitsQuery()
  const ownedDecksLimit =
    serverQuota?.owned_limit ?? freeDeckLimits?.free_owned_decks_limit ?? FREE_MAX_OWNED_DECKS
  const isVipUser = serverQuota ? serverQuota.is_premium : isVocabularyVipUser(authUser)
  const ownedDecksCount =
    serverQuota?.owned_count ?? existingDecks.filter((d) => isDeckOwnedByUser(d, userId)).length
  const isCreateLimitReached = !isVipUser && ownedDecksCount >= ownedDecksLimit
  const remainingOwnedSlots = isVipUser
    ? Number.POSITIVE_INFINITY
    : Math.max(0, ownedDecksLimit - ownedDecksCount)

  const displayDecks = useMemo<PackageDeckCheckItem[]>(() => {
    if (checkedDecks) return checkedDecks
    return existingDecks.map((d) => {
      const deckId = d._id || d.id || ''
      const creatorType: 'USER' | 'SYSTEM' =
        (d.creator_type || 'USER').toUpperCase() === 'SYSTEM' ? 'SYSTEM' : 'USER'
      const isOwner = isDeckOwnedByUser(d, userId)
      const count = d.card_count || 0
      const remainingSlots = Math.max(0, MAX_DECK_WORDS - count)
      let lockReason: PackageDeckCheckItem['lock_reason'] = null
      if (count >= MAX_DECK_WORDS) lockReason = 'DECK_FULL'
      else if (count + selectedCount > MAX_DECK_WORDS) lockReason = 'DECK_OVERFLOW'
      else if (!isOwner && isCreateLimitReached) lockReason = 'FREE_FORK_LIMIT'
      return {
        deck_id: deckId,
        name: d.name,
        name_vi: d.name_vi || undefined,
        creator_type: creatorType,
        is_owner: isOwner,
        requires_fork: !isOwner,
        card_count: count,
        max_cards: MAX_DECK_WORDS,
        remaining_slots: remainingSlots,
        existing_count: 0,
        new_count: selectedCount,
        existing_keys: [],
        locked: lockReason !== null,
        lock_reason: lockReason,
      }
    })
  }, [checkedDecks, existingDecks, userId, selectedCount, isCreateLimitReached])

  const selectedExistingDecks = useMemo(
    () => displayDecks.filter((d) => selectedDeckIds.includes(d.deck_id) && !d.locked),
    [displayDecks, selectedDeckIds],
  )
  const selectedForkCount = useMemo(
    () => selectedExistingDecks.filter((d) => d.requires_fork).length,
    [selectedExistingDecks],
  )
  const totalNewAddsAcrossDecks = useMemo(
    () => selectedExistingDecks.reduce((sum, d) => sum + d.new_count, 0),
    [selectedExistingDecks],
  )
  const isForkSlotExhaustedBySelection =
    !isVipUser &&
    selectedForkCount >= remainingOwnedSlots &&
    displayDecks.some(
      (d) => !d.locked && d.requires_fork && !selectedDeckIds.includes(d.deck_id),
    )

  const handleToggleDeck = (deck: PackageDeckCheckItem) => {
    if (!deck.deck_id || deck.locked) return
    setSelectedDeckIds((prev) => {
      if (prev.includes(deck.deck_id)) {
        return prev.filter((id) => id !== deck.deck_id)
      }
      if (deck.requires_fork && !isVipUser) {
        const currentForks = displayDecks.filter(
          (d) => prev.includes(d.deck_id) && d.requires_fork,
        ).length
        if (currentForks >= remainingOwnedSlots) {
          return prev
        }
      }
      return [...prev, deck.deck_id]
    })
  }

  const canSubmit =
    !isSubmitting &&
    isMaxSatisfied &&
    (mode === 'create'
      ? isMinCreateSatisfied && deckName.trim().length > 0 && !isCreateLimitReached
      : !isCheckingDecks &&
        selectedExistingDecks.length > 0 &&
        (isVipUser || selectedForkCount <= remainingOwnedSlots))

  const handleClose = () => {
    if (isSubmitting) return
    setDeckName('')
    setDeckDescription('')
    setSelectedDeckIds([])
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

    const sortedDeckIds = [...selectedDeckIds].sort()
    const sortedWordKeys = selectedWords
      .map((w) => `${w.lexical_item_id}:${w.meaning_index}`)
      .sort()
      .join(',')
    const fingerprint = JSON.stringify({
      mode,
      deckIds: mode === 'existing' ? sortedDeckIds : [],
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
        ...(mode === 'existing' && sortedDeckIds.length === 1 ? { deck_id: sortedDeckIds[0] } : {}),
        ...(mode === 'existing' && sortedDeckIds.length > 0 ? { deck_ids: sortedDeckIds } : {}),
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

      const targetDeckId = res.deck_id || sortedDeckIds[0] || ''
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
          deckName: res.deck_name || res.name || deckName.trim(),
          visibility,
          removedIds,
        })
      } else {
        const targetDecksCount = res.target_decks_count ?? selectedExistingDecks.length
        const addedCount = res.added_count ?? totalNewAddsAcrossDecks
        const skippedCount = res.skipped_count ?? 0
        const forkedCount = res.forked_count ?? (res.forked ? 1 : 0)
        const forkNote =
          forkedCount > 0
            ? isEn
              ? forkedCount > 1
                ? `, forked ${forkedCount} personal copies`
                : ' (forked to personal copy)'
              : forkedCount > 1
                ? `, tách ${forkedCount} bản sao cá nhân`
                : ' (đã tách bản sao cá nhân)'
            : ''
        const skippedNote =
          skippedCount > 0
            ? isEn
              ? `, skipped ${skippedCount} duplicate(s)`
              : `, bỏ qua ${skippedCount} lượt trùng`
            : ''
        showToast({
          type: 'success',
          title:
            targetDecksCount > 1
              ? isEn
                ? `Added to ${targetDecksCount} Decks`
                : `Đã thêm vào ${targetDecksCount} bộ thẻ`
              : isEn
                ? 'Added to Deck'
                : 'Đã thêm vào bộ thẻ',
          message:
            targetDecksCount > 1
              ? isEn
                ? `Added +${addedCount} new cards across ${targetDecksCount} decks${forkNote}${skippedNote}.`
                : `Đã thêm tổng +${addedCount} lượt thẻ mới vào ${targetDecksCount} bộ thẻ${forkNote}${skippedNote}.`
              : isEn
                ? `Added ${addedCount} new word(s)${forkNote}${skippedNote}.`
                : `Đã thêm ${addedCount} từ mới${forkNote}${skippedNote}.`,
        })
        onSuccess(removedIds)
        handleClose()
      }
    } catch (err) {
      if (mode === 'existing') {
        setCheckNonce((n) => n + 1)
      }
      const quotaErr = extractDeckQuotaError(err)
      if (quotaErr) {
        showConfirm({
          title: isEn ? 'Free Plan Limit Reached' : 'Đạt giới hạn gói Miễn phí',
          message:
            quotaErr.message ||
            (isEn
              ? `Free plan allows creating up to ${ownedDecksLimit} personal decks. Upgrade to VIP for unlimited decks!`
              : `Gói Miễn phí chỉ tạo tối đa ${ownedDecksLimit} bộ thẻ cá nhân. Vui lòng nâng cấp VIP để tạo không giới hạn!`),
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
          err instanceof Error && err.message
            ? err.message
            : isEn
              ? 'Failed to add words to deck. Please try again.'
              : 'Thêm từ vào bộ thẻ thất bại. Vui lòng thử lại!',
        type: 'error',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const renderLockText = (deck: PackageDeckCheckItem, isDynamicForkQuotaLocked: boolean) => {
    if (isDynamicForkQuotaLocked) {
      return isEn
        ? `Free fork slots used (${selectedForkCount}/${remainingOwnedSlots})`
        : `Hết slot tách Free (${selectedForkCount}/${remainingOwnedSlots})`
    }
    if (!deck.lock_reason) return null
    if (deck.lock_reason === 'ALL_DUPLICATE') {
      return selectedCount === 1
        ? isEn
          ? 'Already in deck'
          : 'Đã có từ này'
        : isEn
          ? `All ${selectedCount} already in deck`
          : `Đã có đủ ${selectedCount}/${selectedCount} từ`
    }
    if (deck.lock_reason === 'DECK_FULL') {
      return isEn ? `Full (${MAX_DECK_WORDS}/${MAX_DECK_WORDS})` : `Đã đầy ${MAX_DECK_WORDS}/${MAX_DECK_WORDS}`
    }
    if (deck.lock_reason === 'DECK_OVERFLOW') {
      return isEn
        ? `${deck.remaining_slots} left (need ${deck.new_count})`
        : `Còn ${deck.remaining_slots} chỗ (cần ${deck.new_count})`
    }
    return isEn ? 'Free personal deck limit reached' : 'Hết slot tạo bộ thẻ Free'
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
                    : selectedExistingDecks.length === 0
                      ? isEn
                        ? 'Select Deck(s)'
                        : 'Chọn bộ thẻ'
                      : selectedExistingDecks.length === 1
                        ? selectedExistingDecks[0].requires_fork
                          ? isEn
                            ? `Fork & Add (${selectedExistingDecks[0].new_count})`
                            : `Tách & Thêm (${selectedExistingDecks[0].new_count})`
                          : isEn
                            ? `Add (${selectedExistingDecks[0].new_count})`
                            : `Thêm (${selectedExistingDecks[0].new_count})`
                        : selectedForkCount > 0
                          ? isEn
                            ? `Fork & Add (${selectedExistingDecks.length})`
                            : `Tách & Thêm (${selectedExistingDecks.length} bộ)`
                          : isEn
                            ? `Add to ${selectedExistingDecks.length} Decks`
                            : `Thêm vào ${selectedExistingDecks.length} bộ`}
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
            ? 'Add to Flashcards'
            : 'Thêm vào Bộ thẻ Flashcard'
      }
      subtitle={
        createdSuccess
          ? undefined
          : isEn
            ? `Existing deck: 1+ words · New deck: ${MIN_DECK_WORDS}–${MAX_DECK_WORDS} words`
            : `Bộ có sẵn: từ 1 từ · Tạo bộ mới: ${MIN_DECK_WORDS}–${MAX_DECK_WORDS} từ`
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

          <View className="w-full bg-surfaceSubtle p-3.5 rounded-2xl border border-border/80 gap-2">
            <View className="flex-row items-center justify-between">
              <Text className="text-xs font-bold text-textPrimary">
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
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
          <View className="bg-primarySoft/60 border border-primary/20 rounded-2xl p-3 flex-row items-start gap-2.5">
            <Sparkles size={16} color={theme.colors.primary} style={{ marginTop: 2 }} />
            <View className="flex-1">
              <Text className="text-xs font-bold text-primary">
                {isEn ? 'Deck Packaging Rules:' : 'Quy tắc thêm & đóng gói bộ thẻ:'}
              </Text>
              <Text className="text-[11px] text-textSecondary mt-0.5 leading-4">
                {isEn
                  ? `New decks need ${MIN_DECK_WORDS}–${MAX_DECK_WORDS} words. Existing decks support selecting one or multiple decks at once from 1 word (max ${MAX_DECK_WORDS} cards/deck; duplicates are locked).`
                  : `Tạo bộ mới cần ${MIN_DECK_WORDS}–${MAX_DECK_WORDS} từ. Thêm vào bộ có sẵn hỗ trợ chọn 1 hoặc nhiều bộ cùng lúc từ 1 từ (tối đa ${MAX_DECK_WORDS} thẻ/bộ, tự khóa nếu đã trùng).`}
              </Text>
            </View>
          </View>

          {mode === 'create' && !isMinCreateSatisfied ? (
            <View className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-2.5 flex-row items-center justify-between gap-2">
              <View className="flex-row items-center gap-2 flex-1">
                <AlertCircle size={15} color="#d97706" />
                <Text className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 flex-1">
                  {isEn
                    ? `New deck needs at least ${MIN_DECK_WORDS} words (${selectedCount}/${MIN_DECK_WORDS}). Switch to Existing Deck to add immediately.`
                    : `Tạo bộ mới cần ít nhất ${MIN_DECK_WORDS} từ (${selectedCount}/${MIN_DECK_WORDS}). Hãy chuyển sang tab "Bộ thẻ có sẵn" để thêm ngay.`}
                </Text>
              </View>
              {displayDecks.length > 0 ? (
                <TouchableOpacity
                  onPress={() => setMode('existing')}
                  className="bg-amber-500 px-2.5 py-1 rounded-lg shrink-0"
                  activeOpacity={0.8}
                >
                  <Text className="text-[10px] font-black text-white">{isEn ? 'Existing' : 'Bộ có sẵn'}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}

          {(isCreateLimitReached &&
            (mode === 'create' || displayDecks.some((d) => d.lock_reason === 'FREE_FORK_LIMIT'))) ||
          (mode === 'existing' && isForkSlotExhaustedBySelection) ? (
            <View className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3 flex-row items-center justify-between gap-2">
              <View className="flex-row items-start gap-2 flex-1">
                <AlertCircle size={15} color="#d97706" style={{ marginTop: 1 }} />
                <Text className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 flex-1 leading-4">
                  {isCreateLimitReached
                    ? isEn
                      ? `Free plan allows max ${ownedDecksLimit} personal decks (${ownedDecksCount}/${ownedDecksLimit}). Upgrade to VIP for unlimited decks.`
                      : `Gói Miễn phí tạo tối đa ${ownedDecksLimit} bộ thẻ cá nhân (${ownedDecksCount}/${ownedDecksLimit}). Nâng cấp VIP để tạo & tách bản sao không giới hạn.`
                    : isEn
                      ? `Used all ${selectedForkCount}/${remainingOwnedSlots} remaining Free fork slots. Deselect a community/system deck or upgrade to VIP.`
                      : `Đã dùng hết ${selectedForkCount}/${remainingOwnedSlots} slot tách bản sao cá nhân còn lại của gói Miễn phí. Bỏ chọn 1 bộ hoặc nâng cấp VIP.`}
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

          <View className="flex-row bg-surfaceSubtle p-1 rounded-2xl border border-border/80">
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
                {isEn ? `Existing (${displayDecks.length})` : `Bộ có sẵn (${displayDecks.length})`}
              </Text>
            </TouchableOpacity>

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
                {isEn ? 'Create New' : 'Tạo bộ mới'}
              </Text>
            </TouchableOpacity>
          </View>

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
            <View className="gap-2">
              {isCheckingDecks ? (
                <View className="bg-surfaceSubtle p-5 rounded-2xl border border-border/80 flex-row items-center justify-center gap-2">
                  <ActivityIndicator size="small" color={theme.colors.primary} />
                  <Text className="text-xs text-textSecondary">
                    {isEn ? 'Checking duplicates in your decks...' : 'Đang kiểm tra từ trùng lặp trong các bộ thẻ...'}
                  </Text>
                </View>
              ) : displayDecks.length > 0 ? (
                <>
                  <View className="flex-row items-center justify-between px-0.5">
                    <Text className="text-[11px] text-textSecondary">
                      {isEn ? 'Select one or multiple decks at once' : 'Có thể chọn 1 hoặc nhiều bộ thẻ cùng lúc'}
                    </Text>
                    {selectedExistingDecks.length > 0 ? (
                      <TouchableOpacity onPress={() => setSelectedDeckIds([])} activeOpacity={0.7}>
                        <Text className="text-[11px] font-bold text-rose-500">
                          {isEn
                            ? `Clear (${selectedExistingDecks.length})`
                            : `Bỏ chọn (${selectedExistingDecks.length})`}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>

                  {displayDecks.map((deck, idx) => {
                    const isSelected = selectedDeckIds.includes(deck.deck_id)
                    const isDynamicForkQuotaLocked =
                      !deck.locked &&
                      !isSelected &&
                      deck.requires_fork &&
                      !isVipUser &&
                      selectedForkCount >= remainingOwnedSlots
                    const isLocked = deck.locked || isDynamicForkQuotaLocked
                    const lockText = renderLockText(deck, isDynamicForkQuotaLocked)

                    return (
                      <TouchableOpacity
                        key={deck.deck_id || idx}
                        disabled={isLocked || !deck.deck_id}
                        onPress={() => handleToggleDeck(deck)}
                        className={`flex-row items-center justify-between p-3 rounded-2xl border ${
                          isSelected
                            ? 'bg-primarySoft/50 border-primary'
                            : isLocked
                              ? 'bg-surfaceSubtle opacity-55 border-border/60'
                              : 'bg-surface border-border/80'
                        }`}
                        activeOpacity={0.7}
                      >
                        <View className="flex-row items-start gap-2.5 flex-1 pr-2">
                          <View
                            className={`w-5 h-5 rounded-md items-center justify-center border mt-0.5 ${
                              isSelected
                                ? 'bg-primary border-primary'
                                : isLocked
                                  ? 'bg-surfaceSubtle border-border/60'
                                  : 'bg-surface border-border/80'
                            }`}
                          >
                            {isLocked ? (
                              <Lock size={11} color={theme.colors.textTertiary} />
                            ) : isSelected ? (
                              <Check size={12} color="#ffffff" />
                            ) : null}
                          </View>
                          <View className="flex-1">
                            <View className="flex-row flex-wrap items-center gap-1.5">
                              <Text className="text-xs font-bold text-textPrimary" numberOfLines={1}>
                                {!isEn && deck.name_vi ? deck.name_vi : deck.name}
                              </Text>
                              {deck.is_owner ? (
                                <View className="bg-primarySoft px-1.5 py-0.5 rounded-md">
                                  <Text className="text-[9px] font-extrabold text-primary">
                                    {isEn ? 'Personal' : 'Cá nhân'}
                                  </Text>
                                </View>
                              ) : deck.creator_type === 'SYSTEM' ? (
                                <View className="bg-sky-500/15 px-1.5 py-0.5 rounded-md flex-row items-center gap-0.5">
                                  <ShieldCheck size={9} color="#0284c7" />
                                  <Text className="text-[9px] font-extrabold text-sky-600">
                                    {isEn ? 'System' : 'Hệ thống'}
                                  </Text>
                                </View>
                              ) : (
                                <View className="bg-indigo-500/15 px-1.5 py-0.5 rounded-md flex-row items-center gap-0.5">
                                  <Users size={9} color="#4f46e5" />
                                  <Text className="text-[9px] font-extrabold text-indigo-600">
                                    {isEn ? 'Community' : 'Cộng đồng'}
                                  </Text>
                                </View>
                              )}
                            </View>
                            <View className="flex-row flex-wrap items-center gap-2 mt-1">
                              <Text className="text-[10px] text-textTertiary">
                                {deck.card_count}/{deck.max_cards} {isEn ? 'cards' : 'thẻ'}
                              </Text>
                              {lockText ? (
                                <Text
                                  className={`text-[10px] font-bold ${
                                    isDynamicForkQuotaLocked ||
                                    deck.lock_reason === 'ALL_DUPLICATE' ||
                                    deck.lock_reason === 'FREE_FORK_LIMIT'
                                      ? 'text-amber-600'
                                      : 'text-rose-500'
                                  }`}
                                >
                                  · {lockText}
                                </Text>
                              ) : deck.existing_count > 0 ? (
                                <Text className="text-[10px] font-bold text-amber-600">
                                  ·{' '}
                                  {isEn
                                    ? `${deck.existing_count}/${selectedCount} exist · +${deck.new_count} new`
                                    : `Có ${deck.existing_count}/${selectedCount} từ · +${deck.new_count} từ mới`}
                                </Text>
                              ) : isSelected ? (
                                <Text className="text-[10px] font-bold text-primary">
                                  · {isEn ? `+${deck.new_count} new` : `Sẽ thêm +${deck.new_count} từ mới`}
                                </Text>
                              ) : null}
                            </View>
                          </View>
                        </View>
                      </TouchableOpacity>
                    )
                  })}

                  {selectedExistingDecks.length > 0 ? (
                    <View className="bg-primarySoft/60 border border-primary/25 rounded-xl px-3 py-2 flex-row flex-wrap items-center justify-between gap-1">
                      <Text className="text-[11px] font-bold text-primary">
                        {isEn
                          ? `Selected ${selectedExistingDecks.length} deck(s) · +${totalNewAddsAcrossDecks} cards`
                          : `Đã chọn ${selectedExistingDecks.length} bộ thẻ · Tổng +${totalNewAddsAcrossDecks} lượt thẻ`}
                      </Text>
                      {selectedForkCount > 0 ? (
                        <Text className="text-[10px] font-bold text-indigo-600">
                          {isEn
                            ? `Forking ${selectedForkCount}`
                            : `Tách ${selectedForkCount} bản sao`}
                        </Text>
                      ) : null}
                    </View>
                  ) : null}

                  {selectedForkCount > 0 ? (
                    <View className="bg-indigo-500/10 border border-indigo-500/25 rounded-2xl p-3 flex-row items-start gap-2">
                      <GitFork size={14} color="#4f46e5" style={{ marginTop: 1 }} />
                      <Text className="text-[10px] text-textSecondary flex-1 leading-4">
                        {isEn
                          ? selectedForkCount > 1
                            ? `You selected ${selectedForkCount} System/Community decks: adding words creates ${selectedForkCount} private copies (keeping SRS progress) without modifying the originals.`
                            : 'Saved System/Community deck: adding words creates your own private copy (keeping SRS progress) without modifying the original deck.'
                          : selectedForkCount > 1
                            ? `Bạn đã chọn ${selectedForkCount} bộ thẻ lưu từ Hệ thống / Cộng đồng: khi thêm từ sẽ tự tách thành ${selectedForkCount} bản sao cá nhân riêng (giữ nguyên tiến độ SRS) để bảo vệ bộ gốc.`
                            : 'Bộ thẻ lưu từ Hệ thống / Cộng đồng: khi thêm từ sẽ tự tách bản sao cá nhân riêng (giữ nguyên tiến độ SRS) để bảo vệ bộ gốc.'}
                      </Text>
                    </View>
                  ) : null}
                </>
              ) : (
                <View className="bg-surfaceSubtle p-4 rounded-2xl border border-dashed border-border items-center">
                  <Text className="text-xs text-textSecondary text-center">
                    {isEn
                      ? 'No personal or enrolled decks found. Save an existing deck or select 5+ words to create a new one.'
                      : 'Bạn chưa có bộ thẻ cá nhân hoặc bộ thẻ đang học nào. Hãy lưu 1 bộ thẻ sẵn hoặc chọn đủ 5 từ để tạo bộ mới!'}
                  </Text>
                </View>
              )}
            </View>
          )}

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
