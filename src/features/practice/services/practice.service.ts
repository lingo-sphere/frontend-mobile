// Service xử lý API các bài tập luyện nghe nói viết và nhật ký tiếng Anh
import { api } from '@/services/api.client'
import { invalidateAiQuota } from '../hooks/use.practice.daily.limit'
import type { PracticeGradingJob } from '@/features/practice/lib/grading.jobs'
import { API_CONFIG } from '@/config/api.config'
import { waitForPracticeGrade, SPEAKING_FOREGROUND_GRADING_MS } from '@/features/practice/lib/wait.for.practice.grade'
import {
  BackendListeningExerciseSchema,
  BackendListeningExerciseListSchema,
  BackendSpeakingExerciseSchema,
  BackendSpeakingExerciseListSchema,
  BackendWritingExerciseSchema,
  BackendWritingExerciseListSchema,
  SpeechAssessmentResultSchema,
  WritingEvaluationResponseSchema,
  type BackendListeningExercise,
  type BackendSpeakingExercise,
  type BackendWritingExercise,
  type SpeechAssessmentResult,
  type WritingEvaluationResponse,
} from '@/features/practice/schemas/practice.schema'

export type {
  BackendListeningExercise,
  BackendSpeakingExercise,
  BackendWritingExercise,
  SpeechAssessmentResult,
  WritingEvaluationResponse,
}

export type SpeakingPolicy = {
  preparation_time_seconds: number
  response_time_seconds: number
  show_hints: boolean
  max_record_attempts: number
}

