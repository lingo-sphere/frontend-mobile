// Tiện ích thuần chuẩn hóa dữ liệu từ vựng (enrollment lồng nhau, wrong-words mới/cũ, flashcard SRS).
import type { Deck } from '@/features/vocabulary/schemas/vocabulary.schema'

export interface NormalizedWrongWord {
  _id: string
  user_id?: string
  lexical_item_id: string
  word: string
  ipa?: string
  meaning_vi: string
  part_of_speech?: string
  cefr_level?: string
  example_en?: string
  audio_url?: string
  status: 'ACTIVE' | 'RECOVERED'
  wrong_count: number
  consecutive_correct: number
  last_mistake_type?: string | null
  last_error_at?: string
}

/** Giải nén mảng enrollment từ `/vocabulary/decks/my` (`{ deck_id: { ...deck }, learning_count, ... }`) thành `Deck[]` như Web. */
export function unwrapEnrollmentDecks(raw: unknown): Deck[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const nestedDeck = item.deck_id
      if (nestedDeck && typeof nestedDeck === 'object') {
        const deck = nestedDeck as Record<string, unknown>
        return {
          ...deck,
          _id: String(deck._id || deck.id || ''),
          enrollment_id: item._id,
          learning_count: typeof item.learning_count === 'number' ? item.learning_count : 0,
          mastered_count: typeof item.mastered_count === 'number' ? item.mastered_count : 0,
          progress_percent: typeof item.progress_percent === 'number' ? item.progress_percent : 0,
        } as unknown as Deck
      }
      return item as unknown as Deck
    })
}

/** Chuẩn hóa tham số `status` khi gọi `/vocabulary/wrong-words`: tab `'ALL'` gửi `undefined` như Web. */
export function wrongWordsStatusParam(
  tab: 'ACTIVE' | 'RECOVERED' | 'ALL',
): 'ACTIVE' | 'RECOVERED' | undefined {
  return tab === 'ALL' ? undefined : tab
}

/** Hợp nhất cả schema mới của Web (`status`, `wrong_count`, `consecutive_correct`, `custom_snapshot`) và dữ liệu cũ trên Mobile. */
export function normalizeWrongWord(raw: Record<string, unknown>): NormalizedWrongWord {
  const populated =
    raw.lexical_item_id && typeof raw.lexical_item_id === 'object'
      ? (raw.lexical_item_id as Record<string, unknown>)
      : null
  const snapshot =
    raw.custom_snapshot && typeof raw.custom_snapshot === 'object'
      ? (raw.custom_snapshot as Record<string, unknown>)
      : null
  const vocab = populated || snapshot
  const meaningIdx = typeof raw.meaning_index === 'number' ? raw.meaning_index : 0
  const meanings = Array.isArray(vocab?.m) ? (vocab.m as Array<Record<string, unknown>>) : []
  const meaningObj = meanings[meaningIdx] || meanings[0]
  const examples = Array.isArray(meaningObj?.ex)
    ? (meaningObj.ex as Array<Record<string, unknown>>)
    : []

  const lexicalId =
    vocab?._id
      ? String(vocab._id)
      : typeof raw.lexical_item_id === 'string'
        ? raw.lexical_item_id
        : ''

  const statusValue =
    raw.status === 'RECOVERED' || raw.is_recovered === true ? 'RECOVERED' : 'ACTIVE'

  return {
    _id: String(raw._id || lexicalId || ''),
    user_id: typeof raw.user_id === 'string' ? raw.user_id : undefined,
    lexical_item_id: lexicalId,
    word: String(raw.word || vocab?.w || ''),
    ipa:
      typeof raw.ipa === 'string'
        ? raw.ipa
        : typeof vocab?.p === 'string'
          ? vocab.p
          : undefined,
    meaning_vi: String(raw.meaning_vi ?? meaningObj?.d ?? ''),
    part_of_speech:
      typeof raw.part_of_speech === 'string'
        ? raw.part_of_speech
        : typeof meaningObj?.p === 'string'
          ? meaningObj.p
          : undefined,
    cefr_level:
      typeof raw.cefr_level === 'string'
        ? raw.cefr_level
        : typeof raw.cefr === 'string'
          ? raw.cefr
          : typeof vocab?.l === 'string'
            ? vocab.l
            : undefined,
    example_en:
      typeof raw.example_en === 'string'
        ? raw.example_en
        : typeof examples[0]?.e === 'string'
          ? examples[0].e
          : undefined,
    audio_url:
      typeof raw.audio_url === 'string'
        ? raw.audio_url
        : typeof vocab?.us === 'string'
          ? vocab.us
          : typeof vocab?.uk === 'string'
            ? vocab.uk
            : undefined,
    status: statusValue,
    wrong_count: Number(raw.wrong_count ?? raw.error_count ?? 1),
    consecutive_correct: Number(raw.consecutive_correct ?? raw.recovery_streak ?? 0),
    last_mistake_type:
      typeof raw.last_mistake_type === 'string'
        ? raw.last_mistake_type
        : typeof raw.error_type === 'string'
          ? raw.error_type
          : null,
    last_error_at:
      typeof raw.last_reviewed_at === 'string'
        ? raw.last_reviewed_at
        : typeof raw.last_error_at === 'string'
          ? raw.last_error_at
          : undefined,
  }
}

export type FlashcardRating = 'again' | 'hard' | 'good' | 'easy' | 'master'

export const FLASHCARD_RATING_OPTIONS: ReadonlyArray<{
  key: FlashcardRating
  labelVi: string
  labelEn: string
  hintVi: string
  hintEn: string
}> = [
  { key: 'again', labelVi: 'Học lại', labelEn: 'Again', hintVi: '10 phút', hintEn: '10 mins' },
  { key: 'hard', labelVi: 'Khó', labelEn: 'Hard', hintVi: '1–3 ngày', hintEn: '1–3 days' },
  { key: 'good', labelVi: 'Tốt', labelEn: 'Good', hintVi: '1–4 ngày', hintEn: '1–4 days' },
  { key: 'easy', labelVi: 'Dễ', labelEn: 'Easy', hintVi: '1–7 ngày', hintEn: '1–7 days' },
]
