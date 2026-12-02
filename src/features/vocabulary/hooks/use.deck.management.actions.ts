// Custom hook tập trung xử lý chuyển Công khai/Riêng tư, lưu bộ thẻ và xóa/hủy lưu bộ thẻ đồng bộ với Web trên di động
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { vocabularyKeys } from '@/features/vocabulary/keys/vocabulary.keys'
import type { Deck } from '@/features/vocabulary/schemas/vocabulary.schema'
import { isDeckOwnedByUser } from '@/features/vocabulary/utils/deck.filter.utils'
import { showAlert, showConfirm, showToast } from '@/components/ui/feedback/feedback.service'

export function useDeckManagementActions() {
  const { i18n } = useTranslation()
  const isVi = i18n.language !== 'en'
  const queryClient = useQueryClient()
  const userId = useAuthStore((state) => state.user?.user_id)

  const [busyDeckId, setBusyDeckId] = useState<string | null>(null)

  const executeVisibilityChange = useCallback(
    async (deck: Deck, targetVis: 'PUBLIC' | 'PRIVATE') => {
      const deckId = String(deck._id || deck.id || '')
      if (!deckId) return
      const title = isVi && deck.name_vi ? deck.name_vi : deck.name || deck.title || ''

      try {
        setBusyDeckId(deckId)
        await vocabularyService.updateDeck(deckId, { visibility: targetVis })
        await queryClient.invalidateQueries({ queryKey: vocabularyKeys.all })
        showToast({
          type: 'success',
          message: isVi
            ? `Đã chuyển "${title}" sang ${targetVis === 'PUBLIC' ? 'Công khai' : 'Riêng tư'}`
            : `Updated "${title}" to ${targetVis === 'PUBLIC' ? 'Public' : 'Private'}`,
        })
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
              const result = await vocabularyService.deleteDeck(deckId)
              await queryClient.invalidateQueries({ queryKey: vocabularyKeys.all })
              showToast({
                type: 'info',
                message:
                  result?.message ||
                  (isVi ? `Đã xóa bộ thẻ "${title}"` : `Deleted deck "${title}"`),
              })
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
            showToast({
              type: 'info',
              message: isVi
                ? `Đã gỡ bộ thẻ "${title}" khỏi danh sách của bạn`
                : `Removed "${title}" from your library`,
            })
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
        showAlert({
          title: isVi ? 'Đăng nhập' : 'Sign in',
          message: isVi
            ? 'Vui lòng đăng nhập để lưu bộ thẻ cộng đồng.'
            : 'Please sign in to save community decks.',
          type: 'info',
        })
        return
      }
      const title = isVi && deck.name_vi ? deck.name_vi : deck.name || deck.title || ''
      try {
        setBusyDeckId(deckId)
        await vocabularyService.enrollDeck(deckId)
        await queryClient.invalidateQueries({ queryKey: vocabularyKeys.all })
        showToast({
          type: 'success',
          message: isVi
            ? `Đã lưu bộ thẻ "${title}" vào Bộ thẻ của tôi`
            : `Saved "${title}" to your decks`,
        })
      } catch {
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
    [isVi, queryClient, userId],
  )

  return {
    busyDeckId,
    handleToggleVisibility,
    handleDeleteOrUnenrollDeck,
    handleEnrollDeck,
  }
}
