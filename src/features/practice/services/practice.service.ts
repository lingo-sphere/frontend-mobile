// Service xử lý API các bài tập luyện nghe nói viết và nhật ký tiếng Anh
import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import { waitForPracticeGrade } from '@/features/practice/lib/wait.for.practice.grade'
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

export const practiceService = {
  async getListeningExercises(params?: { part?: number; level?: string }): Promise<BackendListeningExercise[]> {
    return api.get<BackendListeningExercise[]>(
      API_CONFIG.ENDPOINTS.PRACTICE.LISTENING,
      params as Record<string, unknown>,
      BackendListeningExerciseListSchema
    )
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

  async getSpeakingExercises(params?: { part?: number; type?: string; level?: string }): Promise<BackendSpeakingExercise[]> {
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

  async submitSpeakingAttempt(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    const saved = await api.post<Record<string, unknown>>(API_CONFIG.ENDPOINTS.PRACTICE.SPEAKING_SUBMIT, {
      ...payload,
      async_grading: true,
    })
    if (!saved.request_id) return saved
    return waitForPracticeGrade(saved, () =>
      api.get<Record<string, unknown>>(
        `/practice/speaking/grading/${encodeURIComponent(String(saved.request_id))}`
      )
    )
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
    const saved = await api.post<Record<string, unknown>>(API_CONFIG.ENDPOINTS.PRACTICE.WRITING_SUBMIT, {
      ...payload,
      async_grading: true,
    })
    if (!saved.request_id) return saved
    return waitForPracticeGrade(saved, () =>
      api.get<Record<string, unknown>>(
        `/practice/writing/grading/${encodeURIComponent(String(saved.request_id))}`
      )
    )
  },

  async getUserPracticeProfile(): Promise<Record<string, unknown>> {
    return api.get<Record<string, unknown>>(API_CONFIG.ENDPOINTS.PRACTICE.MY_PRACTICE_PROFILE)
  },
}
