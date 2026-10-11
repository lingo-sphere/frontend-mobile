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

  async uploadChatImage(fileUri: string, mimeType: string = 'image/jpeg'): Promise<string> {
    const filename = fileUri.split('/').pop() || 'chat_image.jpg'
    const formData = new FormData()
    formData.append('file', {
      uri: fileUri,
      name: filename,
      type: mimeType,
    } as unknown as Blob)
    formData.append('folder', 'comuniti')
    formData.append('source_context', 'COMMUNITY_CHAT')

    const res = await api.upload<{
      url?: string
      file_url?: string
      storage_key?: string
    }>('/media/upload', formData)

    return res.storage_key || res.url || res.file_url || ''
  },

  async uploadMultipleChatImages(files: Array<{ uri: string; mimeType?: string }>): Promise<string[]> {
    const uploadPromises = files.map((file) =>
      this.uploadChatImage(file.uri, file.mimeType || 'image/jpeg'),
    )
    return Promise.all(uploadPromises)
  },
}
