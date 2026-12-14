// Custom hook quản lý truy vấn các bài tập luyện nghe nói viết và nhật ký
import { useQuery } from '@tanstack/react-query'
import {
  practiceService,
  type BackendListeningExercise,
  type BackendSpeakingExercise,
  type BackendWritingExercise,
} from '@/features/practice/services/practice.service'
import { listeningPracticeService } from '@/features/practice/services/listening.practice.service'
import { practiceKeys } from '@/features/practice/keys/practice.keys'
import type { SpeakingAttempt, UserSpeakingProfile } from '@/features/practice/types/speaking'
import type {
  Part1Item,
  Part2Item,
  Part3Item,
  Part4Item,
  DictationItem,
  PaginatedResponse,
} from '@/features/practice/types/listening.practice'

export function useListeningExercisesQuery(params?: { part?: number; level?: string }, enabled = true) {
  return useQuery<BackendListeningExercise[]>({
    queryKey: practiceKeys.listening(params),
    queryFn: () => practiceService.getListeningExercises(params),
    enabled,
    staleTime: 10 * 60 * 1000,
  })
}

// Queries cho từng Part TOEIC Listening
export function usePart1QuestionsQuery(
  params?: { page?: number; limit?: number; difficulty?: string; cefr_level?: string },
  enabled = true
) {
  return useQuery<PaginatedResponse<Part1Item>>({
    queryKey: practiceKeys.listeningPart1(params as Record<string, unknown>),
    queryFn: () => listeningPracticeService.getPart1Questions(params),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

export function usePart2QuestionsQuery(
  params?: { page?: number; limit?: number; difficulty?: string; cefr_level?: string },
  enabled = true
) {
  return useQuery<PaginatedResponse<Part2Item>>({
    queryKey: practiceKeys.listeningPart2(params as Record<string, unknown>),
    queryFn: () => listeningPracticeService.getPart2Questions(params),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

export function usePart3ConversationsQuery(
  params?: { page?: number; limit?: number; difficulty?: string; cefr_level?: string },
  enabled = true
) {
  return useQuery<PaginatedResponse<Part3Item>>({
    queryKey: practiceKeys.listeningPart3(params as Record<string, unknown>),
    queryFn: () => listeningPracticeService.getPart3Conversations(params),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

export function usePart4TalksQuery(
  params?: { page?: number; limit?: number; difficulty?: string; cefr_level?: string },
  enabled = true
) {
  return useQuery<PaginatedResponse<Part4Item>>({
    queryKey: practiceKeys.listeningPart4(params as Record<string, unknown>),
    queryFn: () => listeningPracticeService.getPart4Talks(params),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

export function useDictationExercisesQuery(
  params?: { page?: number; limit?: number; difficulty?: string; cefr_level?: string },
  enabled = true
) {
  return useQuery<PaginatedResponse<DictationItem>>({
    queryKey: practiceKeys.dictationExercises(params as Record<string, unknown>),
    queryFn: () => listeningPracticeService.getDictationExercises(params),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

export function useSpeakingExercisesQuery(
  params?: {
    part?: number
    type?: string
    level?: string
    context_id?: string
    grammar_knowledge_id?: string
  },
  enabled = true
) {
  return useQuery<BackendSpeakingExercise[]>({
    queryKey: practiceKeys.speaking(params),
    queryFn: () => practiceService.getSpeakingExercises(params),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

export function useSpeakingAttemptsQuery(limit = 20, enabled = true) {
  return useQuery<SpeakingAttempt[]>({
    queryKey: practiceKeys.speakingAttempts(limit),
    queryFn: () => practiceService.getMySpeakingAttempts(limit),
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useSpeakingProfileQuery(enabled = true) {
  return useQuery<UserSpeakingProfile>({
    queryKey: practiceKeys.speakingProfile(),
    queryFn: () => practiceService.getMySpeakingProfile(),
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useWritingExercisesQuery(enabled = true) {
  return useQuery<BackendWritingExercise[]>({
    queryKey: practiceKeys.writing(),
    queryFn: () => practiceService.getWritingExercises(),
    enabled,
    staleTime: 10 * 60 * 1000,
  })
}
