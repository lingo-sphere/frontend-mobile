import { resolvePracticeDifficulty } from '@/features/practice/lib/practice.difficulty'
import { tUi } from '@/i18n/ui.text'
/**
 * @file writing-practice.ts
 * @description Định nghĩa kiểu dữ liệu TypeScript & helpers cho hệ thống Luyện Viết (Writing Practice) trên Mobile
 */

export type WritingLevel = 'BASIC' | 'INTERMEDIATE' | 'ADVANCED'

export type ExerciseType =
  | 'DESCRIBE_PICTURE'
  | 'WRITE_EMAIL'
  | 'EXPRESS_OPINION'
  | 'SENTENCE_ARRANGEMENT'
  | 'PARAPHRASING'
  | 'KEYWORD_WRITING'
  | 'TOPIC_WRITING'
  | 'DIARY'

export type DifficultyLevel = 'EASY' | 'MEDIUM' | 'HARD'

export type SubmissionStatus = 'IN_PROGRESS' | 'COMPLETED' | 'EXPIRED'

// Chế độ thời gian cho luyện viết
export type TimeMode = 'fast' | 'normal' | 'slow'

export interface TimeModeConfig {
  mode: TimeMode
  label: string
  labelVi: string
  description: string
  descriptionVi: string
  seconds: number
}

// Cấu hình thời gian theo exercise type (tính theo giây)
export const WRITING_TIME_CONFIGS: Record<
  ExerciseType,
  { fast: number; normal: number; slow: number }
> = {
  DESCRIBE_PICTURE: { fast: 5 * 60, normal: 8 * 60, slow: 12 * 60 }, // 5/8/12 phút
  WRITE_EMAIL: { fast: 7 * 60, normal: 10 * 60, slow: 15 * 60 }, // 7/10/15 phút
  EXPRESS_OPINION: { fast: 12 * 60, normal: 15 * 60, slow: 20 * 60 }, // 12/15/20 phút
  SENTENCE_ARRANGEMENT: { fast: 5 * 60, normal: 8 * 60, slow: 10 * 60 },
  PARAPHRASING: { fast: 5 * 60, normal: 8 * 60, slow: 12 * 60 },
  KEYWORD_WRITING: { fast: 8 * 60, normal: 10 * 60, slow: 15 * 60 },
  TOPIC_WRITING: { fast: 12 * 60, normal: 15 * 60, slow: 20 * 60 },
  DIARY: { fast: 10 * 60, normal: 15 * 60, slow: 20 * 60 },
}

export const TIME_MODE_OPTIONS: TimeModeConfig[] = [
  {
    mode: 'fast',
    label: 'Nhanh',
    labelVi: 'Nhanh',
    get description() { return tUi('Luyện tốc độ phản xạ') },
    descriptionVi: 'Luyện tốc độ phản xạ',
    seconds: 0,
  },
  {
    mode: 'normal',
    get label() { return tUi('Bình thường') },
    labelVi: 'Bình thường',
    get description() { return tUi('Thời gian thi tiêu chuẩn') },
    descriptionVi: 'Thời gian thi tiêu chuẩn',
    seconds: 0,
  },
  {
    mode: 'slow',
    get label() { return tUi('Chậm') },
    labelVi: 'Chậm',
    get description() { return tUi('Tập trung trau chuốt câu từ') },
    descriptionVi: 'Tập trung trau chuốt câu từ',
    seconds: 0,
  },
]

export interface WritingRubric {
  task_achievement?: {
    weight?: number
    max_score?: number
    criteria?: string[]
  }
  coherence?: {
    weight?: number
    max_score?: number
    criteria?: string[]
  }
  lexical_resource?: {
    weight?: number
    max_score?: number
    criteria?: string[]
  }
  grammatical_accuracy?: {
    weight?: number
    max_score?: number
    criteria?: string[]
  }
}

export interface WritingDraft {
  content: string
  word_count: number
  timestamp: string
  version_number: number
}

