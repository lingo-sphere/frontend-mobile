// Định nghĩa lược đồ xác thực dữ liệu từ vựng bằng Zod cho ứng dụng di động
import { z } from 'zod'

export const BackendExampleSchema = z.object({
  e: z.string().optional(),
  v: z.string().optional(),
})

export const BackendMeaningSchema = z.object({
  pri: z.boolean().optional(),
  p: z.string().optional(),
  d: z.string().optional(),
  sm: z.string().optional(),
  ex: z.array(BackendExampleSchema).optional(),
})

export const FlashcardMeaningSchema = z.object({
  d: z.string().nullable().optional(),
  sm: z.string().nullable().optional(),
  p: z.string().nullable().optional(),
  ex: z.array(BackendExampleSchema).optional(),
}).passthrough()

export const PopulatedLexicalItemSchema = z.object({
  _id: z.string().optional(),
  w: z.string().optional(),
  wl: z.string().optional(),
  p: z.string().nullable().optional(),
  l: z.string().nullable().optional(),
  us: z.string().nullable().optional(),
  uk: z.string().nullable().optional(),
  m: z.array(FlashcardMeaningSchema).optional(),
}).passthrough()

export const FormattedLexicalItemSchema = z.object({
  word: z.string().optional(),
  pronunciation_us: z.string().nullable().optional(),
  word_type: z.string().nullable().optional(),
  meaning_vi: z.string().nullable().optional(),
  meaning_en: z.string().nullable().optional(),
  example_sentence: z.string().nullable().optional(),
  example_meaning_vi: z.string().nullable().optional(),
  audio_url_us: z.string().nullable().optional(),
  audio_url_uk: z.string().nullable().optional(),
  cefr_level: z.string().nullable().optional(),
}).passthrough()

export const DeckCardSchema = z.object({
  _id: z.string().optional(),
  id: z.string().optional(),
  deck_id: z.string().optional(),
  front_text: z.string().nullable().optional(),
  back_text: z.string().nullable().optional(),
  user_notes: z.string().nullable().optional(),
  audio_url: z.string().nullable().optional(),
  word: z.string().optional(),
  word_lowercase: z.string().optional(),
  pronunciation: z.string().nullable().optional(),
  cefr_level: z.string().nullable().optional(),
  lexical_type: z.string().optional(),
  primary_meaning: BackendMeaningSchema.nullable().optional(),
  lexical_item: FormattedLexicalItemSchema.nullable().optional(),
  lexical_item_id: z.union([z.string(), PopulatedLexicalItemSchema]).nullable().optional(),
}).passthrough()

export const LexicalItemSchema = DeckCardSchema

export const LexicalItemListSchema = z.union([
  z.array(DeckCardSchema),
  z.object({ items: z.array(DeckCardSchema) }).transform((v) => v.items),
  z.object({ data: z.array(DeckCardSchema) }).transform((v) => v.data),
  z.object({ results: z.array(DeckCardSchema) }).transform((v) => v.results),
])

export function getCardDisplayInfo(card: z.infer<typeof DeckCardSchema>) {
  const populated =
    typeof card.lexical_item_id === 'object' && card.lexical_item_id !== null
      ? card.lexical_item_id
      : null
  const formatted = card.lexical_item || null

  const word =
    formatted?.word ||
    card.front_text ||
    populated?.w ||
    card.word ||
    'Vocabulary'

  const rawMeaning = populated?.m?.[0]
  const meaning =
    formatted?.meaning_vi ||
    card.back_text ||
    rawMeaning?.d ||
    rawMeaning?.sm ||
    card.primary_meaning?.sm ||
    card.primary_meaning?.d ||
    ''

  const userNotesPronunciation = card.user_notes?.includes('/')
    ? card.user_notes.split('/')[1]
    : ''

  const rawPronunciation =
    formatted?.pronunciation_us ||
    populated?.p ||
    card.pronunciation ||
    userNotesPronunciation ||
    ''

  const pronunciation = rawPronunciation.replace(/^\/+|\/+$/g, '').trim()

  const cefrLevel =
    formatted?.cefr_level ||
    populated?.l ||
    card.cefr_level ||
    'A1'

  const wordType =
    formatted?.word_type ||
    rawMeaning?.p ||
    card.lexical_type ||
    ''

  const exampleSentence =
    formatted?.example_sentence ||
    rawMeaning?.ex?.[0]?.e ||
    card.primary_meaning?.ex?.[0]?.e ||
    ''

  const exampleMeaning =
    formatted?.example_meaning_vi ||
    rawMeaning?.ex?.[0]?.v ||
    card.primary_meaning?.ex?.[0]?.v ||
    ''

  const definitionEn =
    formatted?.meaning_en ||
    (rawMeaning?.d !== meaning ? rawMeaning?.d : '') ||
    card.primary_meaning?.d ||
    ''

  const audioUrl =
    formatted?.audio_url_us ||
    populated?.us ||
    card.audio_url ||
    ''

  return {
    word,
    meaning,
    pronunciation,
    cefrLevel,
    wordType,
    exampleSentence,
    exampleMeaning,
    definitionEn,
    audioUrl,
  }
}

