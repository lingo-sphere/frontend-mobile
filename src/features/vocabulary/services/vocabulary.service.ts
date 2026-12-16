// Dịch vụ API xử lý dữ liệu từ vựng, tra cứu, sổ tay từ vựng, chủ đề và thẻ ôn tập SRS cho ứng dụng di động
import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import { getQueryClient } from '@/config/query.config'
import {
  unwrapEnrollmentDecks,
  wrongWordsStatusParam,
  normalizeWrongWord,
  type NormalizedWrongWord,
} from '@/features/vocabulary/lib/vocabulary.parity'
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
  type SearchHistoryItem,
  type SearchHistoryResponse,
  type LookupResultItem,
} from '@/features/vocabulary/schemas/vocabulary.schema'

export type { LookupResultItem, SearchHistoryItem }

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
  speaking_sources?: Array<{
    part?: number
    question?: string
    submitted_at?: string
    attempt_id?: string
  }>
}

export interface LexicalItemMeaningExample {
  sentence_en: string
  sentence_vi?: string
}

export interface LexicalItemMeaning {
  meaning_order?: number
  part_of_speech: string
  definition_vi?: string
  definition_en?: string
  short_meaning_vi?: string
  synonyms?: string[]
  antonyms?: string[]
  collocations?: string[]
  is_primary?: boolean
  cefr_level?: string
  domain?: string
  examples?: LexicalItemMeaningExample[]
}

export interface LexicalItemDetail {
  id: string
  _id: string
  word: string
  word_lowercase?: string
  slug?: string
  lexical_type?: string
  pronunciation?: string
  cefr_level?: string
  is_root_word?: boolean
  is_verified?: boolean
  is_active?: boolean
  source?: string
  usage_patterns?: string[]
  audio_url_us?: string
  audio_url_uk?: string
  meanings: LexicalItemMeaning[]
  meanings_count?: number
  examples_count?: number
  created_at?: string
  updated_at?: string
}

export interface LearningSessionSummaryItem {
  session_id: string
  source_type: string
  source_id?: string | null
  session_mode?: string
  session_type?: string
  status?: string
  total_items?: number
  resolved_count?: number
  correct_count?: number
  elapsed_seconds?: number
  revision?: number
  deck_title?: string
  topic_name?: string
  updated_at?: string
}

export interface LearningSessionDetailResponse {
  session_id: string
  session_key?: string
  source_type?: string
  source_id?: string | null
  session_mode?: string
  session_type?: string
  status?: string
  total_items?: number
  resolved_count?: number
  correct_count?: number
  elapsed_seconds?: number
  revision?: number
  draft?: Record<string, unknown> | null
}

export interface PackageSavedWordsPayload {
  operation_id: string
  deck_id?: string
  deck_ids?: string[]
  name?: string
  description?: string
  visibility?: 'PRIVATE' | 'PUBLIC'
  settings?: Record<string, unknown>
  words: Array<{
    lexical_item_id: string
    meaning_index: number
    word: string
    meaning: string
    part_of_speech?: string
    ipa?: string
    cefr?: string
    examples?: Array<{ en: string; vi?: string }>
    audio_us?: string
    audio_uk?: string
  }>
  remove_after_add?: boolean
}

export interface PackageSavedWordsResponse {
  deck_id: string
  deck_name?: string
  name?: string
  added_count?: number
  skipped_count?: number
  forked?: boolean
  forked_count?: number
  target_decks_count?: number
  saved_count?: number
  results?: Array<{
    deck_id: string
    source_deck_id: string | null
    name: string
    visibility: string
    card_count: number
    added_count: number
    skipped_count: number
    forked: boolean
  }>
  removed_ids?: string[]
  removed_count?: number
}

export interface PackageDeckCheckItem {
  deck_id: string
  name: string
  name_vi?: string
  creator_type: 'USER' | 'SYSTEM'
  is_owner: boolean
  requires_fork: boolean
  card_count: number
  max_cards: number
  remaining_slots: number
  existing_count: number
  new_count: number
  existing_keys: string[]
  locked: boolean
  lock_reason: 'ALL_DUPLICATE' | 'DECK_FULL' | 'DECK_OVERFLOW' | 'FREE_FORK_LIMIT' | null
}

export interface PackageDeckCheckResponse {
  quota: {
    is_premium: boolean
    owned_count: number
    owned_limit: number | null
    saved_count: number
    saved_limit: number | null
  }
  decks: PackageDeckCheckItem[]
}

export type { NormalizedWrongWord }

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

export interface SavedVocabularyRealtimeEvent {
  saved_count?: number
  action?: 'SAVED' | 'UNSAVED' | 'PACKAGED_REMOVED'
  saved_id?: string
  lexical_item_id?: string
  meaning_index?: number
  removed_ids?: string[]
  source?: 'local' | 'sse'
  timestamp?: number
}

