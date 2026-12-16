// Định nghĩa kiểu dữ liệu TypeScript cho tiến độ học tập và phân tích năng lực học viên.

// ============================================================================
// SKILLS ANALYTICS TYPES
// ============================================================================

export type TimePeriod = 'today' | '7d' | '30d' | '90d' | 'all'
export type SkillType = 'grammar' | 'reading' | 'listening' | 'speaking' | 'writing' | 'pronunciation'
export type EvidenceLevel = 'LOW' | 'MEDIUM' | 'HIGH'
export type TrendDirection = 'IMPROVING' | 'STABLE' | 'DECLINING' | 'INSUFFICIENT_DATA'

export interface EvidenceWeight {
  total_attempts: number
  total_questions: number
  level: EvidenceLevel
  confidence_percent: number
  attempts_7d: number
  attempts_30d: number
  questions_7d: number
  questions_30d: number
}

export interface SkillStats {
  dictation_words?: number
  graded_attempts?: number
  skill: SkillType
  accuracy: number
  total_attempts: number
  total_questions: number
  evidence: EvidenceWeight
  trend: TrendDirection
  trend_score: number
  last_practiced_at?: string
  by_dimension?: Record<string, {
    accuracy: number
    correct: number
    total: number
    name?: string
  }>
  by_context?: Record<string, {
    accuracy: number
    correct: number
    total: number
    context_name?: string
    cefr_level?: string
  }>
}

export interface WeaknessAnalysis {
  skill: SkillType
  dimension_id: string
  dimension_name: string
  topic_name?: string
  weakness_type?: string
  target_id?: string
  accuracy: number
  accuracy_rate?: number
  attempts: number
  total_attempts?: number
  questions: number
  evidence_level: EvidenceLevel
  trend: TrendDirection
  trend_score: number
  weakness_score: number
  is_rubric?: boolean
  is_dictation?: boolean
  root_cause?: string
  recommended_actions: string[]
  grammar_knowledge?: {
    code: string
    name_vi: string
    name_en: string
    category: string
    cefr_level: string
    structure_pattern?: string
  }
}

export interface SkillsSummary {
  period: TimePeriod
  skills: Record<SkillType, SkillStats>
}

// ============================================================================
// PRACTICE DASHBOARD TYPES
// ============================================================================

export interface SparklineDetail {
  skill: SkillType
  topic?: string
  context?: string
  question_id: string
  is_correct: boolean
  cefr_level?: string
  timestamp: string
}

export interface RollingPerformance {
  recent_accuracy: number
  lifetime_accuracy: number
  momentum_delta: number
  momentum_status: 'ACCELERATING' | 'DECLINING' | 'STABLE'
  recent_scores_sparkline: number[]
  sparkline_details: SparklineDetail[]
  questions_in_window: number
}

export interface DayActivity {
  date: string
  questions_count: number
  questions_attempted?: number
  attempts?: number
  exercises_count?: number
  correct_count: number
  questions_correct?: number
  correct?: number
  accuracy: number
  time_spent_minutes?: number
  time_spent_seconds?: number
  time_spent_formatted?: string
  skills_practiced: SkillType[]
}

export interface ContextPerformanceItem {
  context_id: string
  context_name: string
  total_questions: number
  correct_count: number
  accuracy: number
  domains?: string[]
}

export interface GrammarByContextEntry {
  context_name: string
  grammar_topics?: string[]
  total: number
  correct: number
  accuracy: number
}

export interface ActivityOverview {
  this_week_questions: number
  this_week_time_formatted: string
  this_week_exercises: number
  this_week_accuracy: number
}

