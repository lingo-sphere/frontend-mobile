// Custom hook quản lý truy vấn đề thi và kết quả bài làm TOEIC bằng TanStack Query
import { useQuery } from '@tanstack/react-query'
import { examService, type BackendToeicExam, type ExamResult, type ToeicLearningProfile } from '@/features/toeic/services/exam.service'
import { toeicKeys } from '@/features/toeic/keys/toeic.keys'

export type ToeicExamQueryParams = { type?: string; year?: number; search?: string }

export function useToeicExamsQuery(
  params?: ToeicExamQueryParams,
  enabled = true,
  options?: { refetchInterval?: number | false },
) {
  return useQuery<BackendToeicExam[]>({
    queryKey: toeicKeys.exams(params),
    queryFn: () => examService.getExams(params),
    enabled,
    staleTime: 5 * 1000,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: options?.refetchInterval ?? 5000,
    refetchIntervalInBackground: false,
  })
}

export function useToeicExamDetailQuery(examId: string, enabled = true) {
  return useQuery<BackendToeicExam>({
    queryKey: toeicKeys.detail(examId),
    queryFn: () => examService.getExamById(examId),
    enabled: Boolean(examId) && enabled,
    staleTime: 5 * 60 * 1000,
  })
}

export function useExamAttemptResultQuery(attemptId: string, enabled = true) {
  return useQuery<ExamResult>({
    queryKey: toeicKeys.attempt(attemptId),
    queryFn: () => examService.getExamAttemptResult(attemptId),
    enabled: Boolean(attemptId) && enabled,
    staleTime: 5 * 60 * 1000,
    refetchOnMount: 'always',
  })
}

export function useToeicProfileQuery(enabled = true) {
  return useQuery<ToeicLearningProfile>({
    queryKey: ['toeic-profile'],
    queryFn: () => examService.getMyExamProfile(),
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useToeicExamHistoryQuery(enabled = true) {
  return useQuery({
    queryKey: toeicKeys.history(),
    queryFn: () => examService.getMyExamHistory(),
    enabled,
    staleTime: 30 * 1000,
  })
}

export function useActivePlacementExamsQuery(
  enabled = true,
  options?: { refetchInterval?: number | false },
) {
  return useQuery<BackendToeicExam[]>({
    queryKey: ['toeic-placement-exams'],
    queryFn: () => examService.getActivePlacementExams(),
    enabled,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: options?.refetchInterval ?? 5000,
    refetchIntervalInBackground: false,
  })
}