const savedVocabListeners = new Set<(event: SavedVocabularyRealtimeEvent) => void>()

export function subscribeSavedVocabularyUpdated(
  listener: (event: SavedVocabularyRealtimeEvent) => void,
): () => void {
  savedVocabListeners.add(listener)
  return () => {
    savedVocabListeners.delete(listener)
  }
}

export function syncSavedVocabularyCache(
  userId?: string,
  savedCount?: number,
  detail?: SavedVocabularyRealtimeEvent,
): void {
  const qc = getQueryClient()
  if (typeof savedCount === 'number' && Number.isFinite(savedCount)) {
    const safeCount = Math.max(0, savedCount)
    const updater = (prev: SavedVocabularyResponse | undefined): SavedVocabularyResponse => ({
      items: prev?.items || [],
      pagination: {
        page: prev?.pagination?.page ?? 1,
        limit: prev?.pagination?.limit ?? 1,
        total: safeCount,
        total_pages: Math.max(1, prev?.pagination?.total_pages ?? 1),
      },
    })
    if (userId) {
      qc.setQueryData<SavedVocabularyResponse>(['vocabulary', 'saved', 'summary', userId], updater)
    }
    qc.setQueriesData<SavedVocabularyResponse>({ queryKey: ['vocabulary', 'saved', 'summary'] }, updater)
  }
  void qc.invalidateQueries({ queryKey: ['vocabulary', 'saved'] })
  const payload: SavedVocabularyRealtimeEvent = {
    ...detail,
    ...(typeof savedCount === 'number' ? { saved_count: Math.max(0, savedCount) } : {}),
    timestamp: detail?.timestamp ?? Date.now(),
  }
  for (const listener of savedVocabListeners) {
    try {
      listener(payload)
    } catch {}
  }
}

