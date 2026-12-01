// Helper dùng chung cho tiến độ & phân tích lỗi sai trên mobile (đồng bộ logic với web).
import type { TimePeriod, WeaknessAnalysis } from '@/features/progress/types/progress.types'

export const PERIOD_OPTIONS: { value: TimePeriod; labelVi: string; labelEn: string }[] = [
  { value: 'today', labelVi: 'Hôm nay', labelEn: 'Today' },
  { value: '7d', labelVi: '7 ngày', labelEn: '7 days' },
  { value: '30d', labelVi: '30 ngày', labelEn: '30 days' },
  { value: '90d', labelVi: '90 ngày', labelEn: '90 days' },
  { value: 'all', labelVi: 'Tất cả', labelEn: 'All' },
]

export const SKILL_FILTER_OPTIONS: { key: 'all' | 'grammar' | 'reading' | 'listening' | 'writing' | 'speaking' | 'pronunciation'; labelVi: string; labelEn: string }[] = [
  { key: 'all', labelVi: 'Tất cả', labelEn: 'All' },
  { key: 'grammar', labelVi: 'Ngữ pháp', labelEn: 'Grammar' },
  { key: 'reading', labelVi: 'Đọc', labelEn: 'Reading' },
  { key: 'listening', labelVi: 'Nghe', labelEn: 'Listening' },
  { key: 'writing', labelVi: 'Viết', labelEn: 'Writing' },
  { key: 'speaking', labelVi: 'Nói', labelEn: 'Speaking' },
  { key: 'pronunciation', labelVi: 'Ngữ âm', labelEn: 'Pronunciation' },
]

export function getVietnamTodayIso(): string {
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10)
}

export function formatSkillLabel(skill: string, isVi: boolean): string {
  const s = skill.toLowerCase()
  if (s === 'reading') return isVi ? 'Đọc hiểu' : 'Reading'
  if (s === 'listening') return isVi ? 'Nghe hiểu' : 'Listening'
  if (s === 'grammar') return isVi ? 'Ngữ pháp' : 'Grammar'
  if (s === 'writing') return isVi ? 'Viết' : 'Writing'
  if (s === 'speaking') return isVi ? 'Nói' : 'Speaking'
  if (s === 'pronunciation') return isVi ? 'Ngữ âm' : 'Pronunciation'
  return skill
}

export function resolveSkillPracticeRoute(skill: string): string {
  const s = skill.toLowerCase()
  if (s === 'grammar') return '/practice/grammar'
  if (s === 'reading') return '/practice/reading'
  if (s === 'listening') return '/practice/listening'
  if (s === 'writing') return '/practice/writing'
  if (s === 'speaking') return '/practice/speaking'
  if (s === 'pronunciation') return '/vocabulary/ipa'
  return '/practice/mistakes'
}

export function getWeaknessMetrics(item: WeaknessAnalysis) {
  const acc = Math.round(item.accuracy_rate ?? item.accuracy ?? 0)
  const total = item.total_attempts ?? item.questions ?? item.attempts ?? 0
  const wrongCount = Math.round((total * Math.max(0, 100 - acc)) / 100)
  return { acc, total, wrongCount }
}

export function getWeaknessTitle(item: WeaknessAnalysis, isVi: boolean): string {
  if (isVi && item.grammar_knowledge?.name_vi) return item.grammar_knowledge.name_vi
  if (!isVi && item.grammar_knowledge?.name_en) return item.grammar_knowledge.name_en
  return item.topic_name || item.dimension_name || formatSkillLabel(item.skill, isVi)
}

export function sortWeaknessesByWrongCount(list: WeaknessAnalysis[]): WeaknessAnalysis[] {
  return [...list].sort((a, b) => {
    const mA = getWeaknessMetrics(a)
    const mB = getWeaknessMetrics(b)
    if (mB.wrongCount !== mA.wrongCount) return mB.wrongCount - mA.wrongCount
    return mA.acc - mB.acc
  })
}
