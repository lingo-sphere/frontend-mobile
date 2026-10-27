// Dịch vụ API xử lý dữ liệu, bài học, tiến độ và đánh giá khóa học cho ứng dụng di động
import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import type { Course, CourseEnrollment, PaginatedResult } from '@/types/api.types'
import { CourseSchema, PaginatedCoursesSchema } from '@/features/courses/schemas/course.schema'

export interface CourseSkillSubmission {
  _id: string
  skill: string
  status: string
  ai_score: number | null
  final_score?: number | null
  audio_url?: string
  essay_text?: string
  grading_error?: string
  ai_evaluation?: { detailed_feedback?: string; criteria_scores?: Record<string, number | null>; actionable_tips?: string[] }
}
interface CourseAssessmentReply {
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
  async startCourseAssessment(courseId: string, moduleId: string, testType: string, retry = false): Promise<{ session_id: string; status: string; expires_at: string; interim_answers?: CourseTestAnswerPayload[]; skill_submissions?: CourseSkillSubmission[]; skill_profiles?: { speaking?: { task_prompt?: string }; writing?: { task_prompt?: string } } }> {
    return api.post(`/progress/courses/${courseId}/modules/${moduleId || 'final'}/session/start`, { test_type: testType, retry })
  },
  async syncCourseAssessment(sessionId: string, answers: CourseTestAnswerPayload[]) {
    return api.put(`/progress/session/${sessionId}/sync-answers`, { answers })
  },
  async submitCourseSpeaking(courseId: string, data: { session_id: string; audio_url: string }): Promise<CourseSkillSubmission> {
    return api.post(`/progress/courses/${courseId}/speaking`, data)
  },
  async submitCourseWriting(courseId: string, data: { session_id: string; essay_text: string }): Promise<CourseSkillSubmission> {
    return api.post(`/progress/courses/${courseId}/writing`, data)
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

  async completeLesson(data: {
    course_id: string
    module_id: string
    lesson_id: string
    is_completed?: boolean
  }): Promise<{ success: boolean }> {
    return api.post<{ success: boolean }>('/progress/lessons/complete', data)
  },

  async getCourseProgressDetail(courseId: string): Promise<{
    completed_lesson_ids?: string[]
    course_progress?: {
      completed_lessons_count?: number
      total_lessons_count?: number
      progress_percentage?: number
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
    data: { lesson_id: string; lesson_title?: string; timestamp: number; content: string },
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

  async getCourseAttemptDetail(attemptId: string): Promise<Record<string, unknown> | null> {
    try {
      return await api.get(`/progress/attempts/${attemptId}`)
    } catch {
      return null
    }
  },
}

