/**
 * @file use.grammar.query.ts
 * @description React Query hooks cho phân hệ Luyện tập Ngữ Pháp (Grammar Practice) trên Mobile
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { grammarPracticeService } from '../services/grammar-practice.service'
import { practiceKeys } from '../keys/practice.keys'
import type {
  GrammarLevelSummary,
  GrammarTopicItem,
  GrammarSession,
  GrammarSessionResult,
  CreateGrammarSessionParams,
  SubmitGrammarAnswerParams,
  SubmitGrammarSessionParams,
} from '../types/grammar-practice'

/**
 * Hook truy vấn 5 cấp độ CEFR và tiến độ hoàn thành
 */
export function useGrammarLevelsQuery(userId?: string, enabled = true) {
  return useQuery<GrammarLevelSummary[]>({
    queryKey: practiceKeys.grammarLevels(userId),
    queryFn: () => grammarPracticeService.getLevels(userId),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * Hook truy vấn danh sách chủ điểm ngữ pháp theo level
 */
export function useGrammarTopicsQuery(level?: string, userId?: string, enabled = true) {
  return useQuery<GrammarTopicItem[]>({
    queryKey: practiceKeys.grammarTopics(level, userId),
    queryFn: () => grammarPracticeService.getTopics(level, userId),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * Hook khởi tạo phiên làm bài ngữ pháp mới
 */
export function useCreateGrammarSessionMutation() {
  const queryClient = useQueryClient()
  return useMutation<GrammarSession, Error, CreateGrammarSessionParams>({
    mutationFn: (params) => grammarPracticeService.createSession(params),
    onSuccess: () => {
      // Làm mới danh sách topics nếu cần
      queryClient.invalidateQueries({ queryKey: practiceKeys.all })
    },
  })
}

/**
 * Hook trả lời và kiểm tra từng câu hỏi ngữ pháp
 */
export function useSubmitGrammarAnswerMutation() {
  return useMutation<{ success: boolean; is_correct: boolean }, Error, SubmitGrammarAnswerParams>({
    mutationFn: (params) => grammarPracticeService.submitAnswer(params),
  })
}

/**
 * Hook nộp toàn bộ bài tập ngữ pháp
 */
export function useSubmitGrammarSessionMutation() {
  const queryClient = useQueryClient()
  return useMutation<GrammarSessionResult, Error, SubmitGrammarSessionParams>({
    mutationFn: (params) => grammarPracticeService.submitSession(params),
    onSuccess: () => {
      // Invalidate levels và topics để cập nhật accuracy rate & progress
      queryClient.invalidateQueries({ queryKey: practiceKeys.all })
    },
  })
}

