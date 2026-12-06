// Tiện ích tách đáp án câu ghép ORDERING hỗ trợ các cụm nhiều từ khớp với ordering_items như Web.

/** Tách chuỗi đáp án câu ghép theo danh sách cụm từ gợi ý ưu tiên cụm dài nhất trước. */
export function tokenizeOrderingAnswer(answer: string, bank: string[]): string[] {
  const trimmed = answer.trim()
  if (!trimmed) return []
  if (!bank.length) return trimmed.split(/\s+/)

  const sortedBank = [...bank]
    .map((item, idx) => ({ item: item.trim(), idx }))
    .filter((entry) => entry.item.length > 0)
    .sort((a, b) => b.item.length - a.item.length)

  const usedIndices = new Set<number>()
  const result: string[] = []
  let cursor = trimmed

  while (cursor.length > 0) {
    let matched: { item: string; idx: number } | undefined
    for (const candidate of sortedBank) {
      if (usedIndices.has(candidate.idx)) continue
      if (
        cursor === candidate.item ||
        cursor.startsWith(`${candidate.item} `)
      ) {
        matched = candidate
        break
      }
    }

    if (matched) {
      usedIndices.add(matched.idx)
      result.push(matched.item)
      cursor = cursor.slice(matched.item.length).trimStart()
    } else {
      const spaceIdx = cursor.indexOf(' ')
      if (spaceIdx === -1) {
        result.push(cursor)
        break
      }
      result.push(cursor.slice(0, spaceIdx))
      cursor = cursor.slice(spaceIdx + 1).trimStart()
    }
  }

  return result
}
