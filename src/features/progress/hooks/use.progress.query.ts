// Custom hook quản lý truy vấn dữ liệu tiến độ học tập trên mobile bằng TanStack Query.
import { useQuery } from '@tanstack/react-query'
import { progressService } from '@/features/progress/services/progress.service'
import { examService } from '@/features/toeic/services/exam.service'
import { userService } from '@/features/user/services/user.service'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { progressKeys } from '@/features/progress/keys/progress.keys'
import type {
  UserCourseProgressItem,
  TestAttemptItem,
  GrowthChartData,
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
