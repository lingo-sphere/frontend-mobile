// Tiện ích nhãn kỹ năng đọc, nhãn dạng bài, tách đa tài liệu Part 7 và đáp án review (đồng bộ với Web).

import type {
  QuestionOption,
  ReadingAttemptResultEnhanced,
  ReadingQuestion,
  ReadingType,
} from '@/features/practice/types/reading.practice'
import { isOpaqueDimensionKey } from '@/features/progress/utils/progress.sync.utils'
import { tUi } from '@/i18n/ui.text'

export interface ParsedDocumentSection {
  label: string
  title: string
  body: string
}

export interface ParsedMultiDocument {
  intro: string
  sections: ParsedDocumentSection[]
}

export const READING_SKILL_LABELS: Record<string, string> = {
  MAIN_IDEA: 'Ý chính',
  PURPOSE: 'Mục đích đoạn văn',
  DETAIL_INFORMATION: 'Thông tin chi tiết',
  SPECIFIC_INFORMATION: 'Thông tin cụ thể',
  SPECIFIC_DETAIL: 'Chi tiết cụ thể',
  SUMMARY: 'Tóm tắt',
  TITLE_SELECTION: 'Chọn tiêu đề',
  INFERENCE: 'Suy luận',
  IMPLIED_INFORMATION: 'Thông tin hàm ý',
  REFERENCE: 'Tham chiếu',
  VOCABULARY_IN_CONTEXT: 'Từ vựng theo ngữ cảnh',
  PARAPHRASE: 'Diễn giải lại',
  AUTHOR_ATTITUDE: 'Thái độ tác giả',
  CAUSE_AND_EFFECT: 'Nguyên nhân & Kết quả',
  SENTENCE_INSERTION: 'Chèn câu',
  SENTENCE_COMPLETION: 'Hoàn thành câu',
  SENTENCE_ORDERING: 'Sắp xếp câu',
  PARAGRAPH_ORDERING: 'Sắp xếp đoạn văn',
  TEXT_COMPLETION: 'Hoàn thành đoạn văn',
  TRUE_FALSE_NOT_GIVEN: 'Đúng / Sai / Không đề cập',
  MATCHING_INFORMATION: 'Nối thông tin',
  MATCHING_HEADINGS: 'Nối tiêu đề',
  MATCHING_PEOPLE: 'Nối nhân vật',
  PARTS_OF_SPEECH: 'Từ loại',
  VERB_TENSE: 'Thì động từ',
  TASK_CONSTRAINTS: 'Ràng buộc nhiệm vụ',
  READING_COMPREHENSION: 'Đọc hiểu',
  INFO_MATCHING: 'Nối thông tin',
  PARAGRAPH_MATCHING: 'Nối thông tin',
}

export const READING_SKILL_LABELS_EN: Record<string, string> = {
  MAIN_IDEA: 'Main Idea',
  PURPOSE: 'Author Purpose',
  DETAIL_INFORMATION: 'Detail Information',
  SPECIFIC_INFORMATION: 'Specific Information',
  SPECIFIC_DETAIL: 'Specific Detail',
  SUMMARY: 'Summary',
  TITLE_SELECTION: 'Title Selection',
  INFERENCE: 'Inference',
  IMPLIED_INFORMATION: 'Implied Information',
  REFERENCE: 'Reference',
  VOCABULARY_IN_CONTEXT: 'Vocabulary in Context',
  PARAPHRASE: 'Paraphrase',
  AUTHOR_ATTITUDE: 'Author Attitude',
  CAUSE_AND_EFFECT: 'Cause & Effect',
  SENTENCE_INSERTION: 'Sentence Insertion',
  SENTENCE_COMPLETION: 'Sentence Completion',
  SENTENCE_ORDERING: 'Sentence Ordering',
  PARAGRAPH_ORDERING: 'Paragraph Ordering',
  TEXT_COMPLETION: 'Text Completion',
  TRUE_FALSE_NOT_GIVEN: 'True / False / Not Given',
  MATCHING_INFORMATION: 'Matching Information',
  MATCHING_HEADINGS: 'Matching Headings',
  MATCHING_PEOPLE: 'Matching People',
  PARTS_OF_SPEECH: 'Parts of Speech',
  VERB_TENSE: 'Verb Tense',
  TASK_CONSTRAINTS: 'Task Constraints',
  READING_COMPREHENSION: 'Reading Comprehension',
  INFO_MATCHING: 'Information Matching',
  PARAGRAPH_MATCHING: 'Information Matching',
}

export const READING_TYPE_LABELS: Record<ReadingType, string> = {
  PART_6: 'TOEIC Part 6',
  PART_7: 'TOEIC Part 7',
  REAL_WORLD_TASK: 'Nhiệm vụ thực tế',
  INFO_MATCHING: 'Nối thông tin',
}

export const READING_TYPE_LABELS_EN: Record<ReadingType, string> = {
  PART_6: 'TOEIC Part 6',
  PART_7: 'TOEIC Part 7',
  REAL_WORLD_TASK: 'Real-World Task',
  INFO_MATCHING: 'Information Matching',
}

