// Dịch vụ API xử lý dữ liệu, bài học, tiến độ và đánh giá khóa học cho ứng dụng di động
import type { ModuleProgressLike } from '@/features/courses/lib/course.test.lock'
import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import { Platform } from 'react-native'
import { storage, STORAGE_KEYS } from '@/lib/storage'
import type { TestAttemptItem } from '@/features/progress/types/progress.types'
import type { Course, CourseEnrollment, PaginatedResult } from '@/types/api.types'
import { CourseSchema, PaginatedCoursesSchema } from '@/features/courses/schemas/course.schema'

export type CourseTestHistoryItem = Omit<TestAttemptItem, 'score' | 'is_passed' | 'correct_count'> & {
  score: number | null
  is_passed: boolean | null
  correct_count: number | null
  status?: string
}

export interface CourseSkillSubmission {
  grading_error_code?: string
  _id: string
  skill: string
  status: string
  task_index?: number
  task_key?: string
  ai_score: number | null
  final_score?: number | null
  audio_url?: string
  essay_text?: string
  whisper_transcript?: string
  teacher_feedback?: string
  teacher_grading?: Record<string, unknown>
  review_revision?: number
  grading_error?: string
  grading_owner?: string
  ai_feedback?: {
    pronunciation_score?: number
    fluency_score?: number
    grammar_score?: number
    vocabulary_score?: number
    detailed_comment?: string
    improvement_tips?: string[]
  }
  ai_evaluation?: {
    overall_score?: number
    detailed_feedback?: string
    score_reason?: string
    criteria_scores?: Record<string, number | null>
    criteria_feedback?: Record<string, { comment?: string; evidence?: string[] } | string>
    strengths?: string[]
    weaknesses?: string[]
    actionable_tips?: string[]
    grammar_errors?: Array<{ original?: string; corrected?: string; explanation?: string; type?: string }>
    improved_version?: string
    azure_assessments?: Record<string, unknown>
    learning_issues?: Array<{ message?: string; severity?: string; word?: string; issue?: string; suggestion?: string }>
    task_assessment?: Record<string, unknown>
    score_policy?: Record<string, unknown>
  }
}
export interface CourseSkillProfile {
  task_prompt?: string
  instruction?: string
  reference_text?: string
  source_text?: string
  task_requirements?: string[]
  keywords?: string[]
  min_words?: number
  max_words?: number
  prompt_file_url?: string
  prompt_audio_url?: string
  prep_time_seconds?: number
  response_time_seconds?: number
  task_index?: number
  task_key?: string
  exercise_type?: string
}
export interface CourseAssessmentSession {
  server_now?: string
  started_at: string
  duration_minutes: number
  submitted_at?: string
  session_id: string; status: string; expires_at: string
  questions: Array<Record<string, unknown>>
  passing_score: number
  minimum_scores?: Record<string, number>
  weights?: Record<string, number>
  interim_answers?: CourseTestAnswerPayload[]
  skill_submissions?: CourseSkillSubmission[]
  skill_profiles?: { speaking?: CourseSkillProfile; writing?: CourseSkillProfile }
  skill_tasks?: { speaking?: CourseSkillProfile[]; writing?: CourseSkillProfile[] }
}
export interface CourseWrongQuestion {
  question_number: number; question_text: string; user_selected_answer: string
  correct_answer: string; explanation?: string; category?: string
  question_id?: string; context_id?: string
}
export interface CourseAssessmentReply {
  toeic_estimate?: import('@/types/toeic.estimate').ToeicEstimate | null
  submitted_at?: string
  passing_score?: number
  wrong_questions?: CourseWrongQuestion[]
  graded_questions?: Array<Record<string, unknown>>
  assessment_status?: string
  skill_scores?: Record<string, number>
  missing_skills?: string[]
  correct_count?: number
  total_questions?: number
}

export interface CourseQueryParams {
  category?: string
  level?: string
  search?: string
  limit?: number
  is_published?: boolean
}

export interface CourseReviewItem {
  _id: string
  course_id: string
  user_id?: string
  user_name: string
  user_avatar?: string
  rating: number
  content: string
  created_at: string
}

export interface CourseNoteItem {
  _id: string
  course_id: string
  lesson_id: string
  lesson_title?: string
  timestamp: number
  content: string
  created_at: string
}

export interface UserCourseNoteItem {
  _id: string
  course_id: string
  course_title: string
  course_slug?: string
  course_thumbnail?: string
  lesson_id: string
  lesson_title: string
  content: string
  timestamp: number
  formatted_time: string
  created_at: string
  updated_at?: string
}