export interface AdvancedInsights {
  confidence_accuracy?: {
    high_confidence: { attempts: number; accuracy: number }
    medium_confidence: { attempts: number; accuracy: number }
    low_confidence: { attempts: number; accuracy: number }
    blind_spots_count: number
  }
  hint_analysis?: {
    total_with_hints: number
    accuracy_with_hints: number
    total_without_hints: number
    accuracy_without_hints: number
    hint_dependency_pct: number
  }
  behavioral_metrics?: {
    writing?: {
      words_per_minute: number
      avg_word_count: number
      avg_writing_time_minutes: number
    }
    speaking?: {
      avg_speaking_time_seconds: number
    }
    listening?: {
      avg_replays: number
      avg_time_seconds: number
    }
  }
}

export interface PracticeDashboardData {
  growth_analytics: {
    rolling_performance: RollingPerformance
    time_growth: {
      this_week_total: number
      study_velocity: number
      overall_delta_accuracy: number
      daily_breakdown_7d: DayActivity[]
      daily_breakdown_30d?: DayActivity[]
    }
    activity_overview: ActivityOverview
    advanced_insights?: AdvancedInsights
    context_performance?: ContextPerformanceItem[]
  }
  analytics?: {
    weaknesses?: WeaknessAnalysis[]
    grammar_context?: {
      by_context?: Record<string, GrammarByContextEntry>
    }
  }
  top_weaknesses: WeaknessAnalysis[]
  recent_history: Array<{
    id: string
    skill: SkillType
    topic?: string
    score: number
    timestamp: string
  }>
}

// ============================================================================
// VOCABULARY INTELLIGENCE TYPES
// ============================================================================

export interface MemoryStrengthTier {
  count: number
  percentage: number
}

export interface VocabularyDashboardData {
  period_summary?: { attempts: number; tested: number; correct: number; accuracy: number | null }
  activity_period?: Array<{ date: string; reviews_count: number; accuracy: number | null }>
  summary: {
    total_words: number
    net_retained_words: number
    mastered_count: number
    learning_count: number
    retention_rate_30d: number | null
    net_mastered_growth_30d: number
    active_weak_count: number
    recovered_weak_count: number
    due_today_count: number
  }
  memory_strength: {
    deep_memory: MemoryStrengthTier
    stable: MemoryStrengthTier
    learning: MemoryStrengthTier
    fragile: MemoryStrengthTier
  }
  cefr_breakdown: Record<string, {
    total: number
    mastered: number
    learning: number
  }>
  activity_30d: Array<{
    date: string
    reviews_count: number
    accuracy: number | null
  }>
  top_weak_words: Array<{
    lexical_item_id: string
    word: string
    ipa?: string
    part_of_speech?: string
    meaning_vi?: string
    wrong_count: number
    consecutive_correct: number
  }>
}

// ============================================================================
// EXISTING TYPES
// ============================================================================

export interface UserCourseProgressItem {
  id: string
  user_id: string
  course_id: string
  enrolled_at?: string
  completed_lessons_count: number
  total_lessons_count: number
  completed_modules_count: number
  total_modules_count: number
  progress_percentage: number
  status: string
  total_score_growth?: number
  total_growth_percentage?: number
  last_accessed_at?: string
  growth_chart_data?: Array<{ stage: string; score: number; timestamp?: string }>
}

export interface TestAttemptItem {
  teacher_review?: import('@/features/progress/types/teacher-review').TeacherReviewSummary | null
  total_time_seconds?: number
  attempt_id: string
  test_type: string
  course_id: string
  module_id?: string
  order_index?: number
  score: number
  correct_count: number
  total_questions: number
  is_passed: boolean
  submitted_at: string
}

export interface ProgressMetrics {
  totalCourses: number
  completedCourses: number
  avgProgress: number
  totalLessons: number
  totalAttemptsCount: number
  passRate: number
  currentScore: number
  targetScore: number
  scoreProgressPercent: number
  streak: number
}

export interface VocabStatsSummary {
  learned_words: number
  review_due: number
  total_cards: number
}

export interface GrowthChartData {
  course_id: string
  growth_chart_data: Array<{ stage: string; score: number; timestamp?: string }>
}