export interface ScaffoldBlock {
  key: string
  title: string
  title_vi?: string
  prompt: string
  prompt_vi?: string
  guiding_questions?: string[]
  sentence_starters?: string[]
  target_words?: string[]
  min_words?: number
}

export interface ScaffoldTemplate {
  template_type: string
  title: string
  title_vi?: string
  instruction?: string
  instruction_vi?: string
  blocks: ScaffoldBlock[]
}

export interface WritingExercise {
  grading_standard?: 'PRACTICAL' | 'TOEIC'
  task_requirements?: string[]
  source_text?: string
  context_id?: string
  revision?: number
  id: string
  code?: string
  title: string
  title_vi?: string
  description?: string
  description_vi?: string
  domain: 'WRITING'
  toeic_part?: number
  exercise_type: ExerciseType
  writing_level: WritingLevel

  prompt?: string
  prompt_en?: string
  prompt_vi?: string
  instructions?: string

  prompt_image_id?: string
  media_id?: string
  reference_media_id?: string
  directions?: string[]
  directions_vi?: string[]
  incoming_email?: {
    from?: string
    to?: string
    subject?: string
    date?: string
    body?: string
  }
  background_context?: string
  background_context_vi?: string
  guiding_questions?: string[]
  guiding_questions_vi?: string[]

  target_lexical_item_ids?: string[]
  target_grammar_point_ids?: string[]
  grammar_knowledge_id?: string
  target_grammar_knowledge_ids?: string[]

  expected_answer?: string
  alternative_answers?: string[]

  keywords?: string[]
  optional_keywords?: string[]

  rubric?: WritingRubric
  ai_hints?: string[]

  min_words?: number
  max_words?: number

  topic_id?: string
  topic_name?: string
  difficulty_level?: DifficultyLevel
  cefr_level?: string
  estimated_minutes?: number

  total_attempts?: number
  avg_score?: number

  status: 'DRAFT' | 'REVIEW' | 'PUBLISHED' | 'ARCHIVED'
  created_at: string
  updated_at: string
}

export interface ScoreDetail {
  score: number
  max_score: number
  weight?: number
}

export interface GrammarError {
  type:
    'GRAMMAR' | 'SPELLING' | 'PUNCTUATION' | 'VOCABULARY' | 'STYLE' | 'FORMAT'
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'MINOR' | 'MODERATE' | 'MAJOR'
  position?: {
    start: number
    end: number
  }
  original: string
  correction: string
  explanation: string
  grammar_point_id?: string
}

export interface VocabularyAnalysis {
  keywords_used?: {
    word: string
    is_correct: boolean
    context?: string
  }[]
  keywords_missing?: string[]
  advanced_vocabulary?: string[]
  inappropriate_words?: {
    word: string
    suggestion: string
  }[]
  collocation_issues?: {
    phrase: string
    suggestion: string
  }[]
}

export interface GrammarAnalysis {
  correct_structures?: string[]
  incorrect_structures?: {
    original: string
    correction: string
    grammar_point_id?: string
  }[]
  suggested_improvements?: string[]
}

export interface SentenceAnalysis {
  sentence_count?: number
  avg_sentence_length?: number
  complex_sentences?: number
  simple_sentences?: number
  sentence_variety_score?: number
}

export interface ParaphraseAnalysis {
  is_meaning_preserved?: boolean
  similarity_score?: number
  key_differences?: string[]
  suggested_paraphrases?: string[]
}

export interface WritingCapReason {
  cap: number
  code: string
  detail: string
}

