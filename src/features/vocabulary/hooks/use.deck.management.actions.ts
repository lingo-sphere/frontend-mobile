// Custom hook tập trung xử lý chuyển Công khai/Riêng tư, lưu bộ thẻ và xóa/hủy lưu bộ thẻ đồng bộ với Web trên di động
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'expo-router'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { vocabularyKeys } from '@/features/vocabulary/keys/vocabulary.keys'
import type { Deck } from '@/features/vocabulary/schemas/vocabulary.schema'
import {
  extractDeckQuotaError,
  FREE_MAX_SAVED_DECKS,
  isDeckOwnedByUser,
} from '@/features/vocabulary/utils/deck.filter.utils'
import { showConfirm, showToast } from '@/components/ui/feedback/feedback.service'

export function useDeckManagementActions() {
  const { i18n } = useTranslation()
  const router = useRouter()
  const isVi = i18n.language !== 'en'
  const queryClient = useQueryClient()
  const userId = useAuthStore((state) => state.user?.user_id)

  const [busyDeckId, setBusyDeckId] = useState<string | null>(null)

  const executeVisibilityChange = useCallback(
    async (deck: Deck, targetVis: 'PUBLIC' | 'PRIVATE') => {
      const deckId = String(deck._id || deck.id || '')
      if (!deckId) return

      try {
        setBusyDeckId(deckId)
        await vocabularyService.updateDeck(deckId, { visibility: targetVis })
        await queryClient.invalidateQueries({ queryKey: vocabularyKeys.all })
      } catch {
        showToast({
          type: 'error',
          message: isVi
            ? 'Không thể cập nhật quyền riêng tư. Vui lòng thử lại!'
            : 'Unable to update deck visibility. Please retry.',
        })
      } finally {
        setBusyDeckId(null)
      }
    },
    [isVi, queryClient],
  )

  const handleToggleVisibility = useCallback(
    async (deck: Deck) => {
      const deckId = String(deck._id || deck.id || '')
      if (!deckId) return
      if (deck.forked_from_deck_id) {
        showToast({
          type: 'info',
          message: isVi
            ? 'Bộ thẻ tùy biến từ cộng đồng chỉ dùng riêng tư để bảo vệ quyền tác giả gốc.'
            : 'Decks customized from community decks stay private to protect the original author.',
        })
        return
      }
      const currentVis = (deck.visibility || 'PRIVATE').toUpperCase()
      const title = isVi && deck.name_vi ? deck.name_vi : deck.name || deck.title || ''

      if (currentVis === 'PUBLIC') {
        try {
          setBusyDeckId(deckId)
          const res = await vocabularyService.getDeckSaversCount(deckId)
          const saversCount = res?.savers_count ?? 0
          setBusyDeckId(null)

          if (saversCount > 0) {
            showConfirm({
              title: isVi ? 'Chuyển bộ thẻ sang Riêng tư?' : 'Make deck private?',
              message: isVi
                ? `Có ${saversCount} học viên đang lưu bộ thẻ "${title}". Khi chuyển sang Riêng tư, người dùng mới sẽ không tìm thấy bộ thẻ ở kho cộng đồng, nhưng những người đã lưu trước đó vẫn giữ bộ thẻ và tiếp tục học bình thường.`
                : `${saversCount} learners have saved "${title}". New users will no longer see it in community decks, while enrolled learners retain access.`,
              confirmText: isVi ? 'Chuyển riêng tư' : 'Make Private',
              cancelText: isVi ? 'Hủy' : 'Cancel',
              variant: 'primary',
              onConfirm: () => {
                void executeVisibilityChange(deck, 'PRIVATE')
              },
            })
            return
          }
        } catch {
          setBusyDeckId(null)
          showToast({
            type: 'error',
            message: isVi
              ? 'Chưa kiểm tra được danh sách học viên. Vui lòng thử lại.'
              : 'Unable to verify active learners. Please retry.',
          })
          return
        }
      }

      await executeVisibilityChange(deck, currentVis === 'PUBLIC' ? 'PRIVATE' : 'PUBLIC')
    },
    [executeVisibilityChange, isVi],
  )

  const handleDeleteOrUnenrollDeck = useCallback(
    async (deck: Deck, onAfterRemove?: () => void) => {
      const deckId = String(deck._id || deck.id || '')
      if (!deckId) return
      const title = isVi && deck.name_vi ? deck.name_vi : deck.name || deck.title || ''
      const isOwner = deck.creator_type === 'USER' && isDeckOwnedByUser(deck, userId)

      if (isOwner) {
        let saversCount = 0
        try {
          setBusyDeckId(deckId)
          const res = await vocabularyService.getDeckSaversCount(deckId)
          saversCount = res?.savers_count ?? 0
        } catch {
          saversCount = 0
        } finally {
          setBusyDeckId(null)
        }

        showConfirm({
          title: isVi ? 'Xóa bộ thẻ cá nhân?' : 'Delete your deck?',
          message:
            saversCount > 0
              ? isVi
                ? `Có ${saversCount} học viên đang học bộ thẻ "${title}". Bộ thẻ sẽ bị xóa khỏi tài khoản của bạn nhưng vẫn được giữ riêng cho các học viên đó.`
                : `${saversCount} learners are studying "${title}". It will be removed from your library while retained for enrolled learners.`
              : isVi
                ? `Bạn có chắc muốn xóa vĩnh viễn bộ thẻ "${title}" không? Hành động này không thể hoàn tác.`
                : `Are you sure you want to permanently delete "${title}"? This action cannot be undone.`,
          confirmText: isVi ? 'Xóa bộ thẻ' : 'Delete',
          cancelText: isVi ? 'Hủy' : 'Cancel',
          variant: 'destructive',
          onConfirm: async () => {
            try {
              setBusyDeckId(deckId)
              await vocabularyService.deleteDeck(deckId)
              await queryClient.invalidateQueries({ queryKey: vocabularyKeys.all })
              onAfterRemove?.()
            } catch {
              showToast({
                type: 'error',
                message: isVi
                  ? 'Không thể xóa bộ thẻ. Vui lòng thử lại.'
                  : 'Unable to delete deck. Please retry.',
              })
            } finally {
              setBusyDeckId(null)
            }
          },
        })
        return
      }

      showConfirm({
        title: isVi ? 'Hủy lưu bộ thẻ?' : 'Remove saved deck?',
        message: isVi
          ? `Bạn muốn gỡ bộ thẻ "${title}" khỏi danh sách Bộ thẻ của tôi?`
          : `Remove "${title}" from your saved decks?`,
        confirmText: isVi ? 'Gỡ khỏi danh sách' : 'Remove',
        cancelText: isVi ? 'Hủy' : 'Cancel',
        variant: 'destructive',
        onConfirm: async () => {
          try {
            setBusyDeckId(deckId)
            await vocabularyService.unenrollDeck(deckId)
            await queryClient.invalidateQueries({ queryKey: vocabularyKeys.all })
            onAfterRemove?.()
          } catch {
            showToast({
              type: 'error',
              message: isVi
                ? 'Không thể gỡ bộ thẻ. Vui lòng thử lại.'
                : 'Unable to remove deck. Please retry.',
            })
          } finally {
            setBusyDeckId(null)
          }
        },
      })
    },
    [isVi, queryClient, userId],
  )

  const handleEnrollDeck = useCallback(
    async (deck: Deck) => {
      const deckId = String(deck._id || deck.id || '')
      if (!deckId) return
      if (!userId) {
        showToast({
          title: isVi ? 'Đăng nhập' : 'Sign in',
          message: isVi
            ? 'Vui lòng đăng nhập để lưu bộ thẻ cộng đồng.'
            : 'Please sign in to save community decks.',
          type: 'info',
        })
        return
      }
      try {
        setBusyDeckId(deckId)
        await vocabularyService.enrollDeck(deckId)
        await queryClient.invalidateQueries({ queryKey: vocabularyKeys.all })
      } catch (err) {
        const quotaErr = extractDeckQuotaError(err)
        if (quotaErr) {
          showConfirm({
            title: isVi ? 'Đạt giới hạn gói Miễn phí' : 'Free Plan Limit Reached',
            message:
              quotaErr.message ||
              (isVi
                ? `Gói Miễn phí chỉ lưu/học tối đa ${FREE_MAX_SAVED_DECKS} bộ thẻ có sẵn (Hệ thống & Cộng đồng). Gỡ bớt bộ đã học xong hoặc nâng cấp VIP để mở khóa không giới hạn!`
                : `Free plan allows up to ${FREE_MAX_SAVED_DECKS} saved decks (System & Community). Remove a completed deck or upgrade to VIP for unlimited decks!`),
            confirmText: isVi ? 'Nâng cấp VIP' : 'Upgrade VIP',
            cancelText: isVi ? 'Để sau' : 'Later',
            variant: 'primary',
            onConfirm: () => router.push('/upgrade'),
          })
          return
        }
        showToast({
          type: 'error',
          message: isVi
            ? 'Không thể lưu bộ thẻ. Vui lòng thử lại.'
            : 'Failed to save deck. Please retry.',
        })
      } finally {
        setBusyDeckId(null)
      }
    },
    [isVi, queryClient, router, userId],
  )

  return {
    busyDeckId,
    handleToggleVisibility,
    handleDeleteOrUnenrollDeck,
    handleEnrollDeck,
  }
}
