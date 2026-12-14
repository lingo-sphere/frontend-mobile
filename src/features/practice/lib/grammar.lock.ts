// Tiện ích nhận diện chủ điểm ngữ pháp bị khóa và tạo thông báo hướng dẫn mở khóa cho Mobile.
import type { GrammarTopicItem } from '@/features/practice/types/grammar.practice'

export function getPreviousGrammarLevel(cefrLevel?: string | null): string {
  const upper = (cefrLevel || '').trim().toUpperCase()
  if (upper === 'A2') return 'A1'
  if (upper === 'B1') return 'A2'
  if (upper === 'B2') return 'B1'
  if (upper === 'C1') return 'B2'
  return ''
}

export function resolveTargetGrammarTopic(
  topics: GrammarTopicItem[],
  target: {
    grammarKnowledgeId?: string | null
    topicCode?: string | null
    topicName?: string | null
  },
): GrammarTopicItem | undefined {
  const id = (target.grammarKnowledgeId || '').trim()
  if (id) {
    const byId = topics.find((t) => t._id === id)
    if (byId) return byId
  }

  const code = (target.topicCode || '').trim().toLowerCase()
  if (code) {
    const byCode = topics.find(
      (t) =>
        t.code?.toLowerCase() === code ||
        t.name_en?.toLowerCase() === code ||
        t.name_vi?.toLowerCase() === code,
    )
    if (byCode) return byCode
  }

  const name = (target.topicName || '').trim().toLowerCase()
  if (name) {
    return topics.find(
      (t) =>
        t.name_vi?.toLowerCase() === name ||
        t.name_en?.toLowerCase() === name ||
        t.name_vi?.toLowerCase().includes(name) ||
        t.name_en?.toLowerCase().includes(name),
    )
  }

  return undefined
}

export function buildLockedGrammarUnlockMessage(
  topic: Pick<GrammarTopicItem, 'name_vi' | 'name_en' | 'cefr_level'>,
  isVietnamese = true,
): string {
  const level = (topic.cefr_level || '').trim().toUpperCase()
  const prevLevel = getPreviousGrammarLevel(level)
  const name =
    (isVietnamese ? topic.name_vi || topic.name_en : topic.name_en || topic.name_vi) || ''
  if (isVietnamese) {
    return `Chủ điểm ngữ pháp "${name}"${level ? ` (cấp độ ${level})` : ''} chưa được mở khóa. Bạn cần học và hoàn thành ít nhất 80% chủ điểm cùng 80% độ chính xác ở ${prevLevel ? `cấp độ ${prevLevel}` : 'cấp độ trước đó'} để mở khóa luyện tập.`
  }
  return `Grammar topic "${name}"${level ? ` (${level})` : ''} is locked. Study and complete at least 80% of topics with 80% accuracy in ${prevLevel ? `level ${prevLevel}` : 'the previous level'} to unlock it for practice.`
}
