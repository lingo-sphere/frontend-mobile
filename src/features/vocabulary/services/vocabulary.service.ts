// Dịch vụ API xử lý dữ liệu từ vựng, tra cứu, sổ tay từ vựng, chủ đề và thẻ ôn tập SRS cho ứng dụng di động
import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import {
  DeckSchema,
  DeckListSchema,
  BackendTopicSchema,
  BackendTopicListSchema,
  BackendIpaSymbolListSchema,
  BackendGrammarPointSchema,
  BackendGrammarPointListSchema,
  ToeicTipSchema,
  ToeicTipListSchema,
  LookupResponseSchema,
  SearchHistoryResponseSchema,
  type Deck,
  type BackendTopic,
  type BackendIpaSymbol,
  type BackendGrammarPoint,
  type BackendGrammarFormulaDetail,
  type ToeicTip,
  type LookupResponse,
  type SearchHistoryResponse,
  type LookupResultItem,
} from '@/features/vocabulary/schemas/vocabulary.schema'

export type { LookupResultItem }

export interface SavedMeaningItem {
  saved_id: string
  lexical_item_id: string
  word: string
  ipa?: string
  part_of_speech: string
  cefr?: string
  meaning_index: number
  meaning: string
  examples: Array<{ en: string; vi?: string }>
  audio_us?: string
  audio_uk?: string
  saved_at: string
}

export interface SavedVocabularyResponse {
  items: SavedMeaningItem[]
  pagination: {
    page: number
    limit: number
    total: number
    total_pages: number
  }
}

export type { Deck, BackendTopic, BackendIpaSymbol, BackendGrammarPoint, BackendGrammarFormulaDetail, ToeicTip, LookupResponse, SearchHistoryResponse }

