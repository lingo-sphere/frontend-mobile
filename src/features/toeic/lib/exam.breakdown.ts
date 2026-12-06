// Thống kê theo Part và kỹ năng yếu để gợi ý khóa học (giống Web `toeic.part.breakdown` / `use.toeic.exam`).
export interface PartBreakdownRow {
  part: number
  section: string
  correct: number
  total: number
  accuracy: number
}

const num = (value: unknown) => {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

/** Ưu tiên `part_analysis` của backend; nếu không có thì dùng `part_breakdown` dạng { part: { correct, total } }. */
export function partBreakdownRows(result: Record<string, unknown> | null | undefined): PartBreakdownRow[] {
  if (!result) return []
  const analysis = Array.isArray(result.part_analysis) ? (result.part_analysis as Array<Record<string, unknown>>) : []
  const fromAnalysis = analysis
    .map((row) => {
      const total = num(row.total_questions)
      const correct = num(row.correct_count)
      return {
        part: num(row.part_number),
        section: String(row.section || ''),
        correct,
        total,
        accuracy: row.accuracy_percent != null ? num(row.accuracy_percent) : total ? Math.round((correct / total) * 100) : 0,
      }
    })
    .filter((row) => row.part > 0 && row.total > 0)
  if (fromAnalysis.length) return fromAnalysis.sort((a, b) => a.part - b.part)
  const breakdown =
    result.part_breakdown && typeof result.part_breakdown === 'object'
      ? (result.part_breakdown as Record<string, Record<string, unknown>>)
      : {}
  return Object.entries(breakdown)
    .map(([key, value]) => {
      const total = num(value?.total)
      const correct = num(value?.correct)
      return {
        part: num(String(key).replace(/\D/g, '')),
        section: '',
        correct,
        total,
        accuracy: total ? Math.round((correct / total) * 100) : 0,
      }
    })
    .filter((row) => row.part > 0 && row.total > 0)
    .sort((a, b) => a.part - b.part)
}

/** Kỹ năng yếu: L/R dưới 60% số câu đúng; Speaking/Writing dưới 100/200 điểm. */
export function examWeakSkills(
  rows: PartBreakdownRow[],
  speaking?: number | null,
  writing?: number | null,
): string[] {
  const weak: string[] = []
  const ratio = (section: string, parts: number[]) => {
    const picked = rows.filter((row) => row.section.toUpperCase() === section || (!row.section && parts.includes(row.part)))
    const total = picked.reduce((sum, row) => sum + row.total, 0)
    const correct = picked.reduce((sum, row) => sum + row.correct, 0)
    return total ? correct / total : null
  }
  const listening = ratio('LISTENING', [1, 2, 3, 4])
  const reading = ratio('READING', [5, 6, 7])
  if (listening !== null && listening < 0.6) weak.push('LISTENING')
  if (reading !== null && reading < 0.6) weak.push('READING')
  if (typeof speaking === 'number' && speaking < 100) weak.push('SPEAKING')
  if (typeof writing === 'number' && writing < 100) weak.push('WRITING')
  return weak
}