export const vocabularyService = {
  async getFreeDeckLimits(): Promise<{ free_owned_decks_limit: number; free_saved_decks_limit: number }> {
    try {
      const data = await api.get<{ free_owned_decks_limit?: number; free_saved_decks_limit?: number }>(
        '/vocabulary/flashcards/decks/free-limits',
      )
      return {
        free_owned_decks_limit: Math.max(1, Number(data?.free_owned_decks_limit) || 2),
        free_saved_decks_limit: Math.max(1, Number(data?.free_saved_decks_limit) || 3),
      }
    } catch {
      return { free_owned_decks_limit: 2, free_saved_decks_limit: 3 }
    }
  },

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

  async getLexicalItemById(lexicalItemId: string): Promise<LexicalItemDetail> {
    return api.get<LexicalItemDetail>(API_CONFIG.ENDPOINTS.VOCABULARY.ITEM_BY_ID(lexicalItemId))
  },

  async autoGenerateAudio(payload: {
    lexical_item_id?: string
    word?: string
    accent?: 'us' | 'uk'
    cefr_level?: string
  }): Promise<{ success: boolean; audio_url_us?: string; audio_url_uk?: string }> {
    return api.post('/vocabulary/audio/auto-generate', payload)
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
    const raw = await api.get<unknown>(API_CONFIG.ENDPOINTS.VOCABULARY.MY_ENROLLMENTS)
    return unwrapEnrollmentDecks(raw)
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
  ): Promise<{ success: boolean; saved_id?: string; saved_count?: number }> {
    const res = await api.post<{ success: boolean; saved_id?: string; saved_count?: number }>(
      `${API_CONFIG.ENDPOINTS.VOCABULARY.SAVED}?user_id=${userId}`,
      {
        lexical_item_id: lexicalItemId,
        meaning_index: meaningIndex,
      },
    )
    syncSavedVocabularyCache(userId, res?.saved_count, {
      action: 'SAVED',
      saved_id: res?.saved_id,
      lexical_item_id: lexicalItemId,
      meaning_index: meaningIndex,
      source: 'local',
    })
    return res
  },

  async unsaveVocabulary(
    userId: string,
    lexicalItemId: string,
    meaningIndex: number,
  ): Promise<{ success: boolean; saved_count?: number }> {
    const res = await api.delete<{ success: boolean; saved_count?: number }>(
      `${API_CONFIG.ENDPOINTS.VOCABULARY.SAVED}/${lexicalItemId}/${meaningIndex}?user_id=${userId}`,
    )
    syncSavedVocabularyCache(userId, res?.saved_count, {
      action: 'UNSAVED',
      lexical_item_id: lexicalItemId,
      meaning_index: meaningIndex,
      source: 'local',
    })
    return res
  },

  async getSavedVocabulary(params?: { page?: number; limit?: number; search?: string }): Promise<SavedVocabularyResponse> {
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
    session_key?: string
  }): Promise<{
    session_id: string
    session_key?: string
    total_items: number
    session_type: string
    session_mode: string
    revision?: number
  }> {
    return api.post(API_CONFIG.ENDPOINTS.VOCABULARY.LEARNING_SESSION_START, data)
  },

  async getNextLearningQuestion(
    sessionId: string,
    mode?: string,
    vocabId?: string,
  ): Promise<{
    is_completed: boolean
    session_id?: string
    question_id?: string
    queue_item_id?: string
    meaning_index?: number
    revision?: number
    notice?: string
    lexical_item_id?: string
    mode?: string
    progress?: {
      resolved: number
      total: number
      current_index?: number
      is_relearning?: boolean
      is_recovery?: boolean
      unresolved_count?: number
      recovery_total?: number
      recovery_resolved?: number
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
      is_recovery?: boolean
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
      question_id?: string
      request_key?: string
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
    revision?: number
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
    near_correct_count: number
    accuracy_percent: number
    total_items?: number
    assessment_type?: 'TESTED' | 'SELF_REPORTED' | string
    skill_breakdown?: { meaning: number | null; spelling: number | null; listening: number | null; context: number | null }
    weak_words?: Array<{ id?: string; _id?: string; word: string; meaning_vi?: string; meaning?: string; ipa?: string }>
    xp_earned: number
  }> {
    return api.post(API_CONFIG.ENDPOINTS.VOCABULARY.LEARNING_SESSION_COMPLETE(sessionId), {})
  },

  async listLearningSessions(): Promise<LearningSessionSummaryItem[]> {
    const res = await api.get<LearningSessionSummaryItem[] | { items?: LearningSessionSummaryItem[] }>(
      API_CONFIG.ENDPOINTS.VOCABULARY.LEARNING_SESSION_START,
    )
    return Array.isArray(res) ? res : Array.isArray(res?.items) ? res.items : []
  },

  async readLearningSession(sessionId: string): Promise<LearningSessionDetailResponse> {
    return api.get<LearningSessionDetailResponse>(
      `${API_CONFIG.ENDPOINTS.VOCABULARY.LEARNING_SESSION_START}/${sessionId}`,
    )
  },

  async saveLearningSession(
    sessionId: string,
    payload: {
      action: 'SAVE' | 'PAUSE' | 'RESUME'
      expected_revision: number
      elapsed_seconds?: number
      draft?: Record<string, unknown>
    },
  ): Promise<{ revision?: number; status?: string }> {
    return api.put(
      `${API_CONFIG.ENDPOINTS.VOCABULARY.LEARNING_SESSION_START}/${sessionId}`,
      payload,
    )
  },

  async checkPackageDecks(
    words: Array<{ lexical_item_id: string; meaning_index: number }>,
  ): Promise<PackageDeckCheckResponse> {
    return api.post<PackageDeckCheckResponse>('/vocabulary/flashcards/package/check-decks', { words })
  },

  async packageSavedWords(payload: PackageSavedWordsPayload): Promise<PackageSavedWordsResponse> {
    const res = await api.post<PackageSavedWordsResponse>('/vocabulary/flashcards/package', payload)
    if ((res?.removed_ids && res.removed_ids.length > 0) || typeof res?.saved_count === 'number') {
      syncSavedVocabularyCache(undefined, res?.saved_count, {
        action: 'PACKAGED_REMOVED',
        removed_ids: res?.removed_ids,
        source: 'local',
      })
    }
    return res
  },

  async getWrongWords(params?: {
    status?: 'ACTIVE' | 'RECOVERED' | 'ALL'
    page?: number
    limit?: number
    search?: string
  }): Promise<{
    items: NormalizedWrongWord[]
    pagination: {
      page: number
      limit: number
      total: number
      total_pages: number
      quota_used: number
      max_quota: number
    }
  }> {
    const statusParam = params?.status ? wrongWordsStatusParam(params.status) : undefined
    const raw = await api.get<{
      items?: Array<Record<string, unknown>>
      pagination: {
        page: number
        limit: number
        total: number
        total_pages: number
        quota_used: number
        max_quota: number
      }
    }>('/vocabulary/wrong-words', {
      ...(params?.page ? { page: params.page } : {}),
      ...(params?.limit ? { limit: params.limit } : {}),
      ...(params?.search ? { search: params.search } : {}),
      ...(statusParam ? { status: statusParam } : {}),
    })
    return {
      items: Array.isArray(raw?.items) ? raw.items.map((item) => normalizeWrongWord(item)) : [],
      pagination: raw?.pagination || {
        page: params?.page || 1,
        limit: params?.limit || 12,
        total: 0,
        total_pages: 1,
        quota_used: 0,
        max_quota: 0,
      },
    }
  },
}

