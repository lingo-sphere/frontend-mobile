/**
 * @file speaking.ts
 * @description Định nghĩa kiểu dữ liệu TypeScript cho hệ thống Speaking trên Mobile
 */

export type SpeakingExerciseType =
  | 'READ_ALOUD'
  | 'DESCRIBE_PICTURE'
  | 'SHORT_DIALOGUE'
  | 'ANSWER_QUESTION'
  | 'OPINION_RESPONSE'
  | 'TOPIC'
  | 'RESPOND_SITUATION'
  | 'PRONUNCIATION'
  | 'SHADOWING'

import type { BackendSpeakingExercise } from '@/features/practice/schemas/practice.schema'
export type { BackendSpeakingExercise }

export type DifficultyLevel = 'EASY' | 'MEDIUM' | 'HARD'
export type SpeakingStatus = 'IN_PROGRESS' | 'COMPLETED' | 'EXPIRED'

export interface DialogueTurn {
  turn_number: number
  speaker: 'AI' | 'USER'
  speaker_name: string
  prompt_audio_id?: string
  text_en: string
  text_vi?: string
  user_guidance?: {
    goal_vi: string
    turn_goal_vi?: string
    suggested_phrases?: string[]
    expected_keywords?: string[]
  }
}

export interface DialogueScenario {
  setting: string
  setting_vi?: string
  user_role: string
  ai_role: string
  overall_goals_vi?: string[]
  turns: DialogueTurn[]
}

export interface DialogueTurnAttemptResult {
  turn_number: number
  user_transcription?: string
  recording_media_id?: string
  recording_storage_key?: string
  audio_url?: string
  response_latency_seconds?: number
  speaking_duration_seconds?: number
  silence_duration_seconds?: number
  goal_accomplished?: 'YES' | 'PARTIAL' | 'NO'
  pronunciation_score?: number
  accuracy_score?: number
  turn_fluency_score?: number
  turn_grammar_feedback?: string
  better_alternative?: string
  feedback?: string
  audio_data?: string
  mime_type?: string
}

export interface TieredTimeLimit {
  preparation_time_seconds: number
  response_time_seconds: number
  show_hints?: boolean
  max_record_attempts?: number
}

export interface SpeakingTimeConfiguration {
  easy?: TieredTimeLimit
  medium?: TieredTimeLimit
  hard?: TieredTimeLimit
}

export interface SpeakingExercise {
  id: string
  _id?: string
  title: string
  title_vi?: string
  description?: string
  description_vi?: string
  domain: string
  toeic_part?: number

  exercise_type: SpeakingExerciseType
  context_path?: string[]

  prompt_text_en?: string
  prompt_text_vi?: string
  prompt_media_id?: string

  reference_media_id?: string
  reference_transcript?: string

  source_text?: string
  source_text_vi?: string

  dialogue_scenario?: DialogueScenario | null
  tiered_time_limits?: SpeakingTimeConfiguration | null

  target_lexical_item_ids?: string[]
  target_ipa_symbol_ids?: string[]
  target_grammar_point_ids?: string[]
  target_phonetics_knowledge_ids?: string[]

  expected_keywords?: string[]
  expected_structure?: string[]

  preparation_time_seconds?: number
  response_time_seconds?: number
  topic?: string
  topic_id?: string
  topic_name?: string

  difficulty_level?: DifficultyLevel
  cefr_level?: string
  estimated_minutes?: number

  total_attempts?: number
  avg_score?: number

  status?: 'DRAFT' | 'REVIEW' | 'PUBLISHED' | 'ARCHIVED' | 'ACTIVE'
  created_at?: string
  updated_at?: string
}

export interface SpeakingLearningIssue {
  attempt_id?: string
  kind: 'PRONUNCIATION' | 'GRAMMAR' | 'VOCABULARY'
  turn_number?: number
  original: string
  corrected: string
  category: string
  explanation: string
  practice: string
  source?: 'AZURE_SPEECH' | 'AI_LANGUAGE'
  offset_seconds?: number
  duration_seconds?: number
  accuracy?: number
  exercise_id?: string
  exercise_title?: string
  occurred_at?: string
  review_due_at?: string
  occurrences?: number
}

export interface SpeakingCapReason {
  code: string
  cap: number
  detail: string
}

