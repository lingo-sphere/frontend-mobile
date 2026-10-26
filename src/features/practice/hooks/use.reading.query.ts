/**
 * @file use.reading.query.ts
 * @description React Query hooks cho phân hệ Luyện đọc Đa dạng (Reading Practice) trên Mobile
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { readingPracticeService } from '../services/reading-practice.service'
import { practiceKeys } from '../keys/practice.keys'
import type {
  ReadingPassage,
  ReadingQuestion,
  SubmitReadingAttemptPayload,
  ReadingAttemptResult,
  ReadingAttemptResultEnhanced,
} from '../types/reading-practice'

/**
 * Hook truy vấn danh sách bài đọc theo các bộ lọc
 */
export function useReadingPassagesQuery(
  params?: {
    context_id?: string
    reading_type?: string
    cefr_level?: string
    limit?: number
    page?: number
  },
  enabled = true
) {
  return useQuery<{
    passages: ReadingPassage[]
    pagination: { total: number; page: number; limit: number; total_pages: number }
  }>({
    queryKey: practiceKeys.readingPassages(params as Record<string, unknown>),
    queryFn: () => readingPracticeService.getPassages(params),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * Hook truy vấn chi tiết một bài đọc kèm câu hỏi
 */
export function useReadingPassageDetailQuery(passageId?: string | null, enabled = true) {
  return useQuery<ReadingPassage>({
    queryKey: practiceKeys.readingPassageDetail(passageId || ''),
    queryFn: () => readingPracticeService.getPassageById(passageId!),
    enabled: Boolean(passageId) && enabled,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * Hook truy vấn danh sách câu hỏi của một bài đọc
 */
export function useReadingQuestionsQuery(passageId?: string | null, enabled = true) {
  return useQuery<ReadingQuestion[]>({
    queryKey: practiceKeys.readingQuestions(passageId || ''),
    queryFn: () => readingPracticeService.getQuestionsByPassage(passageId!),
    enabled: Boolean(passageId) && enabled,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * Hook nộp bài đọc hiểu
 */
export function useSubmitReadingAttemptMutation() {
  const queryClient = useQueryClient()
  return useMutation<ReadingAttemptResultEnhanced, Error, SubmitReadingAttemptPayload>({
    mutationFn: (payload) => readingPracticeService.submitAttempt(payload),
    onSuccess: () => {
      // Invalidate reading attempts & practice dashboard
      queryClient.invalidateQueries({ queryKey: practiceKeys.all })
    },
  })
}

/**
 * Hook lấy lịch sử luyện đọc của học viên
 */
export function useReadingAttemptHistoryQuery(
  userId?: string,
  params?: { passage_id?: string; limit?: number },
  enabled = true
) {
  return useQuery<ReadingAttemptResult[]>({
    queryKey: practiceKeys.readingAttempts(userId || ''),
    queryFn: () => readingPracticeService.getAttemptHistory(userId!, params),
    enabled: Boolean(userId) && enabled,
    staleTime: 60 * 1000,
  })
}

