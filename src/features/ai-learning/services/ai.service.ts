// Service xử lý API trò chuyện và giải đáp bài tập cùng Gia sư AI Gemini
import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'

export interface AiChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface AiQuotaInfo {
  is_premium: boolean
  remaining: number
  limit: number | null
  period?: string
  resets_at?: string
  used?: number
}

export interface UserAiQuotaSummary {
  is_premium: boolean
  period?: string
  resets_at?: string
  timezone?: string
  practice_speaking?: { used: number; limit: number | null; remaining: number; is_unlimited: boolean }
  practice_writing?: { used: number; limit: number | null; remaining: number; is_unlimited: boolean }
  plan_type: string
  chat: { used: number; limit: number | null; remaining: number; is_unlimited: boolean }
  translation: { used: number; limit: number | null; remaining: number; is_unlimited: boolean }
  context_token_limit: number
}

export interface TranslationResponse {
  translated_text: string
  source_lang?: string
  target_lang?: string
  context_explanation?: string
  key_vocabulary?: Array<{ word: string; meaning: string; part_of_speech?: string }>
  grammar_notes?: string[]
  quota?: AiQuotaInfo
}

export interface AiTranslationHistoryItem {
  _id: string
  source_text: string
  translated_text: string
  source_language?: string
  target_language?: string
  context_explanation?: string
  requested_tone?: string
  created_at?: string
  status?: string
}

export const aiService = {
  async chatWithAiTutor(
    message: string,
    history: AiChatMessage[] = []
  ): Promise<{ response: string; model?: string; tokens_used?: number; quota?: AiQuotaInfo }> {
    return api.post(API_CONFIG.ENDPOINTS.AI.CHAT, {
      message,
      history,
    })
  },

  async getAiQuota(): Promise<UserAiQuotaSummary> {
    return api.get('/ai/quota')
  },

  async translate(payload: {
    text: string
    source_lang?: string
    target_lang?: string
    requested_tone?: string
    explain_context?: boolean
  }): Promise<TranslationResponse> {
    return api.post(API_CONFIG.ENDPOINTS.AI.TRANSLATE, payload)
  },

  async getMyTranslations(): Promise<AiTranslationHistoryItem[]> {
    const res = await api.get<AiTranslationHistoryItem[] | { items?: AiTranslationHistoryItem[] }>(
      '/ai/translations/my',
    )
    return Array.isArray(res) ? res : Array.isArray(res?.items) ? res.items : []
  },

  async explainToeicQuestion(payload: {
    question_text: string
    options: Array<{ key: string; text: string }>
    selected_answer: string
    correct_answer: string
  }): Promise<{ explanation_vi: string; grammar_notes: string[]; vocabulary_tips: string[] }> {
    return api.post(API_CONFIG.ENDPOINTS.AI.EXPLAIN_QUESTION, payload)
  },

  async improveWriting(text: string): Promise<{ corrected_text: string; explanations: string[] }> {
    return api.post(API_CONFIG.ENDPOINTS.AI.IMPROVE_WRITING, { text })
  },
}
