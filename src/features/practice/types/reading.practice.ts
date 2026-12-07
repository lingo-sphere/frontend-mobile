/**
 * @file reading-practice.ts
 * @description Định nghĩa Types cho tính năng Luyện đọc Đa dạng (Reading Practice) trên Mobile
 * Hỗ trợ 4 định dạng: TOEIC Part 6, TOEIC Part 7, Real-World Task và Information Matching
 */

import type { TargetVocabularyRef } from '@/features/practice/types/grammar.practice'

export type ReadingType =
  'PART_6' | 'PART_7' | 'REAL_WORLD_TASK' | 'INFO_MATCHING'

export type TimerPresetMode = 'QUICK' | 'STANDARD' | 'INTENSIVE'

export interface QuestionOption {
  key: string
  text: string
  is_correct?: boolean
}

export interface ReadingQuestion {
  _id: string
  id?: string
  passage_id: string
  question_number: number
  question_type: string
  exercise_type: string // MAIN_IDEA, SPECIFIC_DETAIL, VOCABULARY_IN_CONTEXT, INFERENCE, SENTENCE_INSERTION, PARTS_OF_SPEECH, VERB_TENSE, TASK_CONSTRAINTS
  line_start?: number
  line_end?: number
  paragraph_index?: number
  question_text_en: string
  question_text_vi?: string
  instruction_en?: string
  instruction_vi?: string
  question_data?: {
    options?: QuestionOption[]
    correct_answer?: string
    alternative_answers?: string[]
    explanation?: string
    explanation_vi?: string
  }
  options?: QuestionOption[]
  correct_answer?: string
  explanation?: string
  explanation_vi?: string
  context_id?: string
  difficulty_level?: string
  cefr_level?: string
  target_vocabularies?: TargetVocabularyRef[]
}

export interface TaskRequirement {
  id: string
  label: string
  fulfilled?: boolean
}

export interface DataCardItem {
  id: string
  title: string
  subtitle?: string
  tags?: string[]
  details: Record<string, string>
}

export interface PassageMetadata {
  scenario_title?: string
  scenario_description?: string
  requirements?: TaskRequirement[]
  data_cards?: DataCardItem[]
  info_paragraphs?: Array<{ key: string; title: string; text: string }>
}

export interface ReadingPassage {
  question_count?: number
  media_id?: string
  media_type?: 'IMAGE' | 'VIDEO'
  _id: string
  id?: string
  title: string
  title_vi?: string
  content: string
  content_summary?: string
  source?: string
  word_count: number
  estimated_reading_time_minutes: number
  context_id?: string
  reading_type?: ReadingType
  passage_metadata?: PassageMetadata
  difficulty_level?: 'EASY' | 'MEDIUM' | 'HARD'
  cefr_level?: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'
  questions?: ReadingQuestion[]
  total_attempts?: number
}

export interface SubmitAnswerPayload {
  question_id: string
  user_answer: string
  time_spent_seconds: number
}

export interface SubmitReadingAttemptPayload {
  expected_revision?: number
  passage_id: string
  session_id?: string
  answers: SubmitAnswerPayload[]
}

export interface ReadingAttemptResult {
  _id: string
  attempt_id?: string
  passage_title?: string
  passage_title_vi?: string
  reading_type?: string
  cefr_level?: string
  difficulty_level?: string
  user_id: string
  passage_id: string
  domain: string
  answers: Array<{
    question_id: string
    user_answer: string
    correct_answer: string
    is_correct: boolean
    time_spent_seconds: number
  }>
  skill_scores: Record<string, { correct: number; total: number }>
  total_questions: number
  correct_count: number
  score_percent: number
  time_spent_seconds: number
  classification_snapshot?: {
    context_id?: string
    cefr_level?: string
    passage_difficulty?: string
  }
  status: string
  completed_at: string
}

export type ReadingHistorySort = 'recent' | 'highest' | 'lowest'

export interface ReadingHistoryQueryParams {
  passage_id?: string
  reading_type?: string
  sort?: ReadingHistorySort
  limit?: number
  page?: number
}

export interface ReadingAttemptHistoryPage {
  items: ReadingAttemptResult[]
  total: number
  page: number
  limit: number
  total_pages: number
}

export interface SkillBreakdownItem {
  exercise_type: string
  label_en: string
  label_vi: string
  correct: number
  total: number
  percent: number
  status: 'excellent' | 'good' | 'needs_improvement'
}

export interface WrongAnswerItem {
  question_number: number
  question_text: string
  exercise_type: string
  user_answer: string
  correct_answer: string
  explanation?: string
  explanation_vi?: string
  why_wrong?: string
  why_correct?: string
  recommended_topic?: string
  study_focus?: string
  trap_identified?: string
}

export interface AIReadingExplanation {
  summary?: string
  overall_advice?: string
  explanations?: WrongAnswerItem[]
}

export interface ReadingAttemptResultEnhanced {
  answers?: ReadingAttemptResult['answers']
  attempt_id: string
  score_percent: number
  correct_count: number
  total_questions: number
  time_spent_seconds: number

  passage_id: string
  passage_title: string
  passage_title_vi?: string
  reading_type?: string
  cefr_level?: string
  difficulty_level?: string
  word_count?: number
  context?: { name_vi?: string; name_en?: string }
  submitted_after_deadline?: boolean

  skill_breakdown: SkillBreakdownItem[]
  wrong_answers: WrongAnswerItem[]
  wrong_count: number

  ai_explanation_status:
    'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | null
  weakest_skill?: string
  weakest_skill_vi?: string
  profile_updated: boolean
}

// ---------------------------------------------------------------------------
// TIME MODE PRESET UTILITIES
// ---------------------------------------------------------------------------
export function getReadingTimePerQuestion(mode: TimerPresetMode): number {
  switch (mode) {
    case 'QUICK':
      return 30
    case 'STANDARD':
      return 60
    case 'INTENSIVE':
      return 120
    default:
      return 60
  }
}

export function calculateTotalReadingTime(
  questionCount: number,
  mode: TimerPresetMode,
): number {
  return Math.max(1, questionCount) * getReadingTimePerQuestion(mode)
}

export function formatReadingTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

export interface ReadingSession {
  session_id: string
  revision: number
  status: 'OPEN' | 'SUBMITTED'
  time_mode: TimerPresetMode | 'UNTIMED'
  started_at: string
  deadline_at: string | null
  server_now: string
  time_limit_seconds: number | null
  answers: Record<string, string>
  passage: ReadingPassage
  result?: ReadingAttemptResultEnhanced
}