export interface AIEvaluation {
  task_assessment?: { outcome: 'ON_TASK' | 'PARTIAL' | 'OFF_TOPIC' | 'UNGRADABLE' | 'UNCERTAIN'; reason: string }
  score_policy?: {
    version?: string
    pre_policy_score: number
    balanced_score?: number
    final_score: number
    applied_cap: number | null
    scaling_mode?: 'NONE' | 'HARD_ZERO' | 'SMOOTH_BELOW_CAP'
    smooth_floor?: number
    reason_code?: string
    cap_reasons?: WritingCapReason[]
  }
  criteria_bands?: Record<string, string | null>
  score_reason?: string
  criteria_feedback?: Record<string, { comment: string; evidence: string[] }>
  rubric_snapshot?: {
    standard?: string
    max_score?: number
    bands: string[]
    weights?: Record<string, number>
    version?: string
    rubric_policy?: string
  }
  feedback_metadata_status?: 'VALID' | 'SANITIZED'
  feedback_metadata_issues?: string[]
  overall_feedback: string
  overall_strengths?: string
  overall_weaknesses?: string
  strengths?: string[]
  weaknesses?: string[]
  recommended_level?: string
  estimated_cefr?: string
  grammar_feedback?: string
  vocabulary_feedback?: string

  scores?: {
    task_achievement?: ScoreDetail
    coherence?: ScoreDetail
    lexical_resource?: ScoreDetail
    grammatical_accuracy?: ScoreDetail
    overall?: ScoreDetail
  }

  criteria_scores?: {
    task_achievement?: number | null
    grammatical_accuracy?: number | null
    lexical_resource?: number | null
    coherence?: number | null
    naturalness?: number | null
    register?: number | null
  }

  scaffold_template?: ScaffoldTemplate
  naturalness_feedback?: string
  register_feedback?: string
  task_achievement_feedback?: string
  coherence_feedback?: string
  lexical_resource_feedback?: string
  grammatical_accuracy_feedback?: string

  errors: GrammarError[]

  vocabulary_analysis?: VocabularyAnalysis
  grammar_analysis?: GrammarAnalysis
  sentence_analysis?: SentenceAnalysis
  suggested_version?: string
  improvement_tips?: string[]
  alternative_phrases?: string[]
  paraphrase_analysis?: ParaphraseAnalysis

  ai_model?: string
  processing_time_ms?: number
}

export interface WritingSubmission {
  teacher_review?: import('@/features/progress/types/teacher-review').TeacherReviewSummary | null
  task_snapshot?: { title?: string }
  grading_standard?: 'PRACTICAL' | 'TOEIC'
  grading_version?: string
  raw_score?: number
  max_score?: number
  writing_srs_version?: number
  writing_srs_summary?: Array<{
    key: string
    outcome: string
    credited: boolean
    reason: string
  }>
  id: string
  user_id: string
  exercise_id: string
  session_id?: string
  parent_submission_id?: string

  content: string
  word_count: number
  version_number: number
  drafts?: WritingDraft[]
  is_draft?: boolean
  scaffold_blocks?: Array<{ block_id: string; title: string; content: string }>

  overall_score?: number
  task_achievement_score?: number | null
  coherence_score?: number | null
  lexical_resource_score?: number | null
  grammatical_accuracy_score?: number | null
  naturalness_score?: number | null
  register_score?: number | null

  keywords_included?: string[]
  keywords_missing?: string[]
  keyword_score?: number

  writing_time_seconds?: number
  time_score?: number
  estimated_cefr?: string

  domain: 'WRITING'
  status: SubmissionStatus
  submitted_at?: string
  created_at: string

  ai_evaluation?: AIEvaluation
  exercise?: WritingExercise
}

export interface SubmissionComparison {
  has_comparison: boolean
  message?: string
  v1?: WritingSubmission
  v2?: WritingSubmission
  delta?: {
    overall_score?: number
    task_achievement_score?: number | null
    grammatical_accuracy_score?: number | null
    lexical_resource_score?: number | null
    coherence_score?: number | null
    naturalness_score?: number | null
    register_score?: number | null
    word_count?: number
  }
  summary?: string
}

export interface WritingStats {
  total_submissions: number
  average_score: number | null
  total_words_written: number
  average_grammar_accuracy: number | null
  average_vocabulary_usage: number | null
  average_writing_time_minutes: number
  score_breakdown: {
    task_achievement: number | null
    coherence: number | null
    vocabulary: number | null
    grammar: number | null
    naturalness: number | null
    register: number | null
  }
}

