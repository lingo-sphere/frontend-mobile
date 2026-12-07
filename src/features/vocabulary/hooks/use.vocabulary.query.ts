// Custom hook quản lý truy vấn từ vựng, chủ đề và flashcards bằng TanStack Query cho ứng dụng di động
import { useQuery, queryOptions } from '@tanstack/react-query'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { vocabularyKeys } from '@/features/vocabulary/keys/vocabulary.keys'
import { useAuthStore } from '@/features/auth/store/auth.store'

export const vocabularyQueries = {
  publicDecks: (params?: { topic_id?: string; cefr_level?: string; search?: string }, enabled = true) =>
    queryOptions({
      queryKey: vocabularyKeys.publicDecks(params),
      queryFn: () => vocabularyService.getPublicDecks(params),
      enabled,
      staleTime: 15 * 1000,
    }),
  deck: (deckId: string, enabled = true, userId?: string) =>
    queryOptions({
      queryKey: [...vocabularyKeys.deck(deckId), userId || 'anonymous'],
      queryFn: () => vocabularyService.getDeckById(deckId),
      enabled: Boolean(deckId) && enabled,
      staleTime: 15 * 1000,
    }),
  myEnrollments: (enabled = true, userId?: string) =>
    queryOptions({
      queryKey: [...vocabularyKeys.myEnrollments(), userId || 'anonymous'],
      queryFn: () => vocabularyService.getMyEnrollments(),
      enabled: enabled && Boolean(userId),
      staleTime: 15 * 1000,
    }),
  topics: (params?: { cefr_level?: string }, enabled = true) =>
    queryOptions({
      queryKey: vocabularyKeys.topics(params),
      queryFn: () => vocabularyService.getTopics(params),
      enabled,
      staleTime: 5 * 60 * 1000,
    }),
  topic: (topicId: string, enabled = true) =>
    queryOptions({
      queryKey: vocabularyKeys.topic(topicId),
      queryFn: () => vocabularyService.getTopicById(topicId),
      enabled: Boolean(topicId) && enabled,
      staleTime: 5 * 60 * 1000,
    }),
  ipaSymbols: (symbolType?: string, enabled = true) =>
    queryOptions({
      queryKey: vocabularyKeys.ipaSymbols(symbolType),
      queryFn: () => vocabularyService.getIpaSymbols(symbolType),
      enabled,
      staleTime: 10 * 60 * 1000,
    }),
  grammarPoints: (params?: { grammarType?: string; cefrLevel?: string }, enabled = true) =>
    queryOptions({
      queryKey: vocabularyKeys.grammarPoints(params),
      queryFn: () => vocabularyService.getGrammarPoints(params),
      enabled,
      staleTime: 5 * 60 * 1000,
    }),
  toeicTips: (params?: { skill?: string; part?: string }, enabled = true) =>
    queryOptions({
      queryKey: vocabularyKeys.toeicTips(params),
      queryFn: () => vocabularyService.getToeicTips(params),
      enabled,
      staleTime: 10 * 60 * 1000,
    }),
  savedVocabulary: (params?: { page?: number; limit?: number }, enabled = true) =>
    queryOptions({
      queryKey: vocabularyKeys.savedVocabulary(params),
      queryFn: () => vocabularyService.getSavedVocabulary(params),
      enabled,
      staleTime: 30 * 1000,
    }),
  lookup: (query: string, limit = 8, enabled = true) =>
    queryOptions({
      queryKey: vocabularyKeys.lookup(query),
      queryFn: () => vocabularyService.lookup(query, limit),
      enabled: Boolean(query.trim()) && enabled,
      staleTime: 5 * 60 * 1000,
    }),
  searchHistory: (userId: string, limit = 10, enabled = true) =>
    queryOptions({
      queryKey: vocabularyKeys.searchHistory(userId),
      queryFn: () => vocabularyService.getSearchHistory(userId, limit),
      enabled: Boolean(userId) && enabled,
      staleTime: 30 * 1000,
    }),
  myVocabProgress: (enabled = true) =>
    queryOptions({
      queryKey: vocabularyKeys.myVocabProgress(),
      queryFn: () => vocabularyService.getMyVocabProgress(),
      enabled,
      staleTime: 60 * 1000,
    }),
}

export function usePublicDecksQuery(
  params?: { topic_id?: string; cefr_level?: string; search?: string },
  enabled = true,
) {
  return useQuery(vocabularyQueries.publicDecks(params, enabled))
}

export function useTopicDetailQuery(topicId: string, enabled = true) {
  return useQuery(vocabularyQueries.topic(topicId, enabled))
}

export function useDeckDetailQuery(deckId: string, enabled = true) {
  const userId = useAuthStore((state) => state.user?.user_id)
  return useQuery(vocabularyQueries.deck(deckId, enabled, userId))
}

export function useMyEnrollmentsQuery(enabled = true) {
  const userId = useAuthStore((state) => state.user?.user_id)
  return useQuery(vocabularyQueries.myEnrollments(enabled, userId))
}

export function useFreeDeckLimitsQuery() {
  return useQuery({
    queryKey: ['vocabulary', 'free-deck-limits'],
    queryFn: () => vocabularyService.getFreeDeckLimits(),
    staleTime: 60 * 1000,
    placeholderData: { free_owned_decks_limit: 2, free_saved_decks_limit: 3 },
  })
}

export function useTopicsQuery(params?: { cefr_level?: string }, enabled = true) {
  return useQuery(vocabularyQueries.topics(params, enabled))
}

export function useIpaSymbolsQuery(symbolType?: string, enabled = true) {
  return useQuery(vocabularyQueries.ipaSymbols(symbolType, enabled))
}

export function useGrammarPointsQuery(params?: { grammarType?: string; cefrLevel?: string }, enabled = true) {
  return useQuery(vocabularyQueries.grammarPoints(params, enabled))
}

export function useToeicTipsQuery(params?: { skill?: string; part?: string }, enabled = true) {
  return useQuery(vocabularyQueries.toeicTips(params, enabled))
}

export function useSavedVocabularyQuery(params?: { page?: number; limit?: number }, enabled = true) {
  return useQuery(vocabularyQueries.savedVocabulary(params, enabled))
}

export function useLookupQuery(query: string, limit = 8, enabled = true) {
  return useQuery(vocabularyQueries.lookup(query, limit, enabled))
}

export function useSearchHistoryQuery(userId: string, limit = 10, enabled = true) {
  return useQuery(vocabularyQueries.searchHistory(userId, limit, enabled))
}

export function useMyVocabProgressQuery(enabled = true) {
  return useQuery(vocabularyQueries.myVocabProgress(enabled))
}