export interface AIEvaluationResult {
  task_assessment?: { outcome: 'ON_TASK' | 'PARTIAL' | 'OFF_TOPIC' | 'UNGRADABLE' | 'UNCERTAIN'; reason: string }
  score_policy?: {
    version?: string
    pre_policy_score: number
    final_score: number
    applied_cap: number | null
    reason_code: string
    cap_reasons?: SpeakingCapReason[]
  }
  learning_issues?: SpeakingLearningIssue[]
  turn_evaluations?: Array<{
    turn_number: number
    goal_accomplished?: 'YES' | 'PARTIAL' | 'NO'
    user_transcript?: string
    better_alternative?: string
    feedback?: string
    missing_content?: string[]
    criteria_scores?: Record<string, number>
    criteria_feedback?: Record<string, { comment: string; evidence: string[] }>
  }>
  overall_feedback: string
  pronunciation_analysis?: {
    score: number
    issues: string[]
    suggestions: string[]
  }
  fluency_analysis?: {
    score: number
    issues: string[]
    suggestions: string[]
  }
  grammar_analysis?: {
    score: number
    issues: string[]
    suggestions: string[]
  }
  vocabulary_analysis?: {
    score: number
    issues: string[]
    suggestions: string[]
  }
  improvement_tips?: string[]
}

export interface SpeakingAttempt {
  teacher_review?: import('@/features/progress/types/teacher-review').TeacherReviewSummary | null
  id: string
  user_id: string
  exercise_id: string
  session_id?: string
  grading_version?: string
  raw_score?: number
  max_score?: number

  recording_media_id?: string
  recording_duration_seconds?: number
  audio_url?: string

  transcription?: string
  transcription_confidence?: number

  ai_evaluation?: AIEvaluationResult
  pronunciation_score?: number
  fluency_score?: number
  grammar_score?: number
  vocabulary_score?: number
  coherence_score?: number
  content_score?: number
  overall_score?: number

  preparation_time_seconds?: number
  speaking_time_seconds?: number
  attempt_number?: number
  is_best_attempt?: boolean
  difficulty_chosen?: DifficultyLevel
  dialogue_turns_results?: DialogueTurnAttemptResult[]
  dialogue_turns?: Array<{
    turn_number: number
    user_audio_url?: string
    user_transcript?: string
    bot_audio_url?: string
    prompt_text_en?: string
    prompt_text_vi?: string
  }>

  domain?: string
  status?: SpeakingStatus
  completed_at?: string
  created_at: string

  exercise?: SpeakingExercise
}

export interface SpeakingStats {
  total_attempts: number
  average_score: number
  average_pronunciation: number
  average_fluency: number
  average_grammar: number
  average_vocabulary: number
  average_coherence: number
  average_content: number
  total_practice_minutes: number
  best_streak: number
}

export interface SpeakingProgress {
  pronunciation: number
  fluency: number
  grammar: number
  vocabulary: number
  weakest_area: string
  recommended_exercises?: string[]
}

export interface UserSpeakingProfile {
  _id?: string
  user_id?: string
  total_attempts: number
  total_speaking_duration_seconds: number
  overall_proficiency_score: number
  estimated_speaking_cefr?: string

  radar_scores?: {
    pronunciation: number
    fluency: number
    grammar: number
    vocabulary: number
    task_achievement: number
    naturalness: number
  }

  chronic_weaknesses?: {
    top_phoneme_errors?: Array<{
      phoneme_pair: string
      error_count: number
      last_observed: string
      suggested_drill_ids?: string[]
    }>
    top_grammar_issues?: Array<{
      category: string
      error_count: number
    }>
    top_fluency_bottlenecks?: string[]
  }

  context_stats?: Record<string, {
    context_id: string
    context_name?: string
    attempts: number
    avg_score: number
    last_practiced_at?: string
  }>
  grammar_target_stats?: Record<string, {
    grammar_id: string
    grammar_name?: string
    attempts: number
    avg_score: number
    last_practiced_at?: string
  }>
  practice_efficiency?: {
    first_take_avg_score: number
    best_take_avg_score: number
    score_gain_avg: number
    total_exercises_attempted: number
    total_retries_count: number
  }

  speaking_modes_lens?: {
    controlled_avg_score: number
    controlled_attempts: number
    spontaneous_avg_score: number
    spontaneous_attempts: number
    pedagogical_interpretation_vi: string
  }

  remedial_recommendations?: Array<{
    title: string
    reason_vi: string
    target_domain: 'SPEAKING' | 'PRONUNCIATION' | 'GRAMMAR'
    exercise_type?: string
    action_type: string
  }>
}
