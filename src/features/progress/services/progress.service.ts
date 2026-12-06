// Service xử lý các API tiến độ học tập và bài thi của người dùng trên mobile.
import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import type {
  UserCourseProgressItem,
  TestAttemptItem,
  GrowthChartData,
  SkillsSummary,
  PracticeDashboardData,
  VocabularyDashboardData,
  WeaknessAnalysis,
  TimePeriod,
} from '@/features/progress/types/progress.types'

export const progressService = {
  async getMyCoursesProgress(): Promise<UserCourseProgressItem[]> {
    try {
      const res = await api.get<UserCourseProgressItem[]>(API_CONFIG.ENDPOINTS.PROGRESS.COURSES)
      return Array.isArray(res) ? res : []
    } catch {
      return []
    }
  },

  async getCourseProgressDetail(courseId: string): Promise<{
    course_progress: UserCourseProgressItem | null
    modules_progress: Array<Record<string, unknown>>
    completed_lesson_ids: string[]
  } | null> {
    try {
      return await api.get(API_CONFIG.ENDPOINTS.PROGRESS.COURSE_DETAIL(courseId))
    } catch {
      return null
    }
  },

  async getGrowthChart(courseId: string): Promise<GrowthChartData | null> {
    try {
      return await api.get(API_CONFIG.ENDPOINTS.PROGRESS.GROWTH_CHART(courseId))
    } catch {
      return null
    }
  },

  async getMyTestAttempts(): Promise<TestAttemptItem[]> {
    try {
      const res = await api.get<TestAttemptItem[]>(API_CONFIG.ENDPOINTS.PROGRESS.TEST_ATTEMPTS)
      return Array.isArray(res) ? res : []
    } catch {
      return []
    }
  },

  // ============================================================================
  // SKILLS ANALYTICS METHODS
  // ============================================================================

  /**
   * Lấy tóm tắt phân tích kỹ năng theo khoảng thời gian
   * @param userId - ID người dùng
   * @param period - Khoảng thời gian: 7d, 30d, 90d, all
   */
  async getSkillsSummary(userId: string, period: TimePeriod = '7d'): Promise<SkillsSummary | null> {
    try {
      return await api.get(API_CONFIG.ENDPOINTS.PRACTICE.SKILLS_SUMMARY(userId), { period })
    } catch {
      return null
    }
  },

  /**
   * Lấy dashboard practice chi tiết bao gồm rolling performance, growth velocity, activity
   * @param userId - ID người dùng
   * @param period - Khoảng thời gian: 7d, 30d, 90d, all
   */
  async getPracticeDashboard(userId: string, period?: string): Promise<PracticeDashboardData | null> {
    try {
      return await api.get(API_CONFIG.ENDPOINTS.PRACTICE.PRACTICE_DASHBOARD(userId, period))
    } catch {
      return null
    }
  },

  /**
   * Lấy danh sách tất cả điểm yếu của người dùng
   * @param userId - ID người dùng
   * @param limit - Số lượng giới hạn
   * @param period - Khoảng thời gian: today, 7d, 30d, 90d, all
   */
  async getAllWeaknesses(
    userId: string,
    limit: number = 10,
    period: TimePeriod = '7d',
  ): Promise<WeaknessAnalysis[]> {
    try {
      return await api.get(API_CONFIG.ENDPOINTS.PRACTICE.SKILLS_WEAKNESSES(userId), { limit, period })
    } catch {
      return []
    }
  },

  /**
   * Lấy thống kê practice theo ngày
   * @param userId - ID người dùng
   * @param period - Khoảng thời gian: 7d, 30d, 90d
   */
  async getPracticeDailyStats(userId: string, period: TimePeriod = '7d'): Promise<{
    daily_breakdown: Array<{
      date: string
      questions_count: number
      correct_count: number
      accuracy: number
    }>
  } | null> {
    try {
      return await api.get(API_CONFIG.ENDPOINTS.PRACTICE.PRACTICE_DAILY(userId), { period })
    } catch {
      return null
    }
  },

  // ============================================================================
  // VOCABULARY INTELLIGENCE METHODS
  // ============================================================================

  /**
   * Lấy vocabulary intelligence dashboard
   * @param userId - ID người dùng
   */
  async getVocabularyDashboard(_userId: string, period: TimePeriod = '30d'): Promise<VocabularyDashboardData | null> {
    try {
      return await api.get(API_CONFIG.ENDPOINTS.VOCABULARY.VOCAB_DASHBOARD(_userId), { period })
    } catch {
      return null
    }
  },
}
