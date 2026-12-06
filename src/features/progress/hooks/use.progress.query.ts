// Custom hook quản lý truy vấn dữ liệu tiến độ học tập trên mobile bằng TanStack Query.
import { useQuery } from '@tanstack/react-query'
import { progressService } from '@/features/progress/services/progress.service'
import { examService } from '@/features/toeic/services/exam.service'
import { userService } from '@/features/user/services/user.service'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { progressKeys } from '@/features/progress/keys/progress.keys'
import { useAuthStore } from '@/features/auth/store/auth.store'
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

export function useCoursesProgressQuery(enabled = true) {
  return useQuery<UserCourseProgressItem[]>({
    queryKey: progressKeys.courses(),
    queryFn: () => progressService.getMyCoursesProgress(),
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useTestAttemptsQuery(enabled = true) {
  return useQuery<TestAttemptItem[]>({
    queryKey: progressKeys.testAttempts(),
    queryFn: () => progressService.getMyTestAttempts(),
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useGrowthChartQuery(courseId: string, enabled = true) {
  return useQuery<GrowthChartData | null>({
    queryKey: progressKeys.growthChart(courseId),
    queryFn: () => progressService.getGrowthChart(courseId),
    enabled: Boolean(courseId) && enabled,
    staleTime: 5 * 60 * 1000,
  })
}

export function useExamProfileQuery(enabled = true) {
  return useQuery({
    queryKey: progressKeys.examProfile(),
    queryFn: () => examService.getMyExamProfile(),
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useExamHistoryQuery(enabled = true) {
  return useQuery({
    queryKey: progressKeys.examHistory(),
    queryFn: () => examService.getMyExamHistory(),
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useGamificationProfileQuery(enabled = true) {
  return useQuery({
    queryKey: progressKeys.gamification(),
    queryFn: () => userService.getGamificationProfile(),
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useVocabProgressQuery(enabled = true) {
  return useQuery({
    queryKey: progressKeys.vocabProgress(),
    queryFn: () => vocabularyService.getMyVocabProgress(),
    enabled,
    staleTime: 60 * 1000,
  })
}

// ============================================================================
// SKILLS ANALYTICS HOOKS
// ============================================================================

/**
 * Hook lấy tóm tắt phân tích kỹ năng theo khoảng thời gian
 * @param period - Khoảng thời gian: today, 7d, 30d, 90d, all
 */
export function useSkillsSummaryQuery(period: TimePeriod = '7d', enabled = true) {
  const user = useAuthStore((state) => state.user)
  const userId = user?.user_id || (user as any)?.id || ''

  return useQuery<SkillsSummary | null>({
    queryKey: progressKeys.skillsSummary(period, userId),
    queryFn: () => progressService.getSkillsSummary(userId, period),
    enabled: Boolean(userId) && enabled,
    staleTime: 60 * 1000,
  })
}

/**
 * Hook lấy dashboard practice chi tiết
 * @param period - Khoảng thời gian: today, 7d, 30d, 90d, all
 */
export function usePracticeDashboardQuery(period: string = '7d', enabled = true) {
  const user = useAuthStore((state) => state.user)
  const userId = user?.user_id || (user as any)?.id || ''

  return useQuery<PracticeDashboardData | null>({
    queryKey: progressKeys.practiceDashboard(period, userId),
    queryFn: () => progressService.getPracticeDashboard(userId, period),
    enabled: Boolean(userId) && enabled,
    staleTime: 60 * 1000,
  })
}

/**
 * Hook lấy danh sách điểm yếu
 * @param limit - Số lượng giới hạn
 * @param enabled - Bật/tắt truy vấn
 * @param period - Khoảng thời gian: today, 7d, 30d, 90d, all
 */
export function useSkillsWeaknessesQuery(
  limit: number = 10,
  enabled = true,
  period: TimePeriod = '7d',
) {
  const user = useAuthStore((state) => state.user)
  const userId = user?.user_id || (user as any)?.id || ''

  return useQuery<WeaknessAnalysis[]>({
    queryKey: progressKeys.skillsWeaknesses(limit, period, userId),
    queryFn: () => progressService.getAllWeaknesses(userId, limit, period),
    enabled: Boolean(userId) && enabled,
    staleTime: 60 * 1000,
  })
}

/**
 * Hook lấy vocabulary intelligence dashboard
 */
export function useVocabularyDashboardQuery(userId: string, enabled = true, period: TimePeriod = '30d') {
  return useQuery<VocabularyDashboardData | null>({
    queryKey: [...progressKeys.vocabDashboard(), userId, period],
    queryFn: () => progressService.getVocabularyDashboard(userId, period),
    enabled: Boolean(userId) && enabled,
    staleTime: 60 * 1000,
  })
}
