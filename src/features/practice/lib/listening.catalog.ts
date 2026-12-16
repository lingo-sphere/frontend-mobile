import type { ListeningTabType } from '@/features/practice/types/listening.practice'

export const LISTENING_SUBTYPES: Record<
  ListeningTabType,
  { value: string; vi: string; en: string }[]
> = {
  PART_1: [
    { value: 'SINGLE_PERSON', vi: 'Một người', en: 'Single person' },
    { value: 'MULTIPLE_PEOPLE', vi: 'Nhiều người', en: 'Multiple people' },
    { value: 'OBJECT', vi: 'Đồ vật', en: 'Objects' },
    { value: 'SCENE', vi: 'Khung cảnh', en: 'Scenes' },
  ],
  PART_2: [
    { value: 'WH', vi: 'Câu hỏi Wh-', en: 'Wh- questions' },
    { value: 'YES_NO', vi: 'Câu hỏi Yes/No', en: 'Yes/No questions' },
    { value: 'CHOICE', vi: 'Câu hỏi lựa chọn', en: 'Choice questions' },
    { value: 'TAG', vi: 'Câu hỏi đuôi', en: 'Tag questions' },
    { value: 'REQUEST', vi: 'Yêu cầu / lời mời', en: 'Requests / invitations' },
    { value: 'SUGGEST', vi: 'Đề nghị', en: 'Suggestions' },
  ],
  PART_3: [
    { value: 'BUSINESS', vi: 'Công việc & Kinh doanh', en: 'Business' },
    { value: 'SOCIAL', vi: 'Giao tiếp xã hội', en: 'Social' },
    { value: 'SERVICE', vi: 'Dịch vụ & Mua sắm', en: 'Service' },
    { value: 'TECHNICAL', vi: 'Kỹ thuật', en: 'Technical' },
    { value: 'GENERAL', vi: 'Tổng hợp', en: 'General' },
  ],
  PART_4: [
    { value: 'ANNOUNCEMENT', vi: 'Thông báo', en: 'Announcements' },
    { value: 'NEWS_REPORT', vi: 'Bản tin', en: 'News reports' },
    { value: 'TALK_SPEECH', vi: 'Bài phát biểu', en: 'Speeches' },
    { value: 'ADVERTISEMENT', vi: 'Quảng cáo', en: 'Advertisements' },
    { value: 'INSTRUCTION', vi: 'Hướng dẫn', en: 'Instructions' },
  ],
  DICTATION: [],
  TOPIC: [],
}

// Normalize both legacy Mistake Vault links and current session links.
export function listeningKindFromParams(params: {
  kind?: string | string[]
  part?: string | string[]
  tab?: string | string[]
  exercise_type?: string | string[]
  context_id?: string | string[]
  grammar_knowledge_id?: string | string[]
}): import('../types/listening.lifecycle').ListeningKind {
  const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] || '' : value || '')
  const explicit = (first(params.kind) || first(params.part) || first(params.tab))
    .toUpperCase()
    .replace(/^PART_?/, '')
  if (/^[1-4]$/.test(explicit))
    return `part${explicit}` as import('../types/listening.lifecycle').ListeningKind
  if (explicit === 'DICTATION') return 'dictation'
  const kinds: Record<string, import('../types/listening.lifecycle').ListeningKind> = {
    PICTURE_DESCRIPTION: 'part1',
    QUESTION_RESPONSE: 'part2',
    CONVERSATION: 'part3',
    SHORT_CONVERSATION: 'part3',
    SHORT_TALK: 'part4',
    DICTATION: 'dictation',
    PART_1: 'part1',
    PART_2: 'part2',
    PART_3: 'part3',
    PART_4: 'part4',
    LISTENING_PART_1: 'part1',
    LISTENING_PART_2: 'part2',
    LISTENING_PART_3: 'part3',
    LISTENING_PART_4: 'part4',
    TOEIC_PART_1: 'part1',
    TOEIC_PART_2: 'part2',
    TOEIC_PART_3: 'part3',
    TOEIC_PART_4: 'part4',
  }
  return kinds[first(params.exercise_type).toUpperCase()] || (first(params.context_id) || first(params.grammar_knowledge_id) ? 'part2' : 'part1')
}
