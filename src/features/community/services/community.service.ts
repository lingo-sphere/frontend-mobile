// Dịch vụ API xử lý tải tin nhắn, quyền hạn và tương tác phòng chat cộng đồng trên di động
import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import type {
  ChatMessage,
  ChatRoom,
  EligibilityResponse,
  MessagesResponse,
  MessageReaction,
} from '@/features/community/types/community.types'

export const communityService = {
  async getEligibility(): Promise<EligibilityResponse> {
    return api.get<EligibilityResponse>(API_CONFIG.ENDPOINTS.COMMUNITY.ELIGIBILITY)
  },

  async getRoom(): Promise<ChatRoom> {
    return api.get<ChatRoom>(API_CONFIG.ENDPOINTS.COMMUNITY.ROOM)
  },

  async getMessages(limit: number = 50, beforeId?: string): Promise<MessagesResponse> {
    const params: Record<string, unknown> = { limit: String(limit) }
    if (beforeId) params.before_id = beforeId
    return api.get<MessagesResponse>(API_CONFIG.ENDPOINTS.COMMUNITY.MESSAGES, params)
  },

  async getPinnedMessages(): Promise<ChatMessage[]> {
    return api.get<ChatMessage[]>(API_CONFIG.ENDPOINTS.COMMUNITY.PINNED_MESSAGES)
  },

  async toggleReaction(
    messageId: string,
    emoji: string,
    action?: 'add' | 'remove',
  ): Promise<{ reactions: MessageReaction[] }> {
    return api.post<{ reactions: MessageReaction[] }>(`/community/messages/${messageId}/reactions`, { emoji, action })
  },
}