export function formatReadingSkillLabel(exerciseType?: string, isVi = true): string {
  if (!exerciseType || isOpaqueDimensionKey(exerciseType)) return tUi('Câu hỏi đọc hiểu')
  const normalized = exerciseType.trim().toUpperCase().replace(/[\s-]+/g, '_')
  const dict = isVi ? READING_SKILL_LABELS : READING_SKILL_LABELS_EN
  if (dict[normalized]) return dict[normalized]
  return exerciseType
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/^\w/, (char) => char.toUpperCase())
}

export function formatReadingTypeLabel(readingType?: string, isVi = true): string {
  if (!readingType) return 'Reading'
  const normalized = readingType.trim().toUpperCase().replace(/[\s-]+/g, '_')
  const canonical = normalized === 'PARAGRAPH_MATCHING' ? 'INFO_MATCHING' : normalized
  const dict = isVi ? READING_TYPE_LABELS : READING_TYPE_LABELS_EN
  if (canonical in dict) return dict[canonical as ReadingType]
  return readingType.replace(/_/g, ' ')
}

export function parseMultiDocumentSections(content: string): ParsedMultiDocument | null {
  if (!content) return null
  const lines = content.split(/\r?\n/)
  const introLines: string[] = []
  const sections: Array<{ label: string; title: string; bodyLines: string[] }> = []
  let active: { label: string; title: string; bodyLines: string[] } | null = null

  for (const line of lines) {
    const match = /^(DOCUMENT\s+\d+)\s*(?:[—–:-]\s*(.*))?$/i.exec(line.trim())
    if (match) {
      active = { label: match[1].toUpperCase(), title: (match[2] || '').trim(), bodyLines: [] }
      sections.push(active)
    } else if (active) {
      active.bodyLines.push(line)
    } else {
      introLines.push(line)
    }
  }

  if (sections.length < 2) return null
  return {
    intro: introLines.join('\n').trim(),
    sections: sections.map((s) => ({
      label: s.label,
      title: s.title,
      body: s.bodyLines.join('\n').trim(),
    })),
  }
}

export function getQuestionOptions(question?: ReadingQuestion): QuestionOption[] {
  if (!question) return []
  return question.options || question.question_data?.options || []
}

/** Chuyển khóa đáp án (A/B/C/D) thành "A. nội dung" để hiển thị rõ ràng. */
export function describeAnswerKey(question: ReadingQuestion | undefined, key?: string): string {
  const value = (key || '').trim()
  if (!value) return ''
  const option = getQuestionOptions(question).find(
    (opt) => opt.key.toLowerCase() === value.toLowerCase(),
  )
  return option ? `${option.key}. ${option.text}` : value
}

/** Tách văn bản theo chỗ trống [n] của Part 6. */
export function splitPart6Blanks(
  text: string,
): Array<{ type: 'text'; value: string } | { type: 'blank'; number: number }> {
  const parts: Array<{ type: 'text'; value: string } | { type: 'blank'; number: number }> = []
  const regex = /\[(\d+)\]/g
  let last = 0
  let match: RegExpExecArray | null
  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) parts.push({ type: 'text', value: text.slice(last, match.index) })
    parts.push({ type: 'blank', number: parseInt(match[1], 10) })
    last = regex.lastIndex
  }
  if (last < text.length) parts.push({ type: 'text', value: text.slice(last) })
  return parts
}

/** Tìm chỉ số câu hỏi ứng với chỗ trống [n]. */
export function findBlankQuestionIndex(questions: ReadingQuestion[], blankNumber: number): number {
  const index = questions.findIndex(
    (q, i) => q.question_number === blankNumber || i + 1 === blankNumber,
  )
  return index >= 0 ? index : 0
}

export function resolveReviewQuestionResolution(
  question: ReadingQuestion | undefined,
  questionIndex: number,
  result: Pick<ReadingAttemptResultEnhanced, 'answers' | 'wrong_answers'>,
) {
  if (!question) {
    return {
      userAnswer: '',
      correctAnswer: '',
      isCorrect: true,
      explanationVi: undefined as string | undefined,
      explanationEn: undefined as string | undefined,
    }
  }
  const qId = String(question._id || question.id || '')
  const qNumber = question.question_number || questionIndex + 1
  const matchedAnswer = result.answers?.find((a) => qId && String(a.question_id) === qId)
  const matchedWrong = result.wrong_answers?.find((w) => w.question_number === qNumber)

  const userAnswer = matchedAnswer?.user_answer ?? matchedWrong?.user_answer ?? ''
  const correctAnswer =
    matchedAnswer?.correct_answer ||
    matchedWrong?.correct_answer ||
    question.correct_answer ||
    question.question_data?.correct_answer ||
    ''
  const isCorrect =
    matchedAnswer?.is_correct !== undefined
      ? matchedAnswer.is_correct
      : !matchedWrong && (correctAnswer ? userAnswer === correctAnswer : true)
  const explanationVi =
    question.explanation_vi ||
    matchedWrong?.explanation_vi ||
    matchedWrong?.why_correct ||
    question.explanation ||
    matchedWrong?.explanation ||
    question.question_data?.explanation
  const explanationEn =
    question.explanation ||
    matchedWrong?.explanation ||
    matchedWrong?.why_correct ||
    question.question_data?.explanation ||
    question.explanation_vi ||
    matchedWrong?.explanation_vi

  return { userAnswer, correctAnswer, isCorrect, explanationVi, explanationEn }
}
