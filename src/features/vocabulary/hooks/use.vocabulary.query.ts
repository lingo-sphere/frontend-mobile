// Custom hook quản lý truy vấn từ vựng, chủ đề và flashcards bằng TanStack Query cho ứng dụng di động
import { useQuery, queryOptions } from '@tanstack/react-query'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { vocabularyKeys } from '@/features/vocabulary/keys/vocabulary.keys'

export const vocabularyQueries = {
  publicDecks: (params?: { cefr_level?: string; search?: string }, enabled = true) =>
    queryOptions({
      queryKey: vocabularyKeys.publicDecks(params),
      queryFn: () => vocabularyService.getPublicDecks(params),
      enabled,
      staleTime: 60 * 1000,
    }),
  deck: (deckId: string, enabled = true) =>
    queryOptions({
      queryKey: vocabularyKeys.deck(deckId),
      queryFn: () => vocabularyService.getDeckById(deckId),
      enabled: Boolean(deckId) && enabled,
      staleTime: 60 * 1000,
    }),
  topics: (params?: { cefr_level?: string }, enabled = true) =>
    queryOptions({
      queryKey: vocabularyKeys.topics(params),
      queryFn: () => vocabularyService.getTopics(params),
      enabled,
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
}

export function usePublicDecksQuery(params?: { cefr_level?: string; search?: string }, enabled = true) {
  return useQuery(vocabularyQueries.publicDecks(params, enabled))
}

export function useDeckDetailQuery(deckId: string, enabled = true) {
  return useQuery(vocabularyQueries.deck(deckId, enabled))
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
