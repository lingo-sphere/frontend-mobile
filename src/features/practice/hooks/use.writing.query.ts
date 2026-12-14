import { useAuthStore } from '@/features/auth/store/auth.store'
import { writingSrsKey } from '@/features/practice/types/writing.srs'
/**
 * @file use.writing.query.ts
 * @description React Query hooks cho phân hệ Luyện Viết (Writing Practice) trên Mobile
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { writingPracticeService } from '@/features/practice/services/writing.practice.service'
import { practiceKeys } from '../keys/practice.keys'
import type {
  WritingExercise,
  WritingSubmission,
  SubmissionComparison,
  WritingRecommendationResponse,
  SubmitWritingSubmissionPayload,
} from '@/features/practice/types/writing.practice'

/**
 * Hook lấy danh sách bài tập viết theo bộ lọc
 */
export function useWritingExercisesQuery(
  params?: {
    writing_level?: string
    exercise_type?: string
    context_id?: string
    grammar_knowledge_id?: string
  },
  enabled = true,
) {
  return useQuery<WritingExercise[]>({
    queryKey: practiceKeys.writingExercises(params as Record<string, unknown>),
    queryFn: () => writingPracticeService.getWritingExercises(params),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * Hook lấy chi tiết một bài tập viết theo ID
 */
export function useWritingExerciseDetailQuery(
  id?: string | null,
  enabled = true,
) {
  return useQuery<WritingExercise>({
    queryKey: practiceKeys.writingDetail(id || ''),
    queryFn: () => writingPracticeService.getWritingExerciseById(id!),
    enabled: Boolean(id) && enabled,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * Hook nộp bài viết chính quy: lưu MongoDB, gọi AI chấm điểm và cập nhật Streak
 */
export function useSubmitWritingMutation() {
  const queryClient = useQueryClient()
  return useMutation<WritingSubmission, Error, SubmitWritingSubmissionPayload>({
    mutationFn: (payload) =>
      writingPracticeService.submitWritingSubmission(payload),
    onSuccess: () => {
      // Invalidate các query liên quan để cập nhật danh sách bài đã nộp và dashboard
      queryClient.invalidateQueries({ queryKey: practiceKeys.all })
      queryClient.invalidateQueries({ queryKey: writingSrsKey })
    },
  })
}

/**
 * Hook lấy lịch sử bài viết của học viên
 */
export function useMyWritingSubmissionsQuery(
  params?: {
    exercise_id?: string
    limit?: number
    page?: number
    grading_standard?: 'TOEIC' | 'PRACTICAL'
    writing_level?: string
    sort_by?: 'recent' | 'highest_score' | 'lowest_score'
  },
  enabled = true,
) {
  const owner = useAuthStore((state) => state.user?.user_id || state.user?.id)
  return useQuery<{
    items: WritingSubmission[]
    total: number
    page: number
    limit: number
    total_pages: number
  }>({
    queryKey: [
      ...practiceKeys.writingSubmissions(params?.exercise_id),
      owner,
      params,
    ],
    queryFn: () => writingPracticeService.getMySubmissions(params),
    enabled: enabled && !!owner,
    staleTime: 60 * 1000,
  })
}

/**
 * Hook lấy chi tiết một bài nộp theo ID
 */
export function useWritingSubmissionDetailQuery(
  id?: string | null,
  enabled = true,
) {
  const owner = useAuthStore((state) => state.user?.user_id || state.user?.id)
  return useQuery<WritingSubmission>({
    queryKey: [...practiceKeys.writingSubmissionDetail(id || ''), owner],
    queryFn: () => writingPracticeService.getSubmissionById(id!),
    enabled: Boolean(id) && enabled && !!owner,
    staleTime: 0,
  })
}

/**
 * Hook lấy dữ liệu so sánh V1 vs V2
 */
export function useWritingComparisonQuery(id?: string | null, enabled = true) {
  const owner = useAuthStore((state) => state.user?.user_id || state.user?.id)
  return useQuery<SubmissionComparison>({
    queryKey: [...practiceKeys.writingComparison(id || ''), owner],
    queryFn: () => writingPracticeService.getSubmissionComparison(id!),
    enabled: Boolean(id) && enabled && !!owner,
    staleTime: 0,
  })
}

/**
 * Hook lấy đề xuất bài viết thông minh dựa trên kỹ năng yếu nhất
 */
export function useWritingRecommendationsQuery(
  userId?: string | null,
  limit = 4,
  enabled = true,
) {
  return useQuery<WritingRecommendationResponse>({
    queryKey: practiceKeys.writingRecommendations(userId || '', limit),
    queryFn: () => writingPracticeService.getRecommendations(userId!, limit),
    enabled: Boolean(userId) && enabled,
    staleTime: 5 * 60 * 1000,
  })
}
