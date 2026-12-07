// Định nghĩa kiểu dữ liệu cho phiên học từ vựng tương tác và kết quả học tập trên ứng dụng di động

export type ExerciseMode =
  | 'FLASHCARD'
  | 'MULTIPLE_CHOICE'
  | 'REVERSE'
  | 'TYPE_WORD'
  | 'LISTEN_TYPE'
  | 'CONTEXT'
  | 'SMART_ADAPTIVE'

export interface QuestionPrompt {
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

export interface QuestionOption {
  id: string
  text: string
  word?: string
  meaning_vi?: string
}

export interface FeedbackState {
  result: 'CORRECT' | 'NEAR_CORRECT' | 'INCORRECT'
  is_correct: boolean
  is_near_correct: boolean
  correct_answer: string
  meaning_vi?: string
  message?: string
  is_recovery?: boolean
  is_recovered?: boolean
}

export interface SkillBreakdown {
  meaning: number | null
  spelling: number | null
  listening: number | null
  context: number | null
}

export interface WeakVocabularyItem {
  id: string
  word: string
  meaningVi?: string
  ipa?: string
}

export interface LearningResult {
  totalWords: number
  totalItems?: number
  correctAnswers: number
  firstTryCorrectCount?: number
  recoveredCount?: number
  firstTryAccuracy?: number
  assessmentType?: 'TESTED' | 'SELF_REPORTED' | string
  accuracy: number
  durationSeconds?: number
  skillBreakdown: SkillBreakdown
  weakWords: WeakVocabularyItem[]
}

