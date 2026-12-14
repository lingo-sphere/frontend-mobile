// Tiện ích tổng hợp điểm TOEIC chuẩn ETS tách riêng L&R (/990) và S&W (/400) và nhận diện câu trả lời kỹ năng Speaking/Writing.
import { isAudioUrl, isImageUrl, resolveMediaUrl } from '@/lib/media.utils'

const toFiniteNumber = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null

export function formatExamDuration(seconds: unknown): string | null {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return null
  const total = Math.floor(seconds)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

export interface ExamScoreSummary {
  lrTotal: number | null
  lrMax: 990
  swTotal: number | null
  swMax: 400
  is4Skills: boolean
  speaking: number | null
  writing: number | null
  /** Điểm L&R chính (/990), giữ alias `total` tương thích với các màn gọi hiện có. */
  total: number | null
  label: string
}

export function examScoreSummary(value: Record<string, unknown>): ExamScoreSummary {
  const listening = toFiniteNumber(value.listening_scaled_score) ?? toFiniteNumber(value.listening_score)
  const reading = toFiniteNumber(value.reading_scaled_score) ?? toFiniteNumber(value.reading_score)
  const rawLr =
    toFiniteNumber(value.total_scaled_score) ??
    toFiniteNumber(value.total_score) ??
    (listening !== null || reading !== null ? (listening ?? 0) + (reading ?? 0) : null)

  const lrTotal = rawLr !== null ? Math.min(990, Math.max(0, rawLr)) : null
  const speaking = toFiniteNumber(value.speaking_scaled_score)
  const writing = toFiniteNumber(value.writing_scaled_score)
  const explicitSw = toFiniteNumber(value.sw_total_scaled_score)

  const skillsFlag = String(value.skills_enabled || value.placement_type || '').toUpperCase()
  const is4Skills = Boolean(
    speaking !== null ||
      writing !== null ||
      explicitSw !== null ||
      skillsFlag === 'ALL' ||
      skillsFlag === '4SKILLS' ||
      skillsFlag === 'LRSW',
  )

  const swTotal = explicitSw !== null
    ? Math.min(400, Math.max(0, explicitSw))
    : speaking !== null && writing !== null
      ? Math.min(400, Math.max(0, speaking + writing))
      : null

  const label = is4Skills
    ? `L&R ${lrTotal ?? '—'}/990 • S&W ${swTotal ?? '—'}/400`
    : `${lrTotal ?? '—'}/990`

  return {
    lrTotal,
    lrMax: 990,
    swTotal,
    swMax: 400,
    is4Skills,
    speaking,
    writing,
    total: lrTotal,
    label,
  }
}

export function resolveExamResultStats(result: Record<string, unknown> | null | undefined) {
  const r = result || {}
  const correct = toFiniteNumber(r.correct_questions) ?? toFiniteNumber(r.total_correct) ?? 0
  const incorrect = toFiniteNumber(r.incorrect_questions) ?? toFiniteNumber(r.total_incorrect) ?? 0
  const skipped = toFiniteNumber(r.skipped_questions) ?? toFiniteNumber(r.total_skipped) ?? 0
  const total = toFiniteNumber(r.total_questions) ?? correct + incorrect + skipped
  const rawAcc = toFiniteNumber(r.accuracy_percent)
  const computedAcc = total > 0 ? Math.round((correct / total) * 100) : 0
  const accuracyPercent =
    rawAcc !== null && (rawAcc > 0 || correct === 0) ? Math.round(rawAcc) : computedAcc

  return {
    correct,
    incorrect,
    skipped,
    total,
    accuracyPercent,
  }
}

/** Tách riêng audioUrl và imageUrl từ câu hỏi/đáp án, tránh hiển thị file âm thanh `media_url` như khung ảnh lỗi. */
export function extractQuestionMediaUrls(
  questionObj: Record<string, unknown>,
  answerObj?: Record<string, unknown>,
): { audioUrl?: string; imageUrl?: string } {
  const rawMedia = String(questionObj.media_url || answerObj?.media_url || '').trim()
  const explicitAudio = String(questionObj.audio_url || answerObj?.audio_url || '').trim()
  const explicitImage = String(questionObj.image_url || answerObj?.image_url || '').trim()

  const rawAudio = explicitAudio || (rawMedia && isAudioUrl(rawMedia) ? rawMedia : '')
  const rawImage =
    explicitImage && !isAudioUrl(explicitImage)
      ? explicitImage
      : rawMedia && !isAudioUrl(rawMedia) && isImageUrl(rawMedia)
        ? rawMedia
        : ''

  return {
    audioUrl: rawAudio ? resolveMediaUrl(rawAudio) : undefined,
    imageUrl: rawImage ? resolveMediaUrl(rawImage) : undefined,
  }
}

export function isExamSkillAnswer(value: Record<string, unknown>) {
  const question = (
    value.question_id && typeof value.question_id === 'object' ? value.question_id : {}
  ) as Record<string, unknown>
  return (
    value.ai_score != null ||
    Boolean(value.ai_feedback) ||
    isAudioUrl(String(value.selected_option || '')) ||
    ['SPEAKING', 'WRITING', 'ESSAY'].includes(
      String(value.skill_type || question.skill_type || question.question_type || '').toUpperCase(),
    )
  )
}
