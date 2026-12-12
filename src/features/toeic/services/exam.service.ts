// Service xử lý API các đề thi bài làm và kết quả TOEIC cho ứng dụng di động
import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import {
  BackendToeicExamSchema,
  BackendToeicExamListSchema,
  ExamResultSchema,
  ExamHistoryListSchema,
  ToeicLearningProfileSchema,
  type BackendToeicExam,
  type ExamResult,
  type ExamHistoryItem,
  type ToeicLearningProfile,
} from '@/features/toeic/schemas/exam.schema'
import { resolveExamResultStats } from '@/features/toeic/lib/exam.review'

export type { BackendToeicExam, ExamResult, ExamHistoryItem, ToeicLearningProfile }

function normalizeExamResult(result: ExamResult): ExamResult {
  const attempt = result.attempt
  if (attempt && typeof attempt === 'object') {
    const saved = attempt as Record<string, unknown>
    result = { ...result, ...saved, attempt_id: result.attempt_id || String(saved._id || '') } as ExamResult
  }
  const stats = resolveExamResultStats(result as unknown as Record<string, unknown>)
  return {
    ...result,
    total_correct: stats.correct,
    total_incorrect: stats.incorrect,
    total_skipped: stats.skipped,
    accuracy_percent: stats.accuracyPercent,
  }
}

export const examService = {
  async getExams(params?: {
    type?: string
    year?: number
    search?: string
    isPublished?: string
    isSystemPlacement?: boolean
  }): Promise<BackendToeicExam[]> {
    const queryParams: Record<string, unknown> = {
      isPublished: 'true',
      ...params,
    }
    return api.get<BackendToeicExam[]>(
      API_CONFIG.ENDPOINTS.EXAMS.LIST,
      queryParams,
      BackendToeicExamListSchema
    )
  },

  async getActivePlacementExams(): Promise<BackendToeicExam[]> {
    return api.get<BackendToeicExam[]>(
      API_CONFIG.ENDPOINTS.EXAMS.LIST,
      { isSystemPlacement: true, isPublished: 'true' },
      BackendToeicExamListSchema
    )
  },

  async getExamById(id: string): Promise<BackendToeicExam> {
    return api.get<BackendToeicExam>(
      API_CONFIG.ENDPOINTS.EXAMS.BY_ID(id),
      undefined,
      BackendToeicExamSchema
    )
  },

  async getToeicParts(): Promise<Array<Record<string, unknown>>> {
    return api.get<Array<Record<string, unknown>>>(API_CONFIG.ENDPOINTS.EXAMS.PARTS)
  },

  async startExamAttempt(
    examId: string,
    options?: Record<string, unknown>
  ): Promise<{
    attempt_id: string
    started_at?: string
    submitted_at?: string
    is_submitting?: boolean
    status?: string
    expires_at?: string
    interim_answers?: Array<{
      question_id: string
      selected_option?: string
      question_number?: number
    }>
  }> {
    return api.post(API_CONFIG.ENDPOINTS.EXAMS.START(examId), options)
  },

  async syncExamAnswers(
    attemptId: string,
    answers: Array<{ question_id: string; selected_option?: string; question_number?: number }>,
    timeSpentSeconds?: number
  ): Promise<{
    success: boolean
    saved_count?: number
    expires_at?: string
    is_expired?: boolean
    message?: string
  }> {
    return api.put(`/exams/attempts/${attemptId}/sync-answers`, {
      answers,
      time_spent_seconds: timeSpentSeconds,
    })
  },

  async getActiveExamAttempt(examId: string): Promise<{
    attempt_id: string
    started_at?: string
    submitted_at?: string
    is_submitting?: boolean
    expires_at?: string
    total_time_seconds?: number
    interim_answers?: Array<{
      question_id: string
      selected_option?: string
      question_number?: number
    }>
    status: string
    is_expired?: boolean
  } | null> {
    return api.get(`/exams/${examId}/active`)
  },

  async submitExamAttempt(
    attemptId: string,
    answers: Array<{ question_id: string; selected_option?: string }>,
    timeSpentSeconds?: number
  ): Promise<ExamResult> {
    const result = await api.post<ExamResult>(
      API_CONFIG.ENDPOINTS.EXAMS.SUBMIT(attemptId),
      { answers, time_spent_seconds: timeSpentSeconds },
      ExamResultSchema,
      { timeout: 240000 }
    )
    return normalizeExamResult(result)
  },

  async getExamAttemptResult(attemptId: string): Promise<ExamResult> {
    const result = await api.get<ExamResult>(
      API_CONFIG.ENDPOINTS.EXAMS.RESULT(attemptId),
      undefined,
      ExamResultSchema
    )
    return normalizeExamResult(result)
  },

  async getMyExamProfile(): Promise<ToeicLearningProfile> {
    return api.get<ToeicLearningProfile>(API_CONFIG.ENDPOINTS.EXAMS.MY_PROFILE, undefined, ToeicLearningProfileSchema)
  },

  async getMyExamHistory(): Promise<ExamHistoryItem[]> {
    return api.get<ExamHistoryItem[]>(API_CONFIG.ENDPOINTS.EXAMS.HISTORY, undefined, ExamHistoryListSchema)
  },
}