export const DeckSchema = z.object({
  _id: z.string().optional(),
  id: z.string().optional(),
  name: z.string().default(''),
  name_vi: z.string().nullable().optional(),
  title: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  description_vi: z.string().nullable().optional(),
  thumbnail_url: z.string().nullable().optional(),
  cefr_level: z.string().nullable().optional(),
  card_count: z.number().nullable().optional().default(0),
  total_cards: z.number().nullable().optional(),
  rating_average: z.number().nullable().optional().default(5),
  rating_count: z.number().nullable().optional().default(0),
  visibility: z.string().nullable().optional().default('PUBLIC'),
  is_public: z.boolean().nullable().optional(),
  creator_id: z.string().nullable().optional(),
  creator_type: z.string().nullable().optional(),
  creator_name: z.string().nullable().optional(),
  forked_from_deck_id: z.string().nullable().optional(),
  topic_id: z.string().nullable().optional(),
  is_premium: z.boolean().nullable().optional().default(false),
  cards: z.array(DeckCardSchema).nullable().optional(),
  tags: z.array(z.string()).nullable().optional(),
  category: z.string().nullable().optional(),
  total_users: z.number().nullable().optional(),
  save_count: z.number().nullable().optional(),
  settings: z.record(z.string(), z.unknown()).nullable().optional(),
  progress_percent: z.number().nullable().optional(),
  learning_count: z.number().nullable().optional(),
  mastered_count: z.number().nullable().optional(),
  created_at: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
  enrolled_at: z.string().nullable().optional(),
}).passthrough()

export const DeckListSchema = z.array(DeckSchema)

export const BackendTopicSchema = z.object({
  _id: z.string().optional(),
  id: z.string().optional(),
  name_en: z.string().nullable().optional().default(''),
  name_vi: z.string().nullable().optional().default(''),
  name: z.string().nullable().optional(),
  slug: z.string().nullable().optional(),
  description_en: z.string().nullable().optional(),
  description_vi: z.string().nullable().optional(),
  icon_url: z.string().nullable().optional(),
  lexical_count: z.number().nullable().optional().default(0),
  cefr_level: z.string().nullable().optional().default('A1'),
  is_featured: z.boolean().nullable().optional().default(false),
  display_order: z.number().nullable().optional().default(0),
}).passthrough()

export const BackendTopicListSchema = z.array(BackendTopicSchema)

export const BackendIpaSymbolSchema = z.object({
  id: z.string().optional(),
  _id: z.string().optional(),
  symbol: z.string(),
  symbol_type: z.enum(['VOWEL', 'CONSONANT', 'DIPHTHONG']).or(z.string()),
  description_en: z.string().nullable().optional(),
  description_vi: z.string().nullable().optional(),
  example_word: z.string().default(''),
  example_word_ipa: z.string().default(''),
  audio_url: z.string().nullable().optional(),
  example_audio_url: z.string().nullable().optional(),
  audio_url_us: z.string().nullable().optional(),
  audio_url_uk: z.string().nullable().optional(),
  example_audio_url_us: z.string().nullable().optional(),
  example_audio_url_uk: z.string().nullable().optional(),
  related_symbols: z.array(z.string()).nullable().optional(),
  cefr_min_level: z.string().nullable().optional(),
}).passthrough()

export const BackendIpaSymbolListSchema = z.array(BackendIpaSymbolSchema)

