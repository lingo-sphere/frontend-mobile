// Chấm và phân loại câu ôn trong Sổ tay lỗi sai (cùng quy tắc với Web `mistake.review.modal.tsx`).
import type { UserMistakeItem } from '@/features/practice/types/mistake'

export type MistakeQuestionType = 'MULTIPLE_CHOICE' | 'FILL_BLANK' | 'ORDERING'

export const normalizeString = (value: string) => (value || '').trim().toLowerCase()

export const normalizePunctuation = (value: string) =>
  normalizeString(value)
    .replace(/[.,!?;:'"()]/g, '')
    .replace(/\s+/g, ' ')

export function isMatchingAnswer(option: string, optionIndex: number, target: string): boolean {
  if (!target) return false
  const trimmed = target.trim()
  if (trimmed.toUpperCase() === String.fromCharCode(65 + optionIndex)) return true
  return option.trim().toLowerCase() === trimmed.toLowerCase()
}

export function resolveMistakeQuestionType(item: UserMistakeItem): MistakeQuestionType {
  const explicit = item.question_type || item.classification_snapshot?.question_type
  if (explicit === 'ORDERING') return 'ORDERING'
  if (explicit === 'FILL_BLANK' || explicit === 'SHORT_ANSWER') return 'FILL_BLANK'
  if (explicit === 'MULTIPLE_CHOICE') return 'MULTIPLE_CHOICE'
  if (item.ordering_items?.length) return 'ORDERING'
  if (item.options?.length) return 'MULTIPLE_CHOICE'
  if (item.question_text?.includes('/') && !item.question_text.includes('(')) return 'ORDERING'
  return 'FILL_BLANK'
}

export function mistakeOrderingItems(item: UserMistakeItem): string[] {
  if (item.ordering_items?.length) return item.ordering_items
  if (resolveMistakeQuestionType(item) === 'ORDERING' && item.question_text?.includes('/'))
    return item.question_text
      .split('/')
      .map((word) => word.trim())
      .filter(Boolean)
  return []
}

export function gradeMistakeAnswer(
  item: UserMistakeItem,
  type: MistakeQuestionType,
  answer: string,
): boolean {
  if (type === 'MULTIPLE_CHOICE') {
    const index = item.options.findIndex((option) => option === answer)
    return isMatchingAnswer(answer, index, item.correct_answer)
  }
  if (type === 'ORDERING')
    return normalizePunctuation(answer) === normalizePunctuation(item.correct_answer)
  const alternatives = Array.isArray(item.question_data?.alternative_answers)
    ? item.question_data.alternative_answers
    : []
  return (
    normalizeString(answer) === normalizeString(item.correct_answer) ||
    normalizePunctuation(answer) === normalizePunctuation(item.correct_answer) ||
    alternatives.some(
      (alt) =>
        normalizeString(alt) === normalizeString(answer) ||
        normalizePunctuation(alt) === normalizePunctuation(answer),
    )
  )
}
