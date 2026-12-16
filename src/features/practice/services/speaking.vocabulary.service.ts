// Lưu từ vựng gặp khi luyện Speaking (nguồn gốc câu nói được giữ riêng với flashcard công khai).
import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import { syncSavedVocabularyCache } from '@/features/vocabulary/services/vocabulary.service'

export interface SpeakingWordTarget {
  source_kind?: 'SPEAKING' | 'WRITING'
  attempt_id: string
  turn_number: number
  word: string
}

export interface SpeakingWordSource {
  source_key: string
  exercise_title: string
  turn_number: number
  original_word: string
  transcript: string
  requires_confirmation: boolean
  confirmed_word?: string
}

export interface SpeakingWordDetail {
  id?: string
  _id?: string
  word: string
  pronunciation?: string
  meanings: Array<{
    part_of_speech: string
    definition_vi: string
    definition_en?: string
    examples?: Array<{ sentence_en: string; sentence_vi?: string }>
  }>
}

export const validSpeakingWordTarget = (target: SpeakingWordTarget) =>
  /^[a-f\d]{24}$/i.test(target.attempt_id) &&
  Number.isInteger(target.turn_number) &&
  target.turn_number >= 0 &&
  target.turn_number <= 40 &&
  Boolean(target.word.trim()) &&
  target.word.length <= 120

const basePath = (target: SpeakingWordTarget) =>
  `/practice/${target.source_kind === 'WRITING' ? 'writing/submissions' : 'speaking/attempts'}/${encodeURIComponent(target.attempt_id)}`

export const speakingVocabularyService = {
  source(target: SpeakingWordTarget) {
    return api.get<SpeakingWordSource>(`${basePath(target)}/vocabulary-source`, {
      word: target.word,
      turn_number: String(target.turn_number),
    })
  },
  async save(target: SpeakingWordTarget, lexicalItemId: string, meaningIndex: number, confirmWord: boolean) {
    const res = await api.post<{ success: boolean; saved_id: string; word: string; saved_count?: number }>(
      `${basePath(target)}/vocabulary`,
      {
        word: target.word,
        turn_number: target.turn_number,
        lexical_item_id: lexicalItemId,
        meaning_index: meaningIndex,
        confirm_word: confirmWord,
      },
    )
    syncSavedVocabularyCache(undefined, res?.saved_count, {
      action: 'SAVED',
      saved_id: res?.saved_id,
      lexical_item_id: lexicalItemId,
      meaning_index: meaningIndex,
      source: 'local',
    })
    return res
  },
  detail(id: string) {
    return api.get<SpeakingWordDetail>(API_CONFIG.ENDPOINTS.VOCABULARY.ITEM_BY_ID(id))
  },
  status(sourceKeys: string[]) {
    return api.post<{
      items: Record<
        string,
        {
          saved_id?: string
          word: string
          lexical_item_id?: string
          meaning_index?: number
        }
      >
    }>('/vocabulary/saved/speaking-status', {
      source_keys: sourceKeys,
    })
  },
  /** Đóng góp mục từ mới khi từ chưa có trong từ điển; hệ thống tạo audio và gửi quản trị viên duyệt. */
  contribute(payload: {
    word: string
    lexical_type: string
    cefr_level: string
    pronunciation?: string
    meanings: Array<{
      part_of_speech: string
      definition_vi: string
      short_meaning_vi?: string
      synonyms?: string[]
      antonyms?: string[]
      collocations?: string[]
      examples?: Array<{ sentence_en: string; sentence_vi: string }>
    }>
  }) {
    return api.post<SpeakingWordDetail>('/vocabulary/contribute', payload)
  },
}
