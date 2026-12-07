// Nhãn, icon và màu nhận diện cho danh mục bài luyện Speaking.
import {
  AudioLines,
  BookOpen,
  CircleHelp,
  Compass,
  Flame,
  Gauge,
  Image,
  Layers,
  Lightbulb,
  ListChecks,
  MessagesSquare,
  Mic,
  Sprout,
  type LucideIcon,
} from 'lucide-react-native'

export const speakingParts = [
  { id: 'ALL', vi: 'Tất cả Parts', en: 'All parts', icon: Layers },
  { id: 1, vi: 'Đọc to văn bản', en: 'Read aloud', icon: BookOpen },
  { id: 2, vi: 'Miêu tả tranh', en: 'Describe a picture', icon: Image },
  {
    id: 3,
    vi: 'Trả lời câu hỏi',
    en: 'Answer questions',
    icon: MessagesSquare,
  },
  {
    id: 4,
    vi: 'Thông tin cho trước',
    en: 'Provided information',
    icon: ListChecks,
  },
  { id: 5, vi: 'Bày tỏ quan điểm', en: 'Express an opinion', icon: Lightbulb },
] as const

export const speakingTypes = [
  { id: 'ALL', vi: 'Tất cả dạng bài', en: 'All types', icon: Layers },
  { id: 'READ_ALOUD', vi: 'Đọc to', en: 'Read aloud', icon: BookOpen },
  { id: 'DESCRIBE_PICTURE', vi: 'Tả tranh', en: 'Picture', icon: Image },
  {
    id: 'SHORT_DIALOGUE',
    vi: 'Hội thoại',
    en: 'Dialogue',
    icon: MessagesSquare,
  },
  { id: 'ANSWER_QUESTION', vi: 'Hỏi đáp', en: 'Questions', icon: CircleHelp },
  { id: 'OPINION_RESPONSE', vi: 'Quan điểm', en: 'Opinion', icon: Lightbulb },
  { id: 'TOPIC', vi: 'Chủ đề tự do', en: 'Free topic', icon: Compass },
  {
    id: 'RESPOND_SITUATION',
    vi: 'Tình huống',
    en: 'Situation',
    icon: MessagesSquare,
  },
  { id: 'PRONUNCIATION', vi: 'Phát âm', en: 'Pronunciation', icon: Mic },
  { id: 'SHADOWING', vi: 'Nói đuổi', en: 'Shadowing', icon: AudioLines },
] as const

export const speakingDifficulties = [
  { id: 'ALL', vi: 'Mọi độ khó', en: 'All levels', icon: Gauge },
  { id: 'EASY', vi: 'Dễ', en: 'Easy', icon: Sprout },
  { id: 'MEDIUM', vi: 'Vừa', en: 'Medium', icon: Gauge },
  { id: 'HARD', vi: 'Khó', en: 'Hard', icon: Flame },
] as const

export const speakingCefrLevels = [
  { id: 'ALL', vi: 'Mọi CEFR', en: 'All CEFR' },
  { id: 'A1', vi: 'A1', en: 'A1' },
  { id: 'A2', vi: 'A2', en: 'A2' },
  { id: 'B1', vi: 'B1', en: 'B1' },
  { id: 'B2', vi: 'B2', en: 'B2' },
  { id: 'C1', vi: 'C1', en: 'C1' },
  { id: 'C2', vi: 'C2', en: 'C2' },
] as const

export type SpeakingPartFilter = (typeof speakingParts)[number]['id']
export type SpeakingTypeFilter = (typeof speakingTypes)[number]['id']
export type SpeakingLevelFilter = (typeof speakingDifficulties)[number]['id']
export type SpeakingCefrFilter = (typeof speakingCefrLevels)[number]['id']

interface ExerciseAppearance {
  vi: string
  en: string
  icon: LucideIcon
  color: string
  background: string
}

const appearances: Record<string, ExerciseAppearance> = {
  READ_ALOUD: {
    vi: 'Đọc to',
    en: 'Read aloud',
    icon: BookOpen,
    color: '#2563EB',
    background: 'bg-blue-500/10',
  },
  DESCRIBE_PICTURE: {
    vi: 'Tả tranh',
    en: 'Describe a picture',
    icon: Image,
    color: '#059669',
    background: 'bg-emerald-500/10',
  },
  SHORT_DIALOGUE: {
    vi: 'Hội thoại',
    en: 'Dialogue',
    icon: MessagesSquare,
    color: '#7C3AED',
    background: 'bg-violet-500/10',
  },
  ANSWER_QUESTION: {
    vi: 'Hỏi đáp',
    en: 'Questions',
    icon: CircleHelp,
    color: '#4F46E5',
    background: 'bg-indigo-500/10',
  },
  OPINION_RESPONSE: {
    vi: 'Quan điểm',
    en: 'Opinion',
    icon: Lightbulb,
    color: '#D97706',
    background: 'bg-amber-500/10',
  },
  TOPIC: {
    vi: 'Chủ đề tự do',
    en: 'Free topic',
    icon: Compass,
    color: '#0891B2',
    background: 'bg-cyan-500/10',
  },
  RESPOND_SITUATION: {
    vi: 'Phản hồi tình huống',
    en: 'Respond to a situation',
    icon: MessagesSquare,
    color: '#7C3AED',
    background: 'bg-violet-500/10',
  },
  PRONUNCIATION: {
    vi: 'Phát âm',
    en: 'Pronunciation',
    icon: Mic,
    color: '#DB2777',
    background: 'bg-pink-500/10',
  },
  SHADOWING: {
    vi: 'Luyện nói đuổi',
    en: 'Shadowing',
    icon: AudioLines,
    color: '#0891B2',
    background: 'bg-cyan-500/10',
  },
  REPEAT_AFTER_AUDIO: {
    vi: 'Nghe và nhắc lại',
    en: 'Listen and repeat',
    icon: AudioLines,
    color: '#0891B2',
    background: 'bg-cyan-500/10',
  },
  SHADOW_SPEAKING: {
    vi: 'Luyện nói đuổi',
    en: 'Shadow speaking',
    icon: AudioLines,
    color: '#0891B2',
    background: 'bg-cyan-500/10',
  },
}

export function getSpeakingAppearance(type: string): ExerciseAppearance {
  return (
    appearances[type] ?? {
      vi: type,
      en: type,
      icon: Mic,
      color: '#64748B',
      background: 'bg-surfaceSubtle',
    }
  )
}

export function getSpeakingDifficulty(level: string, vi: boolean) {
  const item = speakingDifficulties.find(
    (option) => option.id === level.toUpperCase() && option.id !== 'ALL',
  )
  return {
    label: item ? (vi ? item.vi : item.en) : level,
    icon: item?.icon ?? Gauge,
    color:
      level.toUpperCase() === 'EASY'
        ? '#059669'
        : level.toUpperCase() === 'HARD'
        ? '#E11D48'
        : '#D97706',
  }
}
