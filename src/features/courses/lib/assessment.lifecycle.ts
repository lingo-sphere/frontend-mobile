export function remainingAssessmentSeconds(deadline: string | null, now = Date.now()) {
  if (!deadline) return 0
  const end = Date.parse(deadline)
  return Number.isFinite(end) && Number.isFinite(now) ? Math.max(0, Math.ceil((end - now) / 1000)) : 0
}

export type AssessmentSkill = 'SPEAKING' | 'WRITING'

/** Chỉ yêu cầu những kỹ năng S/W thực sự có trong đề của phiên thi khóa học. */
export function requiredAssessmentSkills(prompts: {
  speaking?: string | null
  writing?: string | null
}): AssessmentSkill[] {
  const required: AssessmentSkill[] = []
  if (typeof prompts.speaking === 'string' ? prompts.speaking.trim().length > 0 : Boolean(prompts.speaking)) {
    required.push('SPEAKING')
  }
  if (typeof prompts.writing === 'string' ? prompts.writing.trim().length > 0 : Boolean(prompts.writing)) {
    required.push('WRITING')
  }
  return required
}

export type AssessmentTaskCounts = { speaking?: number; writing?: number }

const taskCountFor = (skill: AssessmentSkill, counts?: AssessmentTaskCounts) =>
  Math.max(1, Math.floor(Number((skill === 'SPEAKING' ? counts?.speaking : counts?.writing) || 1)))

/** Số câu (task) khác nhau của một kỹ năng đã có bài nộp, tuỳ chọn lọc theo trạng thái. */
export function countSkillTaskSubmissions(
  submissions: Array<{ skill: string; status?: string; task_index?: number | null }>,
  skill: AssessmentSkill,
  statuses?: string[],
): number {
  const indexes = new Set<number>()
  for (const item of submissions) {
    if (item.skill !== skill) continue
    if (statuses && !statuses.includes(String(item.status))) continue
    indexes.add(Number(item.task_index || 0))
  }
  return indexes.size
}

/** Danh sách kỹ năng bắt buộc chưa nộp đủ tất cả các câu (tránh chặn khi đề chỉ có Speaking hoặc chỉ có Writing). */
export function missingRequiredAssessmentSkills(
  prompts: { speaking?: string | null; writing?: string | null },
  submissions: Array<{ skill: string; task_index?: number | null }>,
  taskCounts?: AssessmentTaskCounts,
): AssessmentSkill[] {
  const required = requiredAssessmentSkills(prompts)
  return required.filter(
    (skill) => countSkillTaskSubmissions(submissions, skill) < taskCountFor(skill, taskCounts),
  )
}

/** Kiểm tra tất cả kỹ năng bắt buộc trong bài thi đã chấm xong (AI hoặc giáo viên). */
export function areRequiredAssessmentSkillsGraded(
  prompts: { speaking?: string | null; writing?: string | null },
  submissions: Array<{ skill: string; status: string; task_index?: number | null }>,
  taskCounts?: AssessmentTaskCounts,
): boolean {
  const required = requiredAssessmentSkills(prompts)
  if (required.length === 0) return false
  return required.every(
    (skill) =>
      countSkillTaskSubmissions(submissions, skill, ['AI_GRADED', 'TEACHER_REVIEWED']) >=
      taskCountFor(skill, taskCounts),
  )
}

export interface AssessmentQuestion {
  id: string
  questionNumber: number
  questionText: string
  options: Array<{ key: string; text: string }>
  correctAnswer?: string
  explanation?: string
  category?: string
  partNumber?: number | string
  skillType?: string
  imageUrl?: string
  audioUrl?: string
}

export function assessmentAnswers(questions: AssessmentQuestion[], answers: Record<number, string>) {
  return questions.map((q, index) => ({
    question_index: index,
    question_id: q.id,
    selected_index: q.options.findIndex(option => option.key === answers[q.questionNumber]),
  }))
}

const AUDIO_URL = /\.(mp3|wav|ogg|m4a|aac)(\?.*)?$/i
const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined)

export function assessmentQuestions(rows: Array<Record<string, unknown>>): AssessmentQuestion[] {
  return rows.map((q, index) => ({
    id: String(q._id || q.id || index), questionNumber: index + 1,
    questionText: String(q.question_text || q.prompt || q.question_text_en || ''),
    options: (Array.isArray(q.options) ? q.options : []).map((option, i) => {
      const key = String.fromCharCode(65 + i)
      if (typeof option === 'string') return { key, text: option }
      const value = (option || {}) as Record<string, unknown>
      return { key: String(value.key || key), text: String(value.text || value.text_en || value.label || value.content || '') }
    }),
    skillType: typeof q.skill_type === 'string' ? q.skill_type : undefined,
    partNumber: typeof q.part_number === 'number' || typeof q.part_number === 'string' ? q.part_number : undefined,
    correctAnswer: text(q.correct_answer) ?? text(q.correct_option),
    explanation: text(q.explanation),
    category: text(q.category),
    ...assessmentMedia(q),
  }))
}

