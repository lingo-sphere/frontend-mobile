/**
 * @file grammar-practice.service.ts
 * @description Frontend API Service cho phân hệ Luyện tập Ngữ Pháp (Grammar Practice) trên Mobile
 */

import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import type {
  GrammarLevelSummary,
  GrammarTopicItem,
  GrammarSession,
  GrammarSessionResult,
  CreateGrammarSessionParams,
  SubmitGrammarAnswerParams,
  SubmitGrammarSessionParams,
} from '../types/grammar-practice'

export const grammarPracticeService = {
  /**
   * Lấy danh sách 5 cấp độ ngữ pháp (A1 -> C1) cùng tiến độ của người học
   */
  async getLevels(userId?: string): Promise<GrammarLevelSummary[]> {
    const query = userId ? `?userId=${encodeURIComponent(userId)}` : ''
    const res = await api.get<GrammarLevelSummary[]>(`${API_CONFIG.ENDPOINTS.PRACTICE.GRAMMAR_LEVELS}${query}`)
    return res || []
  },

  /**
   * Lấy danh sách chủ điểm ngữ pháp theo cấp độ CEFR
   */
  async getTopics(level?: string, userId?: string): Promise<GrammarTopicItem[]> {
    const params = new URLSearchParams()
    if (level) params.append('level', level)
    if (userId) params.append('userId', userId)
    const queryString = params.toString() ? `?${params.toString()}` : ''
    const res = await api.get<GrammarTopicItem[]>(`${API_CONFIG.ENDPOINTS.PRACTICE.GRAMMAR_TOPICS}${queryString}`)
    return res || []
  },

  /**
   * Tạo phiên luyện tập ngữ pháp mới (10 câu hỏi theo chủ điểm)
   */
  async createSession(params: CreateGrammarSessionParams): Promise<GrammarSession> {
    const activeUserId = params.userId
    const query = activeUserId ? `?userId=${encodeURIComponent(activeUserId)}` : ''
    return api.post<GrammarSession>(`${API_CONFIG.ENDPOINTS.PRACTICE.GRAMMAR_SESSIONS}${query}`, params)
  },

  /**
   * Chấm điểm từng câu hỏi theo thời gian thực
   */
  async submitAnswer(params: SubmitGrammarAnswerParams): Promise<{ success: boolean; is_correct: boolean }> {
    const activeUserId = params.userId
    const query = activeUserId ? `?userId=${encodeURIComponent(activeUserId)}` : ''
    return api.post<{ success: boolean; is_correct: boolean }>(`${API_CONFIG.ENDPOINTS.PRACTICE.GRAMMAR_ANSWER}${query}`, params)
  },

  /**
   * Nộp toàn bộ bài tập ngữ pháp & tính toán tổng kết kết quả
   */
  async submitSession(params: SubmitGrammarSessionParams): Promise<GrammarSessionResult> {
    const activeUserId = params.userId
    const query = activeUserId ? `?userId=${encodeURIComponent(activeUserId)}` : ''
    return api.post<GrammarSessionResult>(`${API_CONFIG.ENDPOINTS.PRACTICE.GRAMMAR_SUBMIT}${query}`, params)
  },
}

