// Tiện ích xác định chế độ ẩn nội dung chữ cho câu hỏi nghe TOEIC Part 1 và Part 2 khi đang làm bài.
export type ListeningMaskMode = 'part1' | 'part2' | null

export interface ListeningMaskInput {
  partNumber?: number | string
  skillType?: string
  hasAudio?: boolean
  hasImage?: boolean
  questionText?: string
}

export function getListeningMaskMode(input: ListeningMaskInput): ListeningMaskMode {
  const skill = String(input.skillType || '').toUpperCase()
  const rawPart = input.partNumber
  const partStr = String(rawPart ?? '').toLowerCase()

  if (
    skill === 'WRITING' ||
    skill === 'SPEAKING' ||
    partStr.includes('writ') ||
    partStr.includes('speak')
  ) {
    return null
  }

  const numericPart =
    typeof rawPart === 'number'
      ? rawPart
      : typeof rawPart === 'string' && /^\d+$/.test(rawPart.trim())
        ? Number(rawPart.trim())
        : undefined

  if (numericPart === 1) return 'part1'
  if (numericPart === 2) return 'part2'
  if (numericPart !== undefined && numericPart >= 3) return null

  const text = String(input.questionText || '')
  if (
    input.hasAudio &&
    input.hasImage &&
    /\[part\s*1\]|listen to the (four )?statements|describes the picture|describes what you see|look at the (picture|photograph)/i.test(
      text,
    )
  ) {
    return 'part1'
  }

  if (
    input.hasAudio &&
    !input.hasImage &&
    /\[part\s*2\]|listen.*(select|choose) the best response/i.test(text)
  ) {
    return 'part2'
  }

  return null
}
