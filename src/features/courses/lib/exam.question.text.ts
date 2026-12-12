// Tách tiền tố "[🎧 POST-MINI LISTENING] Câu 2:" khỏi nội dung câu hỏi để hiển thị gọn và suy ra kỹ năng.

export type QuestionSkillTag = 'LISTENING' | 'READING' | null

export function parseExamQuestionText(raw: unknown): { body: string; skill: QuestionSkillTag } {
  let text = String(raw ?? '').trim()
  let skill: QuestionSkillTag = null

  const tagMatch = /^\[([^\]]+)\]\s*/u.exec(text)
  if (tagMatch) {
    const tag = tagMatch[1].toUpperCase()
    skill = tag.includes('LISTENING') ? 'LISTENING' : tag.includes('READING') ? 'READING' : null
    text = text.slice(tagMatch[0].length)
  }
  text = text.replace(/^(câu|question|q)\s*\d+\s*[:.)-]\s*/iu, '').trim()

  return { body: text || String(raw ?? ''), skill }
}