export type WritingSkillType =
  | 'task_achievement'
  | 'coherence'
  | 'lexical_resource'
  | 'grammatical_accuracy'
  | 'naturalness'
  | 'register'

export type RecommendationReason =
  | 'weakest_skill'
  | 'weakest_context'
  | 'same_skill_context'
  | 'diversify_skill'
  | 'diversify_context'
  | 'skill_improvement'
  | 'new_user'

export const REASON_LABELS: Record<
  RecommendationReason,
  { vi: string; en: string }
> = {
  weakest_skill: { vi: 'Luyện điểm yếu', en: 'Practice weakest skill' },
  weakest_context: { vi: 'Cải thiện ngữ cảnh', en: 'Improve weak context' },
  same_skill_context: { vi: 'Rèn luyện chuyên sâu', en: 'Deep practice' },
  diversify_skill: { vi: 'Đa dạng kỹ năng', en: 'Skill diversity' },
  diversify_context: { vi: 'Mở rộng ngữ cảnh', en: 'New context' },
  skill_improvement: { vi: 'Nâng cao kỹ năng', en: 'Skill improvement' },
  new_user: { vi: 'Bắt đầu luyện tập', en: 'Get started' },
}

export const SKILL_LABELS: Record<
  WritingSkillType,
  { vi: string; en: string }
> = {
  task_achievement: { vi: 'Hoàn thành nhiệm vụ', en: 'Task Achievement' },
  coherence: { vi: 'Mạch lạc & Liên kết', en: 'Coherence' },
  lexical_resource: { vi: 'Vốn từ vựng', en: 'Vocabulary' },
  grammatical_accuracy: { vi: 'Ngữ pháp chính xác', en: 'Grammar' },
  naturalness: { vi: 'Độ tự nhiên', en: 'Naturalness' },
  register: { vi: 'Phong cách & Ngữ vực', en: 'Register' },
}

export interface WritingRecommendation {
  exercise_id: string
  title: string
  title_vi?: string
  exercise_type: string
  context_id?: string
  context_name?: string
  cefr_level: string
  difficulty_level?: string
  prompt_text?: string
  min_words?: number
  max_words?: number

  reason: RecommendationReason
  target_skill?: WritingSkillType
  confidence_score: number
  expected_score?: number
  user_attempts: number
  user_best_score?: number
}

export interface WritingRecommendationAnalysis {
  sub_scores: {
    task_achievement: number
    coherence: number
    lexical_resource: number
    grammatical_accuracy: number
    naturalness: number
    register: number
    overall: number
    weakest_skill: WritingSkillType
  }
  context_performance: Array<{
    context_id: string
    context_name?: string
    submission_count: number
    avg_score: number
  }>
  practiced_contexts: number
  practiced_types: string[]
  estimated_cefr?: string
  total_submissions: number
}

export interface WritingRecommendationResponse {
  recommendations: WritingRecommendation[]
  analysis?: WritingRecommendationAnalysis
  total_available: number
}

export interface WritingProgress {
  grammar: number
  vocabulary: number
  coherence: number
  weakest_area: WritingSkillType
  weakest_context?: string
  recommendations: WritingRecommendation[]
}

export interface ContinueWriting {
  submission_id: string
  exercise_id: string
  exercise_title: string
  exercise_type: ExerciseType
  writing_level: WritingLevel
  progress_percent: number
  last_saved_at: string
  version_number: number
  content: string
  word_count: number
}

export interface SubmitWritingSubmissionPayload {
  request_id?: string
  review_session_id?: string
  exercise_id: string
  session_id?: string
  parent_submission_id?: string
  version_number?: number
  scaffold_blocks?: Array<{ block_id: string; title: string; content: string }>
  user_content: string
  time_spent_seconds: number
}

// ---------------------------------------------------------------------------
// HELPER FUNCTIONS & MAPPERS
// ---------------------------------------------------------------------------

