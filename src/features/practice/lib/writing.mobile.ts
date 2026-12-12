import type { WritingSubmission, WritingStats } from '@/features/practice/types/writing.practice'
export const writingScoreLabel = (
  row: Pick<WritingSubmission, 'raw_score' | 'max_score' | 'overall_score'>,
) =>
  typeof row.raw_score === 'number' &&
  typeof row.max_score === 'number' &&
  row.max_score > 0
    ? `${row.raw_score}/${row.max_score}`
    : typeof row.overall_score === 'number'
      ? `${Math.round(row.overall_score)}/100`
      : '—'
export const routeId = (value: unknown) =>
  typeof value === 'string' && /^[a-f\d]{24}$/i.test(value) ? value : null
export function writingStats(submissions: WritingSubmission[]): WritingStats {
  const practical = submissions.filter(
    (row) =>
      row.grading_standard === 'PRACTICAL' &&
      ['writing-v2', 'writing-v3', 'writing-v4'].includes(row.grading_version || ''),
  )
  const average = (field: keyof WritingSubmission) => {
    const values = practical
      .map((row) => row[field])
      .filter(
        (value): value is number =>
          typeof value === 'number' && Number.isFinite(value),
      )
    return values.length
      ? Math.round(
          (values.reduce((sum, n) => sum + n, 0) / values.length) * 10,
        ) / 10
      : null
  }
  return {
    total_submissions: submissions.length,
    average_score: average('overall_score'),
    total_words_written: submissions.reduce(
      (sum, row) => sum + row.word_count,
      0,
    ),
    average_grammar_accuracy: average('grammatical_accuracy_score'),
    average_vocabulary_usage: average('lexical_resource_score'),
    average_writing_time_minutes: submissions.length
      ? Math.round(
          submissions.reduce(
            (sum, row) => sum + (row.writing_time_seconds || 0),
            0,
          ) /
            submissions.length /
            60,
        )
      : 0,
    score_breakdown: {
      task_achievement: average('task_achievement_score'),
      grammar: average('grammatical_accuracy_score'),
      vocabulary: average('lexical_resource_score'),
      coherence: average('coherence_score'),
      naturalness: average('naturalness_score'),
      register: average('register_score'),
    },
  }
}
export interface MobileWritingDraft {
  submission_pending?: boolean
  time_limit_seconds?: number
  content: string
  elapsed_seconds: number
  request_id?: string
  request_content?: string
  auto_attempted?: boolean
  updated_at: string
}
export interface DraftStorage {
  getItem(key: string): Promise<string | null>
  setItem(key: string, value: string): Promise<void>
  removeItem(key: string): Promise<void>
}
/** Serialize writes so delayed native storage cannot overwrite a newer draft or resurrect a submitted one. */
export class WritingDraftStore {
  private pending: Promise<unknown> = Promise.resolve()
  private finished = false
  constructor(
    private readonly storage: DraftStorage,
    readonly key: string,
  ) {}
  async load(): Promise<MobileWritingDraft | null> {
    const raw = await this.storage.getItem(this.key)
    if (!raw) return null
    const row = JSON.parse(raw)
    if (
      !row ||
      typeof row.content !== 'string' ||
      row.content.length > 20000 ||
      !Number.isFinite(row.elapsed_seconds) ||
      row.elapsed_seconds < 0
    )
      throw new Error('Invalid saved writing draft')
    return row
  }
  save(row: MobileWritingDraft) {
    if (this.finished) return Promise.resolve()
    const operation = this.pending
      .catch(() => undefined)
      .then(() => this.storage.setItem(this.key, JSON.stringify(row)))
    this.pending = operation
    return operation
  }
  clear() {
    this.finished = true
    const operation = this.pending
      .catch(() => undefined)
      .then(() => this.storage.removeItem(this.key))
    this.pending = operation
    return operation
  }
}
