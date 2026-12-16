/**
 * @file writing-practice.service.ts
 * @description Frontend API Service cho phân hệ Luyện Viết (Writing Practice) trên Mobile
 */

import { api } from '@/services/api.client'
import { invalidateAiQuota } from '../hooks/use.practice.daily.limit'
import i18n from '@/i18n/i18n.config'
import { API_CONFIG } from '@/config/api.config'
import { waitForPracticeGrade } from '@/features/practice/lib/wait.for.practice.grade'
import {
  mapBackendToWritingExercise,
  mapBackendToSubmission,
  completedWritingSubmission,
  type WritingExercise,
  type WritingSubmission,
  type SubmissionComparison,
  type WritingRecommendationResponse,
  type SubmitWritingSubmissionPayload,
} from '@/features/practice/types/writing.practice'
import { tUi } from '@/i18n/ui.text'

/** Bài đã được lưu và xếp hàng chấm nhưng chưa có điểm sau thời gian chờ ở màn hình; không được nộp lại. */
export class WritingQueuedError extends Error {
  constructor(public requestId: string) {
    super('WRITING_GRADING_QUEUED')
    this.name = 'WritingQueuedError'
  }
}

export const writingPracticeService = {
  /**
   * Lấy danh sách tất cả bài tập viết (hỗ trợ lọc theo cấp độ, dạng bài, context)
   */
  async getWritingExercises(params?: {
    writing_level?: string
    exercise_type?: string
    context_id?: string
    grammar_knowledge_id?: string
  }): Promise<WritingExercise[]> {
    const raw = await api.get<any[]>(
      API_CONFIG.ENDPOINTS.PRACTICE.WRITING,
      params as Record<string, unknown>,
    )
    const list = Array.isArray(raw) ? raw : []
    return list
      .filter((row) =>
        [
          'DESCRIBE_PICTURE',
          'WRITE_EMAIL',
          'EXPRESS_OPINION',
          'SENTENCE_ARRANGEMENT',
          'PARAPHRASING',
          'KEYWORD_WRITING',
          'TOPIC_WRITING',
          'DIARY',
        ].includes(row.exercise_type),
      )
      .map(mapBackendToWritingExercise)
  },

  /**
   * Lấy chi tiết một bài tập viết theo ID
   */
  async getWritingExerciseById(id: string): Promise<WritingExercise> {
    const raw = await api.get<any>(
      API_CONFIG.ENDPOINTS.PRACTICE.WRITING_BY_ID(id),
    )
    if (
      !raw ||
      (raw._id || raw.id) !== id ||
      ![
        'DESCRIBE_PICTURE',
        'WRITE_EMAIL',
        'EXPRESS_OPINION',
        'SENTENCE_ARRANGEMENT',
        'PARAPHRASING',
        'KEYWORD_WRITING',
        'TOPIC_WRITING',
        'DIARY',
      ].includes(raw.exercise_type)
    )
      throw new Error(
        i18n.language.startsWith('vi')
          ? 'Bài luyện không còn khả dụng hoặc dạng bài chưa được hỗ trợ.'
          : 'The exercise is unavailable or its type is unsupported.',
      )
    return mapBackendToWritingExercise(raw)
  },

  /**
   * Nộp bài viết chính quy: Gọi AI chấm 6 tiêu chí, lưu MongoDB và cập nhật Streak
   */
  async submitWritingSubmission(
    payload: SubmitWritingSubmissionPayload,
  ): Promise<WritingSubmission> {
    try {
      const response: any = await api.post(
        API_CONFIG.ENDPOINTS.PRACTICE.WRITING_SUBMIT,
        { ...payload, async_grading: true } as unknown as Record<string, unknown>,
      )
      const subData = response?.data || response
      if (!subData?.request_id) return completedWritingSubmission(subData)
      const finalResult = await waitForPracticeGrade(subData, () =>
        api.get<Record<string, unknown>>(
          `/practice/writing/grading/${encodeURIComponent(String(subData.request_id))}`,
        ),
      )
      if (['PENDING', 'PROCESSING', 'FAILED'].includes(String(finalResult?.status)))
        throw new WritingQueuedError(String(subData.request_id))
      return completedWritingSubmission(finalResult)
    } finally {
      invalidateAiQuota()
    }
  },

  /**
   * Lấy danh sách bài viết đã nộp của học viên
   */
  async getMySubmissions(params?: {
    exercise_id?: string
    limit?: number
    page?: number
    grading_standard?: 'TOEIC' | 'PRACTICAL'
    writing_level?: string
    sort_by?: 'recent' | 'highest_score' | 'lowest_score'
  }): Promise<{
    items: WritingSubmission[]
    total: number
    page: number
    limit: number
    total_pages: number
  }> {
    const queryParams: Record<string, unknown> = {}
    if (params?.exercise_id) queryParams.exercise_id = params.exercise_id
    if (params?.limit) queryParams.limit = params.limit
    if (params?.page) queryParams.page = params.page
    if (params?.grading_standard) queryParams.grading_standard = params.grading_standard
    if (params?.writing_level) queryParams.writing_level = params.writing_level
    if (params?.sort_by) queryParams.sort_by = params.sort_by

    const response = await api.get<any>(
      API_CONFIG.ENDPOINTS.PRACTICE.WRITING_MY_SUBMISSIONS,
      queryParams,
    )

    const rawItems =
      response?.items ||
      response?.data?.items ||
      (Array.isArray(response) ? response : [])
    const total = response?.total || rawItems.length
    const page = response?.page || 1
    const limit =
      response?.limit || (rawItems.length > 0 ? rawItems.length : 20)
    const total_pages = response?.total_pages || Math.ceil(total / limit) || 1

    return {
      items: rawItems.map(mapBackendToSubmission),
      total,
      page,
      limit,
      total_pages,
    }
  },

  /**
   * Lấy chi tiết kết quả một bài nộp theo ID
   */
  async getSubmissionById(id: string): Promise<WritingSubmission> {
    const raw = await api.get<any>(
      `/practice/review-results/WRITING/${id}/submission`,
    )
    if (!raw || (raw._id || raw.id) !== id || raw.status !== 'COMPLETED')
      throw new Error(
        i18n.language.startsWith('vi')
          ? 'Bài nộp chưa có kết quả chấm hoàn tất hoặc không còn khả dụng.'
          : 'The submission has no completed grade or is unavailable.',
      )
    return mapBackendToSubmission(raw)
  },

  /**
   * Lấy dữ liệu so sánh tiến bộ giữa bản nháp V1 và bản viết lại V2
   */
  async getSubmissionComparison(id: string): Promise<SubmissionComparison> {
    const response = await api.get<any>(
      API_CONFIG.ENDPOINTS.PRACTICE.WRITING_SUBMISSION_COMPARISON(id),
    )

    if (!response || !response.has_comparison) {
      return {
        has_comparison: false,
        message: response?.message || tUi('Không có bản nháp gốc để so sánh'),
      }
    }

    return {
      has_comparison: true,
      message: response.message,
      v1: response.v1 ? mapBackendToSubmission(response.v1) : undefined,
      v2: response.v2 ? mapBackendToSubmission(response.v2) : undefined,
      delta: response.delta,
      summary: response.summary,
    }
  },

  /**
   * Lấy danh sách bài tập viết được AI đề xuất cho học viên
   */
  async getRecommendations(
    userId: string,
    limit = 4,
  ): Promise<WritingRecommendationResponse> {
    const response = await api.get<any>(
      API_CONFIG.ENDPOINTS.PRACTICE.WRITING_RECOMMENDATIONS(userId),
      { limit },
    )

    return {
      recommendations: response?.recommendations || [],
      analysis: response?.analysis,
      total_available:
        response?.total_available || (response?.recommendations || []).length,
    }
  },
}