export interface QnAAnswer {
  _id?: string
  body: string
  author?: string
  author_role?: string
  author_avatar?: string
  is_ai?: boolean
  created_at?: string
}

export interface CourseQnAItem {
  _id: string
  course_id: string
  lesson_id?: string
  lesson_title?: string
  author_name: string
  title: string
  body: string
  upvotes: number
  upvoted?: boolean
  answers?: QnAAnswer[]
  created_at: string
}

export interface CourseStudySchedule {
  is_reminder_enabled: boolean
  reminder_time: string
  reminder_days: string[]
  study_duration_minutes: number
  is_email_notification_enabled: boolean
}

export interface CourseScheduleResponse {
  course_id: string
  schedule: CourseStudySchedule | null
  lock_state?: {
    is_locked: boolean
    reason?: string
  }
}

export interface UpdateCourseSchedulePayload {
  is_reminder_enabled?: boolean
  reminder_time?: string
  reminder_days?: string[]
  study_duration_minutes?: number
  is_email_notification_enabled?: boolean
}


export interface CourseTestAnswerPayload {
  question_index?: number
  question_id?: string
  selected_option?: string
  selected_index?: number
}

export const courseService = {
  async getCourseTestHistory(): Promise<CourseTestHistoryItem[]> {
    return api.get('/progress/test-attempts?include_pending=true')
  },
  async startCourseAssessment(courseId: string, moduleId: string, testType: string, retry = false, clientAttemptKey?: string): Promise<CourseAssessmentSession> {
    return api.post(`/progress/courses/${courseId}/modules/${moduleId || 'final'}/session/start`, { test_type: testType, retry, client_attempt_key: clientAttemptKey })
  },
  async getSkillSubmission(courseId: string, sessionId: string, skill: 'SPEAKING' | 'WRITING', taskIndex = 0): Promise<CourseSkillSubmission> {
    const suffix = taskIndex > 0 ? `?task=${taskIndex}` : ''
    return api.get(`/progress/courses/${encodeURIComponent(courseId)}/skills/${encodeURIComponent(sessionId)}/${skill}${suffix}`)
  },
  async syncCourseAssessment(sessionId: string, answers: CourseTestAnswerPayload[]) {
    return api.put(`/progress/session/${sessionId}/sync-answers`, { answers })
  },
  async submitCourseAssessmentOnLeave(sessionId: string, answers: CourseTestAnswerPayload[]) {
    const path = `/progress/session/${encodeURIComponent(sessionId)}/sync-answers`
    const payload = { answers, submit_on_exit: true }
    if (Platform.OS !== 'web') return api.put(path, payload)
    const token = storage.secure.getCachedAccessToken() || await storage.secure.get(STORAGE_KEYS.ACCESS_TOKEN)
    const response = await fetch(`${API_CONFIG.BASE_URL.replace(/\/$/, '')}${path}`, {
      method: 'PUT', keepalive: true,
      headers: { 'Content-Type': 'application/json', 'x-client-app': 'mobile', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(payload),
    })
    if (!response.ok) throw new Error('Unable to submit course test on exit')
  },
  async submitCourseSpeaking(
    courseId: string,
    data: { session_id: string; audio_url: string; audio_mime_type?: string; task_index?: number },
  ): Promise<CourseSkillSubmission> {
    return api.post(`/progress/courses/${courseId}/speaking`, {
      session_id: data.session_id,
      audio_url: data.audio_url,
      audio_mime_type: data.audio_mime_type,
      task_index: data.task_index ?? 0,
      async_grading: true,
    })
  },
  async submitCourseWriting(courseId: string, data: { session_id: string; essay_text: string; task_index?: number }): Promise<CourseSkillSubmission> {
    return api.post(`/progress/courses/${courseId}/writing`, { ...data, async_grading: true })
  },
  async getRecommendedCourses(params: {
    total_score?: number
    listening_score?: number
    reading_score?: number
    speaking_score?: number
    weak_skills?: string[]
    category?: string
    current_course_id?: string
  }): Promise<{
    target_band?: string
    level_label?: string
    recommendations: Array<Course & { recommendation_reason?: string; match_score?: number }>
  }> {
    const query: Record<string, string | number> = {}
    for (const key of ['total_score', 'listening_score', 'reading_score', 'speaking_score'] as const)
      if (params[key] !== undefined) query[key] = params[key] as number
    if (params.weak_skills?.length) query.weak_skills = params.weak_skills.join(',')
    if (params.category) query.category = params.category
    if (params.current_course_id) query.current_course_id = params.current_course_id
    const res = await api.get<{
      target_band?: string
      level_label?: string
      recommendations?: Array<Course & { recommendation_reason?: string; match_score?: number }>
    }>(API_CONFIG.ENDPOINTS.COURSES.RECOMMENDATIONS, query)
    return {
      target_band: res?.target_band,
      level_label: res?.level_label,
      recommendations: Array.isArray(res?.recommendations) ? res.recommendations : [],
    }
  },
  async getAllCourses(params?: CourseQueryParams): Promise<Course[]> {
    const res = await api.get<PaginatedResult<Course>>(
      API_CONFIG.ENDPOINTS.COURSES.LIST,
      {
        is_published: true,
        ...params,
      },
      PaginatedCoursesSchema,
    )
    return res.result
  },

  async getBestsellers(params?: { category?: string }): Promise<Course[]> {
    return api.get<Course[]>(API_CONFIG.ENDPOINTS.COURSES.BESTSELLERS, params)
  },

  async getCourseById(id: string): Promise<Course> {
    return api.get<Course>(API_CONFIG.ENDPOINTS.COURSES.BY_ID(id), undefined, CourseSchema)
  },

  async getMyEnrolledCourses(): Promise<CourseEnrollment[]> {
    return api.get<CourseEnrollment[]>(API_CONFIG.ENDPOINTS.COURSES.MY_ENROLLED)
  },

  async getEnrollmentStatus(courseId: string): Promise<{ is_enrolled: boolean; enrolled_at?: string; role?: string }> {
    return api.get(`/courses/${courseId}/enrollment-status`)
  },

  async enrollCourse(courseId: string): Promise<{ success: boolean; message?: string }> {
    return api.post<{ success: boolean; message?: string }>(API_CONFIG.ENDPOINTS.COURSES.ENROLL(courseId))
  },

  /** Báo đang xem video để backend không tính vi phạm nhắc học (giống Web, tối đa 1 lần/phút). */
  async recordVideoWatchHeartbeat(courseId: string): Promise<{ success: boolean; last_video_watched_at: string }> {
    return api.post(`/progress/courses/${courseId}/heartbeat`, {})
  },

  async completeLesson(data: {
    course_id: string
    module_id: string
    lesson_id: string
    is_completed?: boolean
    score?: number
    time_spent_seconds?: number
  }): Promise<{ success: boolean }> {
    return api.post<{ success: boolean }>('/progress/lessons/complete', data)
  },

  async getCourseProgressDetail(courseId: string): Promise<{
    completed_lesson_ids?: string[]
    modules_progress?: ModuleProgressLike[]
    schedule?: Record<string, unknown> | null
    lock_state?: {
      is_locked: boolean
      locked_module_id?: string
      locked_chapter_order?: number
      retest_module_id?: string
      retest_chapter_order?: number
      violation_count?: number
      locked_at?: string
      reason?: string
    } | null
    course_progress?: {
      completed_lessons_count?: number
      total_lessons_count?: number
      progress_percentage?: number
      final_test_score?: number | null
      final_test_attempts?: unknown[]
      lock_state?: {
        is_locked: boolean
        locked_module_id?: string
        locked_chapter_order?: number
        retest_module_id?: string
        retest_chapter_order?: number
        violation_count?: number
        locked_at?: string
        reason?: string
      } | null
    }
  }> {
    return api.get(`/progress/courses/${courseId}/detail`)
  },
  async submitModuleChallenge(
    courseId: string,
    moduleId: string,
    data: {
      session_id?: string
      score?: number
      correct_count?: number
      total_questions?: number
      answers?: CourseTestAnswerPayload[]
    },
  ): Promise<CourseAssessmentReply & {
    is_passed: boolean
    score: number
    message: string
  }> {
    return api.post(`/progress/courses/${courseId}/modules/${moduleId}/challenge`, data)
  },

  async submitCourseFinalTest(
    courseId: string,
    data: {
      session_id?: string
      score?: number
      correct_count?: number
      total_questions?: number
      answers?: CourseTestAnswerPayload[]
    },
  ): Promise<CourseAssessmentReply & {
    final_test_score: number
    is_passed?: boolean
    message: string
  }> {
    return api.post(`/progress/courses/${courseId}/final-test`, data)
  },

  async getCourseReviews(courseId: string): Promise<{
    reviews: CourseReviewItem[]
    rating: number
    rating_count: number
    distribution?: Array<{ stars: number; count: number; percent: number }>
  }> {
    return api.get(`/courses/${courseId}/reviews`)
  },

  async createCourseReview(
    courseId: string,
    data: { rating: number; content?: string },
  ): Promise<{ review: CourseReviewItem }> {
    return api.post(`/courses/${courseId}/reviews`, data)
  },

  async getCourseNotes(courseId: string, lessonId?: string): Promise<CourseNoteItem[]> {
    const qs = lessonId ? `?lesson_id=${lessonId}` : ''
    return api.get(`/courses/${courseId}/notes${qs}`)
  },

  async getMyNotes(): Promise<UserCourseNoteItem[]> {
    return api.get('/courses/my/notes')
  },

  async createCourseNote(
    courseId: string,
    data: { lesson_id: string; lesson_title?: string; timestamp: number; formatted_time?: string; content: string },
  ): Promise<CourseNoteItem> {
    return api.post(`/courses/${courseId}/notes`, data)
  },

  async deleteCourseNote(noteId: string): Promise<{ success: boolean }> {
    return api.delete(`/courses/notes/${noteId}`)
  },

  async getCourseQnA(courseId: string, lessonId?: string): Promise<CourseQnAItem[]> {
    const qs = lessonId ? `?lesson_id=${lessonId}` : ''
    return api.get(`/courses/${courseId}/qna${qs}`)
  },

  async createCourseQnA(
    courseId: string,
    data: { lesson_id?: string; lesson_title?: string; title: string; body?: string },
  ): Promise<CourseQnAItem> {
    return api.post(`/courses/${courseId}/qna`, data)
  },

  async addQnAAnswer(
    qnaId: string,
    data: {
      body: string
      author?: string
      author_role?: string
      author_avatar?: string
    },
  ): Promise<Record<string, unknown>> {
    return api.post(`/courses/qna/${qnaId}/answers`, data)
  },

  async toggleQnAUpvote(qnaId: string): Promise<Record<string, unknown>> {
    return api.post(`/courses/qna/${qnaId}/upvote`)
  },

  async submitModulePostMini(
    courseId: string,
    moduleId: string,
    data: {
      session_id?: string
      score?: number
      correct_count?: number
      total_questions?: number
      answers?: CourseTestAnswerPayload[]
      time_spent_seconds?: number
    },
  ): Promise<CourseAssessmentReply & {
    message: string
    is_passed?: boolean
    score?: number
    percentage_improvement?: number
  }> {
    return api.post(`/progress/courses/${courseId}/modules/${moduleId}/post-mini`, data)
  },

  async explainTestMistakes(
    courseId: string,
    data: {
      test_title?: string
      test_type?: string
      wrong_questions: Array<{
        question_number?: number
        question_text?: string
        user_selected_answer?: string
        correct_answer?: string
        category?: string
      }>
    },
  ): Promise<{
    summary?: string
    overall_advice?: string
    explanations: Array<{
      question_number: number
      question_text: string
      user_selected: string
      correct_answer: string
      why_wrong: string
      why_correct: string
      recommended_topic: string
      study_focus?: string
      trap_identified?: string
    }>
  }> {
    return api.post(`/progress/courses/${courseId}/explain-errors`, data)
  },

  async getCourseSchedule(courseId: string): Promise<CourseScheduleResponse> {
    return api.get(`/progress/courses/${courseId}/schedule`)
  },

  async updateCourseSchedule(
    courseId: string,
    payload: UpdateCourseSchedulePayload,
  ): Promise<CourseScheduleResponse> {
    return api.post(`/progress/courses/${courseId}/schedule`, payload)
  },

  async getMyCourseTestAttempts(): Promise<Array<{
    attempt_id: string
    test_type: string
    course_id: string
    course_title?: string
    module_id?: string
    order_index?: number
    score: number
    correct_count: number
    total_questions: number
    is_passed: boolean
    submitted_at: string
  }>> {
    return api.get(API_CONFIG.ENDPOINTS.PROGRESS.TEST_ATTEMPTS)
  },

  async getCourseAttemptDetail(attemptId: string): Promise<(Record<string, unknown> & { toeic_estimate?: import('@/types/toeic.estimate').ToeicEstimate | null }) | null> {
    return api.get(`/progress/attempts/${attemptId}`)
  },
}

