// Chuẩn hóa hiển thị định nghĩa, cấu trúc dùng từ và phiên âm IPA khớp với Web và Backend.
export interface MeaningTextFields {
  definition_vi?: string
  definition_en?: string
  short_meaning_vi?: string
}

export interface MeaningPresentation {
  definition: string
  english: string
  patterns: string[]
}

function normalizeComparable(text: string): string {
  return text
    .trim()
    .replace(/[.!?]+$/, '')
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase()
}

export function getMeaningPresentation(
  meaning: MeaningTextFields,
  fallbackPatterns: string[] = [],
): MeaningPresentation {
  const full =
    meaning.definition_vi?.trim() ||
    meaning.short_meaning_vi?.trim() ||
    meaning.definition_en?.trim() ||
    ''
  const [definition, ...usage] = full.split(/\s*Cấu trúc:\s*/i)
  const inlinePatterns = usage
    .join(' ')
    .replace(/\.$/, '')
    .split(';')
    .map((text) => text.trim())
    .filter(Boolean)
  const english = meaning.definition_en?.trim() || ''
  const repeated = [full, definition, meaning.short_meaning_vi || ''].some(
    (text) => normalizeComparable(text) === normalizeComparable(english),
  )

  return {
    definition: definition.trim(),
    english: repeated ? '' : english,
    patterns: [
      ...new Set(inlinePatterns.length > 0 ? inlinePatterns : fallbackPatterns),
    ],
  }
}

export function normalizeIpaPronunciation(
  rawIpa?: string | null,
  word?: string | null,
): string {
  const raw = (rawIpa || '').trim().replace(/^\/+|\/+$/g, '').trim()
  if (!raw) return ''
  if (!/\/\s*\([^)]+\)\s*\//.test(raw)) return raw
  const lowerWord = String(word || '').trim().toLowerCase()
  const variantRegex = /\(([^)]+)\)\s*\/([^/]+?)(?=\/|\s*\(|$)/g
  let match: RegExpExecArray | null
  while ((match = variantRegex.exec(raw)) !== null) {
    const variants = match[1].split(/[,;]/).map((v) => v.trim().toLowerCase())
    const ipa = match[2].trim().replace(/^\/+|\/+$/g, '').trim()
    if (ipa && variants.includes(lowerWord)) return ipa
  }
  return raw.split(/\s*\/\s*\(/)[0].trim().replace(/^\/+|\/+$/g, '').trim() || raw
}