export function toWritingLevel(
  val?: string,
  difficulty?: string,
  cefr?: string,
): WritingLevel {
  const valid: WritingLevel[] = ['BASIC', 'INTERMEDIATE', 'ADVANCED']
  if (val && (valid as string[]).includes(val)) {
    return val as WritingLevel
  }
  if (difficulty === 'EASY' || cefr === 'A2') return 'BASIC'
  if (difficulty === 'HARD' || cefr === 'B2' || cefr === 'C1') return 'ADVANCED'
  return 'INTERMEDIATE'
}

export function toDifficultyLevel(val?: string): DifficultyLevel {
  const valid: DifficultyLevel[] = ['EASY', 'MEDIUM', 'HARD']
  if (val && (valid as string[]).includes(val)) {
    return val as DifficultyLevel
  }
  return 'MEDIUM'
}

export function toExerciseType(val?: string): ExerciseType {
  const valid: ExerciseType[] = [
    'DESCRIBE_PICTURE',
    'WRITE_EMAIL',
    'EXPRESS_OPINION',
    'SENTENCE_ARRANGEMENT',
    'PARAPHRASING',
    'KEYWORD_WRITING',
    'TOPIC_WRITING',
    'DIARY',
  ]
  if (val && (valid as string[]).includes(val)) {
    return val as ExerciseType
  }
  return 'DESCRIBE_PICTURE'
}