export const BackendGrammarExampleSchema = z.object({
  sentence_en: z.string(),
  sentence_vi: z.string(),
}).passthrough()

export const BackendGrammarFormulaDetailSchema = z.object({
  form_type: z.string(),
  form_label: z.string(),
  pattern: z.string(),
  explanation: z.string().optional(),
  examples: z.array(z.object({
    sentence_en: z.string(),
    sentence_vi: z.string(),
    highlight: z.string().optional(),
  })).default([]),
}).passthrough()

export const BackendGrammarPointSchema = z
  .object({
    _id: z.string(),
    title_en: z.string(),
    title_vi: z.string(),
    slug: z.string(),
    category: z.string(),
    cefr_level: z.string(),
    image_url: z.string().nullable().optional(),
    description_en: z.string().optional(),
    description_vi: z.string().optional(),
    rule_en: z.string().optional(),
    rule_vi: z.string().optional(),
    structure_form: z.string().optional(),
    formula_details: z.array(BackendGrammarFormulaDetailSchema).default([]),
    practice_links: z
      .array(
        z.object({
          topic_code: z.string(),
          scope_vi: z.string().optional(),
          scope_en: z.string().optional(),
        }),
      )
      .default([]),
    usage_notes: z.string().optional(),
    common_mistakes: z.string().optional(),
    examples: z.array(BackendGrammarExampleSchema).default([]),
    toeic_relevance: z.number().default(0),
    practice_count: z.number().default(0),
    is_featured: z.boolean().default(false),
    is_published: z.boolean().default(true),
  })
  .passthrough()

export const BackendGrammarPointListSchema = z.array(BackendGrammarPointSchema)

export const ToeicTipExampleSchema = z.object({
  question: z.string(),
  options: z.array(z.string()).default([]),
  correct_answer: z.string(),
  explanation: z.string(),
}).passthrough()

export const ToeicTipSchema = z.object({
  _id: z.string(),
  title: z.string(),
  skill: z.string(),
  part: z.string().optional(),
  summary: z.string(),
  content_markdown: z.string(),
  traps: z.array(z.string()).default([]),
  key_takeaways: z.array(z.string()).default([]),
  examples: z.array(ToeicTipExampleSchema).default([]),
  image_url: z.string().optional(),
  order: z.number().default(0),
  is_published: z.boolean().default(true),
}).passthrough()

export const ToeicTipListSchema = z.array(ToeicTipSchema)

export const LookupResultItemSchema = z.object({
  id: z.string(),
  word: z.string(),
  ipa: z.string().optional(),
  pos: z.array(z.string()),
  cefr: z.string().optional(),
  meaning: z.string().optional(),
  matchType: z.enum(['exact', 'prefix', 'fuzzy']),
})

export const LookupResponseSchema = z.object({
  query: z.string(),
  results: z.array(LookupResultItemSchema),
  total: z.number(),
})

export const SearchHistoryItemSchema = z.object({
  _id: z.string(),
  vocabularyId: z.string().optional(),
  clicked_item_id: z.string().optional(),
  word: z.string().optional(),
  searchQuery: z.string().optional(),
  ipa: z.string().optional(),
  cefr: z.string().optional(),
  searchType: z.string().optional(),
  searchedAt: z.date().or(z.string()),
})

export const SearchHistoryResponseSchema = z.object({
  results: z.array(SearchHistoryItemSchema),
  total: z.number(),
})

export type LexicalItem = z.infer<typeof LexicalItemSchema>
export type Deck = z.infer<typeof DeckSchema>
export type BackendTopic = z.infer<typeof BackendTopicSchema>
export type BackendIpaSymbol = z.infer<typeof BackendIpaSymbolSchema>
export type BackendGrammarPoint = z.infer<typeof BackendGrammarPointSchema>
export type BackendGrammarFormulaDetail = z.infer<typeof BackendGrammarFormulaDetailSchema>
export type ToeicTip = z.infer<typeof ToeicTipSchema>
export type LookupResultItem = z.infer<typeof LookupResultItemSchema>
export type LookupResponse = z.infer<typeof LookupResponseSchema>
export type SearchHistoryItem = z.infer<typeof SearchHistoryItemSchema>
export type SearchHistoryResponse = z.infer<typeof SearchHistoryResponseSchema>
