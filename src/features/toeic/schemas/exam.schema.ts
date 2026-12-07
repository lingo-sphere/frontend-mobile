// Zod Schemas định nghĩa cấu trúc dữ liệu cho dịch vụ thi thử TOEIC
import { z } from 'zod'

export const ExamQuestionOptionSchema = z.object({
  key: z.string(),
  text: z.string(),
}).passthrough()

export const ExamPartQuestionSchema = z.object({
  id: z.string().optional(),
  _id: z.string().optional(),
  question_number: z.number(),
  image_url: z.string().optional(),
  audio_url: z.string().optional(),
  question_text: z.string().optional(),
  options: z.array(ExamQuestionOptionSchema),
  correct_answer: z.string().optional(),
  explanation: z.string().optional(),
}).passthrough()

export const ExamPartSchema = z.object({
  part_number: z.number(),
  title: z.string(),
  question_count: z.number(),
  questions: z.array(ExamPartQuestionSchema),
}).passthrough()

export const BackendToeicExamSchema = z.object({
  _id: z.string(),
  title: z.string(),
  code: z.string().nullable().optional(),
  slug: z.string().default(''),
  description: z.string().default(''),
  exam_type: z.string().default('FULL_TEST'),
  duration_minutes: z.number().default(120),
  total_questions: z.number().default(200),
  audio_full_url: z.string().nullable().optional(),
  audio_url: z.string().nullable().optional(),
  is_published: z.boolean().default(true),
  is_system_placement: z.boolean().nullable().optional(),
  skills_enabled: z.string().nullable().optional(),
  placement_type: z.string().nullable().optional(),
  total_attempts: z.number().default(0),
  total_participants: z.number().default(0),
  avg_score: z.number().nullable().optional(),
  parts: z.array(ExamPartSchema).nullable().optional(),
  questions: z.array(z.record(z.string(), z.unknown())).nullable().optional(),
}).passthrough()

export const BackendToeicExamListSchema = z.array(BackendToeicExamSchema)

export const ExamResultPartBreakdownItemSchema = z.object({
  correct: z.number().default(0),
  total: z.number().default(0),
  accuracy: z.number().default(0),
}).passthrough()

export const ExamResultSchema = z.object({
  attempt_id: z.string().nullable().optional(),
  submission_id: z.string().nullable().optional(),
  exam_id: z.string().nullable().optional(),
  attempt_type: z.string().nullable().optional(),
  exam_type: z.string().nullable().optional(),
  skills_enabled: z.string().nullable().optional(),
  placement_type: z.string().nullable().optional(),
  total_questions: z.number().nullable().optional(),
  total_score: z.number().nullable().optional(),
  total_scaled_score: z.number().nullable().optional(),
  listening_score: z.number().default(0),
  listening_scaled_score: z.number().nullable().optional(),
  reading_score: z.number().default(0),
  reading_scaled_score: z.number().nullable().optional(),
  speaking_raw_score: z.number().nullable().optional(),
  speaking_scaled_score: z.number().nullable().optional(),
  writing_raw_score: z.number().nullable().optional(),
  writing_scaled_score: z.number().nullable().optional(),
  sw_total_scaled_score: z.number().nullable().optional(),
  total_correct: z.number().default(0),
  correct_questions: z.number().nullable().optional(),
  total_incorrect: z.number().default(0),
  incorrect_questions: z.number().nullable().optional(),
  total_skipped: z.number().default(0),
  skipped_questions: z.number().nullable().optional(),
  accuracy_percent: z.number().nullable().optional(),
  part_breakdown: z.record(z.string(), ExamResultPartBreakdownItemSchema).default({}),
  part_analysis: z.array(z.record(z.string(), z.unknown())).nullable().optional(),
  teacher_feedback: z.string().nullable().optional(),
  is_score_manually_edited: z.boolean().nullable().optional(),
  completed_at: z.string().default(() => new Date().toISOString()),
}).passthrough()

export const ExamHistoryItemSchema = z.object({
  _id: z.string(),
  user_id: z.string().optional().default(''),
  exam_id: z.string().optional().default(''),
  exam_title: z.string().nullable().optional().default(''),
  exam_code: z.string().nullable().optional().default(''),
  exam_type: z.string().nullable().optional().default('FULL_TEST'),
  attempt_type: z.string().nullable().optional().default('FULL_TEST'),
  is_system_placement: z.boolean().nullable().optional(),
  skills_enabled: z.string().nullable().optional(),
  placement_type: z.string().nullable().optional(),
  total_questions: z.number().nullable().optional().default(0),
  correct_questions: z.number().nullable().optional().default(0),
  incorrect_questions: z.number().nullable().optional().default(0),
  accuracy_percent: z.number().nullable().optional(),
  total_scaled_score: z.number().nullable().optional().default(0),
  listening_scaled_score: z.number().nullable().optional().default(0),
  reading_scaled_score: z.number().nullable().optional().default(0),
  speaking_raw_score: z.number().nullable().optional(),
  speaking_scaled_score: z.number().nullable().optional(),
  writing_raw_score: z.number().nullable().optional(),
  writing_scaled_score: z.number().nullable().optional(),
  sw_total_scaled_score: z.number().nullable().optional(),
  total_time_seconds: z.number().nullable().optional().default(0),
  is_best_attempt: z.boolean().nullable().optional().default(false),
  status: z.string().nullable().optional().default('COMPLETED'),
  submitted_at: z.string().nullable().optional().default(''),
  created_at: z.string().nullable().optional().default(''),
}).passthrough()

export const ExamHistoryListSchema = z.array(ExamHistoryItemSchema)

export type BackendToeicExam = z.infer<typeof BackendToeicExamSchema>
export type ExamPartQuestion = z.infer<typeof ExamPartQuestionSchema>
export type ExamPart = z.infer<typeof ExamPartSchema>
export type ExamResult = z.infer<typeof ExamResultSchema>
export type ExamHistoryItem = z.infer<typeof ExamHistoryItemSchema>

export const ToeicLearningProfileSchema = z.object({
  profile: z.object({
    user_id: z.string().optional(),
    total_tests_taken: z.number().default(0),
    best_score: z.number().default(0),
    best_listening_score: z.number().default(0),
    best_reading_score: z.number().default(0),
    latest_score: z.number().default(0),
    latest_listening_score: z.number().optional(),
    latest_reading_score: z.number().optional(),
    avg_score: z.number().optional(),
    target_score: z.number().default(750),
  }).passthrough().optional().nullable(),
  part_statistics: z.array(z.record(z.string(), z.unknown())).optional(),
  recent_attempts: z.array(z.record(z.string(), z.unknown())).optional(),
}).passthrough()

export type ToeicLearningProfile = z.infer<typeof ToeicLearningProfileSchema>