export function formatWritingTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs
    .toString()
    .padStart(2, '0')}`
}

export function mapBackendToWritingExercise(item: any): WritingExercise {
  return {
    grading_standard: item.grading_standard || 'PRACTICAL',
    task_requirements: item.task_requirements || [],
    source_text: item.source_text || item.incoming_email?.body || '',
    context_id: item.context_id,
    grammar_knowledge_id: item.grammar_knowledge_id,
    target_grammar_knowledge_ids: Array.isArray(item.target_grammar_knowledge_ids)
      ? item.target_grammar_knowledge_ids
      : [],
    revision: item.revision || 0,
    id: item._id || item.id,
    code: item.code,
    title: item.title,
    title_vi: item.title_vi || item.title,
    description: item.description || '',
    description_vi: item.description_vi || item.description || '',
    domain: 'WRITING',
    exercise_type: toExerciseType(item.exercise_type),
    writing_level: toWritingLevel(
      item.writing_level,
      item.difficulty_level,
      item.cefr_level,
    ),
    toeic_part:
      item.toeic_part ||
      (item.exercise_type === 'DESCRIBE_PICTURE'
        ? 1
        : item.exercise_type === 'WRITE_EMAIL'
          ? 2
          : 3),
    prompt_en: item.prompt_en || item.prompt_text || item.title,
    prompt_vi: item.prompt_vi || item.prompt_text_vi || item.title_vi,
    instructions:
      item.instruction_vi ||
      item.instruction_en ||
      item.instructions ||
      item.description,
    prompt_image_id:
      item.prompt_image_id || item.image_media_id || item.media_id,
    media_id: item.media_id || item.prompt_image_id,
    reference_media_id: item.reference_media_id,
    directions: item.directions || [],
    directions_vi: item.directions_vi || [],
    incoming_email:
      item.incoming_email ||
      (item.source_text ? { body: item.source_text } : undefined),
    background_context: item.background_context,
    background_context_vi: item.background_context_vi,
    guiding_questions: item.guiding_questions || [],
    guiding_questions_vi: item.guiding_questions_vi || [],
    keywords: item.keywords || [],
    min_words: item.min_words ?? 0,
    max_words: item.max_words ?? 0,
    difficulty_level: resolvePracticeDifficulty(
      item.difficulty_level,
      item.writing_level,
      item.cefr_level,
    ),
    estimated_minutes: item.estimated_minutes ?? 10,
    cefr_level: item.cefr_level || 'B1',
    total_attempts:
      typeof item.total_attempts === 'number' ? item.total_attempts : 0,
    avg_score: typeof item.avg_score === 'number' ? item.avg_score : undefined,
    status: 'PUBLISHED',
    created_at: item.created_at || new Date().toISOString(),
    updated_at: item.updated_at || new Date().toISOString(),
  }
}

export function mapBackendToSubmission(sub: any): WritingSubmission {
  const aiEval = sub.ai_evaluation || {}
  return {
    teacher_review: sub.teacher_review,
    grading_standard: sub.grading_standard,
    grading_version: sub.grading_version,
    raw_score: sub.raw_score,
    max_score: sub.max_score,
    writing_srs_version: sub.writing_srs_version,
    writing_srs_summary: sub.writing_srs_summary,
    id: sub._id || sub.id,
    user_id: sub.user_id,
    exercise_id:
      typeof sub.exercise_id === 'object'
        ? sub.exercise_id?._id
        : sub.exercise_id,
    content: sub.content || '',
    task_snapshot: sub.task_snapshot,
    word_count: sub.word_count || 0,
    version_number: sub.version_number || 1,
    drafts: [],
    is_draft: sub.is_draft || false,
    overall_score: sub.overall_score,
    estimated_cefr: sub.estimated_cefr || aiEval.estimated_cefr,
    task_achievement_score: sub.task_achievement_score,
    coherence_score: sub.coherence_score,
    lexical_resource_score: sub.lexical_resource_score,
    grammatical_accuracy_score: sub.grammatical_accuracy_score,
    naturalness_score: sub.naturalness_score,
    register_score: sub.register_score,
    parent_submission_id: sub.parent_submission_id,
    scaffold_blocks: sub.scaffold_blocks || [],
    writing_time_seconds:
      sub.time_spent_seconds || sub.writing_time_seconds || 0,
    domain: 'WRITING',
    status: sub.status || 'COMPLETED',
    submitted_at: sub.submitted_at || sub.completed_at || sub.created_at,
    created_at: sub.created_at,
    exercise: sub.exercise
      ? mapBackendToWritingExercise(sub.exercise)
      : sub.exercise_id && typeof sub.exercise_id === 'object'
        ? mapBackendToWritingExercise(sub.exercise_id)
        : undefined,
    ai_evaluation: {
      ...aiEval,
      overall_feedback:
        aiEval.detailed_feedback || aiEval.overall_feedback || '',
      errors: (aiEval.grammar_errors || []).map((err: any) => ({
        type: err.category || err.type || 'GRAMMAR',
        original: err.original || '',
        correction: err.corrected || err.correction || '',
        explanation: err.explanation || '',
        severity: err.severity || 'MEDIUM',
      })),
      suggested_version:
        aiEval.improved_version || aiEval.suggested_version || sub.content,
      improvement_tips: aiEval.actionable_tips || aiEval.improvement_tips || [],
    },
  }
}

/** A write must never become COMPLETED locally when the server failed or returned an incomplete envelope. */
export function completedWritingSubmission(raw: unknown): WritingSubmission {
  const row = raw as Record<string, any> | null
  if (
    !row ||
    typeof row !== 'object' ||
    !/^[a-f\d]{24}$/i.test(row._id || row.id || '') ||
    row.status !== 'COMPLETED' ||
    typeof row.overall_score !== 'number' ||
    !Number.isFinite(row.overall_score) ||
    row.overall_score < 0 ||
    row.overall_score > 100 ||
    !['writing-v2', 'writing-v3', 'writing-v4'].includes(row.grading_version) ||
    !['TOEIC', 'PRACTICAL'].includes(row.grading_standard) ||
    !Number.isInteger(row.raw_score) ||
    row.raw_score < 0 ||
    (row.grading_standard === 'PRACTICAL'
      ? row.max_score !== 100
      : ![3, 4, 5].includes(row.max_score)) ||
    row.raw_score > row.max_score ||
    !row.ai_evaluation ||
    typeof row.ai_evaluation !== 'object'
  )
    throw new Error(
      tUi('Kết quả chấm chưa hợp lệ. Nội dung được giữ lại; hãy thử lại.'),
    )
  return mapBackendToSubmission(row)
}
