// Định nghĩa kiểu dữ liệu TypeScript cho tiến độ học tập và phân tích năng lực học viên.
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
  xp: number
  level: string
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