/** Giống Web: media_url là audio nếu có đuôi/đường dẫn audio, ngược lại là ảnh. */
export function assessmentMedia(q: Record<string, unknown>): { audioUrl?: string; imageUrl?: string } {
  const media = text(q.media_url)
  const mediaIsAudio = Boolean(
    media && (AUDIO_URL.test(media) || media.includes('audio') || media.includes('quiz-audio')),
  )
  return {
    audioUrl: text(q.audio_url) ?? (mediaIsAudio ? media : undefined),
    imageUrl: text(q.image_url) ?? (!mediaIsAudio ? media : undefined),
  }
}

/** Audio dùng chung của cả bài thi (Challenge/Post-mini theo chương, Final theo khóa học). */
export function sharedAssessmentAudio(
  examType: string,
  course: Record<string, unknown> | null | undefined,
  module: Record<string, unknown> | null | undefined,
  questions: Array<Record<string, unknown>> = [],
): string | undefined {
  const fromQuestions = questions
    .map((q) => text(q.media_url))
    .find((url) => url && AUDIO_URL.test(url))
  if (examType === 'final-test') return text(course?.final_test_audio_url) ?? fromQuestions
  return (
    text(module?.challenge_audio_url) ??
    text(module?.test_audio_url) ??
    text(module?.audio_url) ??
    fromQuestions
  )
}
const SKILL_LABELS: Record<string, { vi: string; en: string }> = {
  LISTENING: { vi: 'Nghe', en: 'Listening' },
  READING: { vi: 'Đọc', en: 'Reading' },
  SPEAKING: { vi: 'Nói', en: 'Speaking' },
  WRITING: { vi: 'Viết', en: 'Writing' },
}

export function skillLabel(skill: string, vi: boolean): string {
  const entry = SKILL_LABELS[String(skill).toUpperCase()]
  return entry ? (vi ? entry.vi : entry.en) : skill
}

/** Điểm sàn từng kỹ năng: đạt khi điểm kỹ năng >= điểm sàn (thang 0-100 của bài khóa học, không phải thang TOEIC). */
export function skillFloorRows(
  scores: Record<string, number>,
  floors: Record<string, number>,
): Array<{ skill: string; floor: number; score: number | null; met: boolean | null }> {
  return Object.entries(floors).map(([skill, floor]) => {
    const found = Object.entries(scores).find(([key]) => key.toUpperCase() === skill.toUpperCase())
    const score = found ? Number(found[1]) : null
    return { skill, floor, score, met: score === null ? null : score >= floor }
  })
}
/** Backend từ chối audio base64 trên ~11 MB; kiểm tra trước khi gửi để báo lỗi rõ ràng. */
export const MAX_SKILL_AUDIO_LENGTH = 11 * 1024 * 1024

export const countAssessmentWords = (value?: string) =>
  (value || '').trim().split(/\s+/).filter(Boolean).length

export function wordLimitStatus(
  count: number,
  min?: number,
  max?: number,
): 'ok' | 'below' | 'above' {
  if (max && count > max) return 'above'
  if (min && count > 0 && count < min) return 'below'
  return 'ok'
}

const SKILL_STATUS_LABELS: Record<string, { vi: string; en: string }> = {
  PENDING: { vi: 'Đang chờ chấm', en: 'Waiting to be graded' },
  PROCESSING: { vi: 'AI đang chấm', en: 'AI is grading' },
  AI_GRADED: { vi: 'AI đã chấm', en: 'Graded by AI' },
  WAITING_TEACHER: { vi: 'AI đang tiếp tục chấm', en: 'AI grading is resuming' },
  TEACHER_GRADING: { vi: 'Giáo viên đang chấm', en: 'A teacher is grading' },
  REVIEW_REQUIRED: { vi: 'AI đang kiểm tra lại', en: 'AI grading is retrying' },
  TEACHER_REVIEWED: { vi: 'Giáo viên đã duyệt', en: 'Reviewed by a teacher' },
  GRADING_FAILED: { vi: 'AI đang thử chấm lại', en: 'AI grading is retrying' },
  FAILED: { vi: 'Chấm AI thất bại', en: 'AI grading failed' },
}

export function skillStatusLabel(status: string, vi: boolean): string {
  const entry = SKILL_STATUS_LABELS[String(status).toUpperCase()]
  return entry ? (vi ? entry.vi : entry.en) : status
}

export function courseGradingNotice(submission: { status: string; grading_error?: string }, vi: boolean): string {
  if (['PENDING', 'PROCESSING', 'WAITING_TEACHER', 'REVIEW_REQUIRED', 'GRADING_FAILED'].includes(submission.status)) {
    return vi
      ? 'AI đang chấm hoặc thử lại bài đã nộp. Kết quả tự cập nhật khi hoàn tất; giáo viên có thể xem lại và điều chỉnh sau.'
      : 'AI is grading or retrying your saved submission. Results update automatically; a teacher can review and adjust them later.'
  }
  return submission.grading_error || ''
}