export const vocabularyService = {
  async getPublicDecks(params?: { topic_id?: string; cefr_level?: string; search?: string }): Promise<Deck[]> {
    return api.get<Deck[]>(
      API_CONFIG.ENDPOINTS.VOCABULARY.PUBLIC_DECKS,
      params as Record<string, unknown>,
      DeckListSchema,
    )
  },

  async getAllDecks(params?: { topicId?: string; cefrLevel?: string }): Promise<Deck[]> {
    return api.get<Deck[]>(
      API_CONFIG.ENDPOINTS.VOCABULARY.DECKS,
      params as Record<string, unknown>,
      DeckListSchema,
    )
  },

  async getDeckById(deckId: string): Promise<Deck> {
    return api.get<Deck>(API_CONFIG.ENDPOINTS.VOCABULARY.DECK_BY_ID(deckId), undefined, DeckSchema)
  },

  async getTopics(params?: { cefr_level?: string }): Promise<BackendTopic[]> {
    return api.get<BackendTopic[]>(
      API_CONFIG.ENDPOINTS.VOCABULARY.TOPICS,
      params as Record<string, unknown>,
      BackendTopicListSchema,
    )
  },

  async getTopicById(id: string): Promise<BackendTopic> {
    return api.get<BackendTopic>(API_CONFIG.ENDPOINTS.VOCABULARY.TOPIC_BY_ID(id), undefined, BackendTopicSchema)
  },

  async getIpaSymbols(symbolType?: string): Promise<BackendIpaSymbol[]> {
    return api.get<BackendIpaSymbol[]>(
      API_CONFIG.ENDPOINTS.VOCABULARY.IPA_SYMBOLS,
      symbolType ? { symbol_type: symbolType } : undefined,
      BackendIpaSymbolListSchema,
    )
  },

  async getGrammarPoints(params?: { grammarType?: string; cefrLevel?: string }): Promise<BackendGrammarPoint[]> {
    return api.get<BackendGrammarPoint[]>(
      API_CONFIG.ENDPOINTS.VOCABULARY.GRAMMAR_POINTS,
      params as Record<string, unknown>,
      BackendGrammarPointListSchema,
    )
  },

  async getGrammarPointById(id: string): Promise<BackendGrammarPoint> {
    return api.get<BackendGrammarPoint>(
      API_CONFIG.ENDPOINTS.VOCABULARY.GRAMMAR_POINT_BY_ID(id),
      undefined,
      BackendGrammarPointSchema,
    )
  },

  async getToeicTips(params?: { skill?: string; part?: string }): Promise<ToeicTip[]> {
    return api.get<ToeicTip[]>(
      API_CONFIG.ENDPOINTS.VOCABULARY.TOEIC_TIPS,
      params as Record<string, unknown>,
      ToeicTipListSchema,
    )
  },

  async getToeicTipById(id: string): Promise<ToeicTip> {
    return api.get<ToeicTip>(
      API_CONFIG.ENDPOINTS.VOCABULARY.TOEIC_TIP_BY_ID(id),
      undefined,
      ToeicTipSchema,
    )
  },

  async lookup(query: string, limit: number = 8): Promise<LookupResponse> {
    return api.get<LookupResponse>(
      API_CONFIG.ENDPOINTS.VOCABULARY.LOOKUP,
      { q: query, limit },
      LookupResponseSchema,
    )
  },

  async getSearchHistory(userId: string, limit: number = 10): Promise<SearchHistoryResponse> {
    return api.get<SearchHistoryResponse>(
      API_CONFIG.ENDPOINTS.VOCABULARY.SEARCH_HISTORY,
      { userId, limit },
      SearchHistoryResponseSchema,
    )
  },

  async saveSearchHistory(
    userId: string,
    data: { vocabularyId?: string; searchQuery?: string; searchType?: string },
  ): Promise<{ success: boolean; id?: string }> {
    return api.post(`${API_CONFIG.ENDPOINTS.VOCABULARY.SEARCH_HISTORY}?userId=${userId}`, data)
  },

  async deleteSearchHistory(userId: string, historyId: string): Promise<{ success: boolean }> {
    return api.delete(`${API_CONFIG.ENDPOINTS.VOCABULARY.SEARCH_HISTORY}/${historyId}?userId=${userId}`)
  },

  async clearSearchHistory(userId: string): Promise<{ success: boolean }> {
    return api.delete(`${API_CONFIG.ENDPOINTS.VOCABULARY.SEARCH_HISTORY}/clear?userId=${userId}`)
  },

  async getMyVocabProgress(): Promise<Record<string, unknown>> {
    return api.get<Record<string, unknown>>(API_CONFIG.ENDPOINTS.VOCABULARY.MY_PROGRESS)
  },

  async getLearningSettings(): Promise<{ daily_new_cards_limit?: number; daily_goal?: number } | null> {
    return api.get<{ daily_new_cards_limit?: number; daily_goal?: number } | null>(
      API_CONFIG.ENDPOINTS.VOCABULARY.SETTINGS,
    )
  },

  async updateLearningSettings(data: {
    daily_goal?: number
    daily_new_cards_limit?: number
  }): Promise<Record<string, unknown>> {
    return api.put<Record<string, unknown>>(API_CONFIG.ENDPOINTS.VOCABULARY.SETTINGS, data)
  },

  async getDailyProgress(): Promise<{
    date: string
    daily_goal: number
    words_reviewed_today: number
    correct_count_today: number
    accuracy_today: number | null
    total_sessions_today: number
    is_goal_met: boolean
  } | null> {
    return api.get(API_CONFIG.ENDPOINTS.VOCABULARY.DAILY_PROGRESS)
  },

  async getMyEnrollments(): Promise<Deck[]> {
    return api.get<Deck[]>(API_CONFIG.ENDPOINTS.VOCABULARY.MY_ENROLLMENTS, undefined, DeckListSchema)
  },

  async updateDeck(
    deckId: string,
    data: {
      name?: string
      description?: string
      visibility?: 'PUBLIC' | 'PRIVATE'
      tags?: string[]
    },
  ): Promise<Deck> {
    return api.put<Deck>(API_CONFIG.ENDPOINTS.VOCABULARY.DECK_BY_ID(deckId), data, DeckSchema)
  },

  async deleteDeck(deckId: string): Promise<{
    message?: string
    retained_for_learners?: boolean
    savers_count?: number
  }> {
    return api.delete(API_CONFIG.ENDPOINTS.VOCABULARY.DECK_BY_ID(deckId))
  },

  async getDeckSaversCount(deckId: string): Promise<{ deck_id: string; savers_count: number }> {
    return api.get<{ deck_id: string; savers_count: number }>(
      API_CONFIG.ENDPOINTS.VOCABULARY.DECK_SAVERS_COUNT(deckId),
    )
  },

  async createDeck(data: {
    name: string
    name_vi?: string
    description?: string
    topic_id?: string
    visibility?: 'PUBLIC' | 'PRIVATE'
    tags?: string[]
    settings?: {
      target_band?: string
      daily_new_cards?: number
      review_limit?: number
    }
  }): Promise<Deck> {
    return api.post<Deck>(API_CONFIG.ENDPOINTS.VOCABULARY.DECKS, data, DeckSchema)
  },

  async addCardToDeck(
    deckId: string,
    data: {
      lexical_item_id: string
      meaning_index?: number
      front_text?: string
      back_text?: string
      user_notes?: string
    },
  ): Promise<Record<string, unknown>> {
    return api.post(API_CONFIG.ENDPOINTS.VOCABULARY.ADD_CARD_TO_DECK(deckId), data)
  },

  async enrollDeck(deckId: string): Promise<{ success: boolean; message?: string }> {
    return api.post<{ success: boolean; message?: string }>(API_CONFIG.ENDPOINTS.VOCABULARY.ENROLL_DECK(deckId))
  },

  async unenrollDeck(deckId: string): Promise<{ message?: string }> {
    return api.delete(API_CONFIG.ENDPOINTS.VOCABULARY.ENROLL_DECK(deckId))
  },

  async forkDeck(deckId: string): Promise<{ success: boolean; deck_id?: string }> {
    return api.post<{ success: boolean; deck_id?: string }>(API_CONFIG.ENDPOINTS.VOCABULARY.FORK_DECK(deckId))
  },

  async rateDeck(deckId: string, rating: number): Promise<{ success: boolean }> {
    return api.post<{ success: boolean }>(API_CONFIG.ENDPOINTS.VOCABULARY.RATE_DECK(deckId), { rating })
  },

  async startReviewSession(deckId: string): Promise<{ _id: string }> {
    return api.post<{ _id: string }>(API_CONFIG.ENDPOINTS.VOCABULARY.REVIEW_START, { deck_id: deckId })
  },

  async submitReviewSession(
    sessionId: string,
    payload: {
      items: Array<{
        card_id?: string
        lexical_item_id?: string
        is_correct?: boolean
        quality?: number
        user_answer?: string
        time_spent_seconds?: number
      }>
      duration_seconds?: number
    },
  ): Promise<Record<string, unknown>> {
    return api.post(API_CONFIG.ENDPOINTS.VOCABULARY.SUBMIT_REVIEW(sessionId), payload)
  },

  async saveVocabulary(
    userId: string,
    lexicalItemId: string,
    meaningIndex: number,
  ): Promise<{ success: boolean; saved_id?: string }> {
    return api.post(`${API_CONFIG.ENDPOINTS.VOCABULARY.SAVED}?user_id=${userId}`, {
      lexical_item_id: lexicalItemId,
      meaning_index: meaningIndex,
    })
  },

  async unsaveVocabulary(userId: string, lexicalItemId: string, meaningIndex: number): Promise<{ success: boolean }> {
    return api.delete(`${API_CONFIG.ENDPOINTS.VOCABULARY.SAVED}/${lexicalItemId}/${meaningIndex}?user_id=${userId}`)
  },

  async getSavedVocabulary(params?: { page?: number; limit?: number }): Promise<SavedVocabularyResponse> {
    return api.get<SavedVocabularyResponse>(API_CONFIG.ENDPOINTS.VOCABULARY.SAVED, params as Record<string, unknown>)
  },

  async checkVocabularySaved(lexicalItemId: string, meaningIndex: number): Promise<boolean> {
    return api.get<boolean>(`${API_CONFIG.ENDPOINTS.VOCABULARY.SAVED}/check`, {
      lexical_item_id: lexicalItemId,
      meaning_index: meaningIndex,
    })
  },

  async getSavedMeaningIndices(userId: string, lexicalItemId: string): Promise<number[]> {
    return api.get<number[]>(`${API_CONFIG.ENDPOINTS.VOCABULARY.SAVED}/indices?user_id=${userId}`, {
      lexical_item_id: lexicalItemId,
    })
  },

  // ==================== ADAPTIVE LEARNING ENGINE ====================

  async startLearningSession(data: {
    source_type: 'DECK' | 'TOPIC' | 'WRONG_WORDS' | 'DUE_SRS'
    source_id?: string
    session_mode?: string
    session_type?: 'LEARN_NEW' | 'REVIEW'
    session_size?: number
  }): Promise<{ session_id: string; total_items: number; session_type: string; session_mode: string }> {
    return api.post(API_CONFIG.ENDPOINTS.VOCABULARY.LEARNING_SESSION_START, data)
  },

  async getNextLearningQuestion(
    sessionId: string,
    mode?: string,
    vocabId?: string,
  ): Promise<{
    is_completed: boolean
    session_id?: string
    lexical_item_id?: string
    mode?: string
    progress?: {
      resolved: number
      total: number
      current_index?: number
      is_relearning?: boolean
      unresolved_count?: number
    }
    prompt?: {
      word?: string
      part_of_speech?: string
      ipa?: string
      meaning_vi?: string
      audio_url?: string
      audio_url_us?: string
      audio_url_uk?: string
      examples?: Array<{ e: string; v: string }>
      first_letter_hint?: string
      word_length?: number
      context_sentence_en?: string
      context_sentence_vi?: string
    }
    options?: Array<{ id: string; text: string; word?: string; meaning_vi?: string }>
  }> {
    const params = new URLSearchParams({ t: Date.now().toString() })
    if (mode) params.append('mode', mode)
    if (vocabId) params.append('vocabId', vocabId)
    return api.get(`${API_CONFIG.ENDPOINTS.VOCABULARY.LEARNING_SESSION_NEXT(sessionId)}?${params.toString()}`)
  },

  async submitLearningAnswer(
    sessionId: string,
    data: {
      lexical_item_id?: string
      mode?: string
      answer_raw: string
      time_spent_seconds?: number
    },
  ): Promise<{
    result: 'CORRECT' | 'NEAR_CORRECT' | 'INCORRECT'
    is_correct: boolean
    is_near_correct: boolean
    correct_answer: string
    meaning_vi?: string
    message?: string
    is_recovery?: boolean
    is_recovered?: boolean
    bonus_xp?: number
    progress: {
      resolved: number
      total: number
      is_relearning?: boolean
      is_recovery?: boolean
      unresolved_count?: number
      recovery_total?: number
      recovery_resolved?: number
    }
  }> {
    return api.post(API_CONFIG.ENDPOINTS.VOCABULARY.LEARNING_SESSION_ANSWER(sessionId), data)
  },

  async completeLearningSession(sessionId: string): Promise<{
    session_id: string
    session_type: string
    duration_seconds: number
    learning_time_seconds: number
    review_time_seconds: number
    total_words: number
    correct_count: number
    first_try_correct_count?: number
    recovered_count?: number
    recovery_bonus_xp?: number
    near_correct_count: number
    accuracy_percent: number
    total_items?: number
    assessment_type?: 'TESTED' | 'SELF_REPORTED' | string
    xp_earned: number
  }> {
    return api.post(API_CONFIG.ENDPOINTS.VOCABULARY.LEARNING_SESSION_COMPLETE(sessionId), {})
  },

  async getWrongWords(params?: { status?: string; page?: number; limit?: number; search?: string }): Promise<{
    items: Array<{
      _id: string
      user_id: string
      lexical_item_id: string
      word: string
      ipa?: string
      meaning_vi: string
      part_of_speech?: string
      audio_url?: string
      error_count: number
      recovery_streak: number
      is_recovered: boolean
      error_type?: string
      last_error_at?: string
    }>
    pagination: {
      page: number
      limit: number
      total: number
      total_pages: number
      quota_used: number
      max_quota: number
    }
  }> {
    return api.get('/vocabulary/wrong-words', params as Record<string, unknown>)
  },
}

