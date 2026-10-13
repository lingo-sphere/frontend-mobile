// Zod Schemas định nghĩa cấu trúc dữ liệu cho dịch vụ luyện tập nghe nói viết
import { z } from 'zod'

export const BackendListeningExerciseSchema = z.object({
  _id: z.string(),
  title: z.string(),
  title_vi: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  description_vi: z.string().nullable().optional(),
  domain: z.string().default('TOEIC'),
  toeic_part: z.number().nullable().optional(),
  media_id: z.string().default(''),
  media_type: z.string().default('AUDIO'),
  duration_seconds: z.number().default(0),
  transcript: z.string().nullable().optional(),
  difficulty_level: z.string().default('EASY'),
  cefr_level: z.string().default('A1'),
  status: z.string().default('ACTIVE'),
}).passthrough()

export const BackendListeningExerciseListSchema = z.array(BackendListeningExerciseSchema)

export const BackendSpeakingExerciseSchema = z.object({
  _id: z.string(),
  title: z.string(),
  title_vi: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  description_vi: z.string().nullable().optional(),
  domain: z.string().default('TOEIC'),
  toeic_part: z.number().nullable().optional(),
  exercise_type: z.string().default('READ_ALOUD'),
  prompt_text_en: z.string().nullable().optional(),
  prompt_text_vi: z.string().nullable().optional(),
  preparation_time_seconds: z.number().default(45),
  response_time_seconds: z.number().default(45),
  difficulty_level: z.string().default('MEDIUM'),
  cefr_level: z.string().default('B1'),
  status: z.string().default('ACTIVE'),
}).passthrough()

export const BackendSpeakingExerciseListSchema = z.array(BackendSpeakingExerciseSchema)

export const BackendWritingExerciseSchema = z.object({
  _id: z.string(),
  title: z.string(),
  title_vi: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  description_vi: z.string().nullable().optional(),
  domain: z.string().default('TOEIC'),
  toeic_part: z.number().nullable().optional(),
  exercise_type: z.string().default('ESSAY'),
  writing_level: z.string().default('INTERMEDIATE'),
  prompt_en: z.string().default(''),
  prompt_vi: z.string().nullable().optional(),
  min_words: z.number().nullable().optional(),
  max_words: z.number().nullable().optional(),
  difficulty_level: z.string().default('MEDIUM'),
  cefr_level: z.string().default('B1'),
  status: z.string().default('ACTIVE'),
}).passthrough()

export const BackendWritingExerciseListSchema = z.array(BackendWritingExerciseSchema)

export const SpeechAssessmentWordSchema = z.object({
  word: z.string(),
  start: z.number(),
  end: z.number(),
  probability: z.number(),
}).passthrough()

export const SpeechAssessmentResultSchema = z.object({
  transcribed_text: z.string().default(''),
  duration: z.number().default(0),
  words: z.array(SpeechAssessmentWordSchema).default([]),
  grammar_score: z.number().nullable().optional(),
  pronunciation_score: z.number().nullable().optional(),
  fluency_score: z.number().nullable().optional(),
  overall_score: z.number().nullable().optional(),
  feedback_vi: z.string().nullable().optional(),
  better_version: z.string().nullable().optional(),
}).passthrough()

export const WritingEvaluationResponseSchema = z.object({
  grammar_score: z.number().default(0),
  vocabulary_score: z.number().default(0),
  coherence_score: z.number().default(0),
  overall_score: z.number().default(0),
  feedback_vi: z.string().default(''),
  improved_essay: z.string().default(''),
}).passthrough()

export const DailyJournalPromptSchema = z.object({
  id: z.string().optional(),
  _id: z.string().optional(),
  prompt: z.string().optional(),
  topic_vi: z.string().nullable().optional(),
  topic_en: z.string().nullable().optional(),
  date: z.string().nullable().optional(),
}).passthrough()

export type BackendListeningExercise = z.infer<typeof BackendListeningExerciseSchema>
export type BackendSpeakingExercise = z.infer<typeof BackendSpeakingExerciseSchema>
export type BackendWritingExercise = z.infer<typeof BackendWritingExerciseSchema>
export type SpeechAssessmentResult = z.infer<typeof SpeechAssessmentResultSchema>
export type WritingEvaluationResponse = z.infer<typeof WritingEvaluationResponseSchema>
export type DailyJournalPrompt = z.infer<typeof DailyJournalPromptSchema>
