// Định nghĩa kiểu dữ liệu cho Sổ tay câu sai (Mistake Vault) và ôn tập SRS
export enum MistakeStatus {
  NEED_PRACTICE = 'NEED_PRACTICE',
  PRACTICING = 'PRACTICING',
  MASTERED = 'MASTERED',
}

export interface UserMistakeItem {
  _id: string
  question_type?: 'MULTIPLE_CHOICE' | 'FILL_BLANK' | 'ORDERING' | string
  ordering_items?: string[]
  user_id: string
  question_id: string
  question_text: string
  question_data?: {
    alternative_answers?: string[]
    listening_review?: {
      part: number | 'DICTATION'
      audio_url?: string
      image_url?: string
      start_time?: number
      end_time?: number
      questions: Array<{ question_text: string; options?: Array<{ key: string; text: string }>; correct_answer: string; was_incorrect?: boolean }>
    }
    course_review?: {
      media_url?: string
      audio_url?: string
      image_url?: string
      part_number?: number
    }
  }
  classification_snapshot?: {
    question_type?: string
    domain?: string
    context_id?: string
    grammar_knowledge_id?: string
    exercise_type?: string
  }
  options: string[]
  user_answer: string
  correct_answer: string
  explanation?: string
  topic_tags: string[]
  topic_name_vi?: string
  source_context?: string
  consecutive_correct: number
  status: MistakeStatus
  last_reviewed_at?: string | null
  next_due_at: string
  srs_schedule_id?: string
  created_at: string
  updated_at: string
}

export interface RecordMistakeItemPayload {
  question_id: string
  question_text: string
  options: string[]
  user_answer: string
  correct_answer: string
  explanation?: string
  topic_tags?: string[]
  topic_name_vi?: string
  source_context?: string
  source_type?: string
  source_id?: string
  source_title?: string
}

export interface BatchRecordMistakesPayload {
  mistakes: RecordMistakeItemPayload[]
}

export interface QueryMistakesParams {
  domain?: string
  status?: MistakeStatus
  topic?: string
  due_only?: boolean
  page?: number
  limit?: number
}

export interface TopicGroupStat {
  topic: string
  count: number
}

export interface MistakesResponse {
  items: UserMistakeItem[]
  pagination: {
    total: number
    page: number
    limit: number
    total_pages: number
  }
  summary: {
    total_all: number
    total_due_today: number
    total_need_practice: number
    total_practicing: number
    total_mastered: number
  }
  topic_groups: TopicGroupStat[]
}

export interface DueMistakesResponse {
  total_due: number
  items: UserMistakeItem[]
}

export interface ReviewMistakePayload {
  is_correct: boolean
  user_answer?: string
}

export interface ReviewMistakeResponse {
  message: string
  is_correct: boolean
  consecutive_correct: number
  status: MistakeStatus
  next_due_at: string
  mistake: UserMistakeItem
}

export interface TopicDrillQuestion {
  _id: string
  question_text: string
  question_text_vi?: string
  options: string[]
  correct_answer: string
  explanation?: string
  difficulty_level?: string
  domain?: string
}

export interface TopicDrillResponse {
  topic: string
  total_found: number
  questions: TopicDrillQuestion[]
}


export type SpeakingSrsSourceType = 'PRACTICE' | 'EXAM' | 'COURSE'

export interface SpeakingSrsSourceMeta {
  exam_id?: string
  attempt_id?: string
  question_number?: number
  course_id?: string
  session_id?: string
  test_type?: string
}

export interface SpeakingLearningIssue {
  attempt_id?: string
  exercise_id?: string
  exercise_title?: string
  turn_number?: number
  kind?: string
  category?: string
  original?: string
  corrected?: string
  explanation?: string
  practice?: string
  why?: string
  occurred_at?: string
  review_due_at?: string
  occurrences?: number
  source_type?: SpeakingSrsSourceType
  source_meta?: SpeakingSrsSourceMeta | null
  recommended_exercise_id?: string | null
  context_id?: string
  grammar_knowledge_id?: string
}

export interface SpeakingSrsDueExercise {
  srs_id: string
  exercise_id: string
  title: string
  exercise_type: string
  difficulty_level: string
  cefr_level: string
  prompt_text_en: string
  image_url?: string
  due_at: string
  due_type: string
  interval_days: number
  repetitions: number
  last_score?: number | null
  last_pronunciation_score?: number | null
  last_practiced_at?: string | null
  is_due: boolean
  source_type?: SpeakingSrsSourceType
  source_meta?: SpeakingSrsSourceMeta | null
  recommended_exercise_id?: string | null
  context_id?: string
  grammar_knowledge_id?: string
}

export interface SpeakingMispronouncedWord {
  last_attempt_id?: string
  last_turn_number?: number
  word: string
  phonetic_expected?: string
  phonetic_actual?: string
  error_type?: string
  count: number
  last_exercise_id?: string
  last_exercise_title?: string
  last_occurred_at: string
  source_type?: SpeakingSrsSourceType
  source_meta?: SpeakingSrsSourceMeta | null
  recommended_exercise_id?: string | null
}

export interface SpeakingPhonemeError {
  phoneme: string
  mastery_score: number
  status: string
  top_substitution?: string
  speaking_error_count: number
  last_practiced_at?: string
}

export interface SpeakingGrammarError {
  attempt_id?: string
  turn_number?: number
  error_category: string
  original_phrase: string
  corrected_phrase: string
  rule_violated_vi: string
  exercise_id?: string
  exercise_title?: string
  occurred_at: string
  source_type?: SpeakingSrsSourceType
  source_meta?: SpeakingSrsSourceMeta | null
  recommended_exercise_id?: string | null
  context_id?: string
  grammar_knowledge_id?: string
}

export interface SpeakingContextImprovement {
  context_id: string
  context_name: string
  attempts: number
  avg_score: number
  last_practiced_at?: string
}

export interface SpeakingMistakesResponse {
  learning_issues?: SpeakingLearningIssue[]
  summary: {
    total_due_today: number
    total_scheduled: number
    total_mispronounced_words: number
    total_phoneme_errors: number
    total_grammar_errors: number
    overall_speaking_score: number
  }
  due_exercises: SpeakingSrsDueExercise[]
  all_scheduled_exercises: SpeakingSrsDueExercise[]
  mispronounced_words: SpeakingMispronouncedWord[]
  phoneme_errors: SpeakingPhonemeError[]
  grammar_errors: SpeakingGrammarError[]
  context_improvements: SpeakingContextImprovement[]
  radar_skills?: {
    pronunciation: number
    fluency: number
    grammar: number
    vocabulary: number
    task_achievement: number
    naturalness: number
  }
}
