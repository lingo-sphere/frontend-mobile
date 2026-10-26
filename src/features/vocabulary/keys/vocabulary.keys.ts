// Quản lý Query Key tập trung cho phân hệ từ vựng trên ứng dụng di động

export const vocabularyKeys = {
  all: ['vocabulary'] as const,
  publicDecks: (params?: { topic_id?: string; cefr_level?: string; search?: string }) =>
    [...vocabularyKeys.all, 'public-decks', params ?? {}] as const,
  myEnrollments: () => [...vocabularyKeys.all, 'my-enrollments'] as const,
  deck: (deckId: string) => [...vocabularyKeys.all, 'deck', deckId] as const,
  topics: (params?: { cefr_level?: string }) => [...vocabularyKeys.all, 'topics', params ?? {}] as const,
  topic: (topicId: string) => [...vocabularyKeys.all, 'topic', topicId] as const,
  ipaSymbols: (symbolType?: string) => [...vocabularyKeys.all, 'ipa-symbols', symbolType ?? 'all'] as const,
  grammarPoints: (params?: { grammarType?: string; cefrLevel?: string }) =>
    [...vocabularyKeys.all, 'grammar-points', params ?? {}] as const,
  toeicTips: (params?: { skill?: string; part?: string }) =>
    [...vocabularyKeys.all, 'toeic-tips', params ?? {}] as const,
  savedVocabulary: (params?: { page?: number; limit?: number }) =>
    [...vocabularyKeys.all, 'saved-vocabulary', params ?? {}] as const,
  lookup: (query: string) => [...vocabularyKeys.all, 'lookup', query] as const,
  searchHistory: (userId: string) => [...vocabularyKeys.all, 'search-history', userId] as const,
  myVocabProgress: () => [...vocabularyKeys.all, 'my-vocab-progress'] as const,
}