export const practiceService = {
  async getGradingJobs(skill: 'SPEAKING' | 'WRITING'): Promise<PracticeGradingJob[]> {
    const rows = await api.get<PracticeGradingJob[]>(`/practice/grading-jobs/${skill}`)
    return Array.isArray(rows) ? rows : []
  },
  async gradingJobAction(skill: 'SPEAKING' | 'WRITING', id: string, action: 'retry' | 'support') {
    return api.post(`/practice/grading-jobs/${skill}/${encodeURIComponent(id)}/${action}`, {})
  },
  async getListeningExercises(params?: { part?: number; level?: string }): Promise<BackendListeningExercise[]> {
    const res = await api.get<BackendListeningExercise[] | { items: BackendListeningExercise[] }>(
      API_CONFIG.ENDPOINTS.PRACTICE.LISTENING,
      params as Record<string, unknown>,
      BackendListeningExerciseListSchema
    )
    return Array.isArray(res) ? res : res?.items || []
  },

  async getListeningExerciseById(id: string): Promise<BackendListeningExercise> {
    return api.get<BackendListeningExercise>(
      API_CONFIG.ENDPOINTS.PRACTICE.LISTENING_BY_ID(id),
      undefined,
      BackendListeningExerciseSchema
    )
  },

  async submitListeningDictation(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    return api.post(API_CONFIG.ENDPOINTS.PRACTICE.LISTENING_DICTATION_SUBMIT, payload)
  },

  async getSpeakingExercises(params?: {
    part?: number
    type?: string
    level?: string
    context_id?: string
    grammar_knowledge_id?: string
  }): Promise<BackendSpeakingExercise[]> {
    return api.get<BackendSpeakingExercise[]>(
      API_CONFIG.ENDPOINTS.PRACTICE.SPEAKING,
      params as Record<string, unknown>,
      BackendSpeakingExerciseListSchema
    )
  },

  async getSpeakingExerciseById(id: string): Promise<BackendSpeakingExercise> {
    return api.get<BackendSpeakingExercise>(
      API_CONFIG.ENDPOINTS.PRACTICE.SPEAKING_BY_ID(id),
      undefined,
      BackendSpeakingExerciseSchema
    )
  },

  async getMySpeakingAttempts(limit = 20): Promise<any[]> {
    return api.get<any[]>(`${API_CONFIG.ENDPOINTS.PRACTICE.SPEAKING_MY_ATTEMPTS}?limit=${limit}`)
  },

  /** Lịch sử Speaking có phân trang và sắp xếp từ server (giống Web). */
  async getMySpeakingAttemptsPaginated(params?: {
    page?: number
    limit?: number
    sort_by?: 'recent' | 'highest' | 'lowest'
  }): Promise<{ items: any[]; total: number; page: number; limit: number; total_pages: number }> {
    const page = params?.page ?? 1
    const limit = params?.limit ?? 10
    const res = await api.get<
      | any[]
      | { items?: any[]; total?: number; page?: number; limit?: number; total_pages?: number }
    >(API_CONFIG.ENDPOINTS.PRACTICE.SPEAKING_MY_ATTEMPTS, {
      page,
      limit,
      sort_by: params?.sort_by ?? 'recent',
    })
    if (Array.isArray(res)) {
      return { items: res, total: res.length, page: 1, limit: res.length || limit, total_pages: 1 }
    }
    return {
      items: res?.items || [],
      total: Number(res?.total || 0),
      page: Number(res?.page || page),
      limit: Number(res?.limit || limit),
      total_pages: Math.max(1, Number(res?.total_pages || 1)),
    }
  },

  async getMySpeakingProfile(): Promise<any> {
    return api.get(API_CONFIG.ENDPOINTS.PRACTICE.SPEAKING_PROFILE_MY)
  },

  async evaluateSpeakingAudio(formData: FormData): Promise<SpeechAssessmentResult> {
    return api.upload<SpeechAssessmentResult>(
      API_CONFIG.ENDPOINTS.PRACTICE.SPEAKING_EVALUATE,
      formData,
      SpeechAssessmentResultSchema
    )
  },

  /** Mở phiên thu âm: server cấp chính sách thời gian và số lượt thu cho độ khó đã chọn. */
  async startSpeakingSession(payload: {
    exercise_id: string
    difficulty_chosen: string
    recording_session_id: string
  }): Promise<{
    recording_session_id: string
    counts: Record<string, number>
    policy: SpeakingPolicy
  }> {
    return api.post('/practice/speaking/sessions', payload)
  },

  /** Xin cấp phép một lượt thu âm; server từ chối khi đã hết số lượt. */
  async reserveSpeakingTake(
    sessionId: string,
    payload: { recording_take_id: string; turn_number: number },
  ): Promise<{ count: number }> {
    return api.post(`/practice/speaking/sessions/${encodeURIComponent(sessionId)}/takes`, payload)
  },

  async submitSpeakingAttempt(
    payload: Record<string, unknown>,
    onProgress?: (value: Record<string, unknown>) => void,
  ): Promise<Record<string, unknown>> {
    try {
      const saved = await api.post<Record<string, unknown>>(API_CONFIG.ENDPOINTS.PRACTICE.SPEAKING_SUBMIT, {
        ...payload,
        async_grading: true,
      })
      if (!saved.request_id) return saved
      return await waitForPracticeGrade(
        saved,
        () =>
          api.get<Record<string, unknown>>(
            `/practice/speaking/grading/${encodeURIComponent(String(saved.request_id))}`
          ),
        SPEAKING_FOREGROUND_GRADING_MS,
        { intervalMs: 1000, onProgress },
      )
    } finally {
      invalidateAiQuota()
    }
  },

  async getWritingExercises(): Promise<BackendWritingExercise[]> {
    return api.get<BackendWritingExercise[]>(
      API_CONFIG.ENDPOINTS.PRACTICE.WRITING,
      undefined,
      BackendWritingExerciseListSchema
    )
  },

  async getWritingExerciseById(id: string): Promise<BackendWritingExercise> {
    return api.get<BackendWritingExercise>(
      API_CONFIG.ENDPOINTS.PRACTICE.WRITING_BY_ID(id),
      undefined,
      BackendWritingExerciseSchema
    )
  },

  async evaluateWritingEssay(essay: string, topic: string): Promise<WritingEvaluationResponse> {
    return api.post<WritingEvaluationResponse>(
      API_CONFIG.ENDPOINTS.PRACTICE.WRITING_EVALUATE,
      {
        essay_text: essay,
        topic: topic,
      },
      WritingEvaluationResponseSchema
    )
  },

  async submitWritingSubmission(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    try {
      const saved = await api.post<Record<string, unknown>>(API_CONFIG.ENDPOINTS.PRACTICE.WRITING_SUBMIT, {
        ...payload,
        async_grading: true,
      })
      if (!saved.request_id) return saved
      return await waitForPracticeGrade(saved, () =>
        api.get<Record<string, unknown>>(
          `/practice/writing/grading/${encodeURIComponent(String(saved.request_id))}`
        )
      )
    } finally {
      invalidateAiQuota()
    }
  },

  async getUserPracticeProfile(): Promise<Record<string, unknown>> {
    return api.get<Record<string, unknown>>(API_CONFIG.ENDPOINTS.PRACTICE.MY_PRACTICE_PROFILE)
  },
}
