// Chọn dữ liệu tự lưu cho bài thi: bỏ đáp án rỗng và đáp án quá lớn (audio base64), như Web (giới hạn 2 MB).
export const MAX_DRAFT_ANSWER_LENGTH = 2 * 1024 * 1024

export interface DraftQuestion {
  id: string
  questionNumber: number
}

export function buildDraftPayload(
  questions: DraftQuestion[],
  answers: Record<number, string>,
  maxLength = MAX_DRAFT_ANSWER_LENGTH,
) {
  return questions
    .filter((q) => {
      const value = answers[q.questionNumber]
      return Boolean(value) && value.length <= maxLength
    })
    .map((q) => ({
      question_id: q.id,
      selected_option: answers[q.questionNumber],
      question_number: q.questionNumber,
    }))
}

/** Bản lưu trên máy không chứa audio để tránh ghi hàng MB vào AsyncStorage sau mỗi lần đổi đáp án. */
export function withoutAudioAnswers(answers: Record<number, string>): Record<number, string> {
  const next: Record<number, string> = {}
  for (const [key, value] of Object.entries(answers))
    if (!String(value).startsWith('data:audio')) next[Number(key)] = value
  return next
}

export const DEFAULT_MIN_WRITING_WORDS = 100

export const countWords = (value?: string) => (value || '').trim().split(/\s+/).filter(Boolean).length
