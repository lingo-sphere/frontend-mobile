// Tiện ích thuần cho AI Tutor Chat & AI Translate đồng bộ với Web (history, retry không lặp, hạn mức 3500 ký tự, tone).
import type { AiChatMessage } from '@/features/ai-learning/services/ai.service'

export const FREE_TRANSLATION_CHAR_LIMIT = 3500

export const AI_TRANSLATION_TONES = [
  { id: 'học thuật', labelKey: 'aiScreen.toneAcademic', fallbackVi: 'Học thuật', fallbackEn: 'Academic' },
  { id: 'giao tiếp', labelKey: 'aiScreen.toneCasual', fallbackVi: 'Giao tiếp', fallbackEn: 'Casual' },
  { id: 'kinh doanh', labelKey: 'aiScreen.toneStandard', fallbackVi: 'Kinh doanh', fallbackEn: 'Business' },
  { id: 'trang trọng', labelKey: 'aiScreen.toneFormal', fallbackVi: 'Trang trọng', fallbackEn: 'Formal' },
] as const

/**
 * Chuẩn hóa danh sách tin nhắn gửi lên `/ai/chat`:
 * - Khi gửi mới (`isRetry = false`): append `userMsg` và lấy history trước đó (bỏ lời chào mặc định ở index 0 nếu có).
 * - Khi thử lại (`isRetry = true`): KHÔNG append thêm bản sao của tin nhắn user cuối; lấy đúng tin nhắn cuối và history trước nó.
 */
export function prepareAiChatSubmission(
  currentMessages: AiChatMessage[],
  rawText: string,
  isRetry = false,
): { nextMessages: AiChatMessage[]; messageToSend: string; historyForApi: AiChatMessage[] } {
  const trimmed = rawText.trim()
  if (isRetry && currentMessages.length > 0 && currentMessages[currentMessages.length - 1]?.role === 'user') {
    const lastUser = currentMessages[currentMessages.length - 1]
    const messageToSend = trimmed || lastUser.content
    const preceding = currentMessages.slice(0, -1)
    const historyForApi = preceding.length > 0 && preceding[0]?.role === 'assistant' ? preceding.slice(1) : preceding
    return {
      nextMessages: currentMessages,
      messageToSend,
      historyForApi,
    }
  }

  const userMsg: AiChatMessage = { role: 'user', content: trimmed }
  const nextMessages = [...currentMessages, userMsg]
  const preceding = currentMessages
  const historyForApi = preceding.length > 0 && preceding[0]?.role === 'assistant' ? preceding.slice(1) : preceding
  return {
    nextMessages,
    messageToSend: trimmed,
    historyForApi,
  }
}

export function isAiQuotaExhausted(
  isPremiumUser: boolean,
  isUnlimited: boolean | undefined,
  remaining: number | undefined,
): boolean {
  if (isPremiumUser || isUnlimited) return false
  return typeof remaining === 'number' && remaining <= 0
}
