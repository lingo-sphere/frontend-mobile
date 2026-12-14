import { z } from 'zod'
const id = z.string().regex(/^[a-f\d]{24}$/i)
const refId = z.string().min(1)
const date = z.string().datetime({ offset: true })
const count = z.number().int().nonnegative()
const kind = z.enum(['GRAMMAR', 'VOCABULARY', 'COMMUNICATION'])
const sourceType = z.enum(['PRACTICE', 'EXAM', 'COURSE'])
const sourceMeta = z
  .object({
    exam_id: z.string().optional(),
    attempt_id: z.string().optional(),
    question_number: z.number().optional(),
    course_id: z.string().optional(),
    session_id: z.string().optional(),
    test_type: z.string().optional(),
  })
  .passthrough()
  .nullable()
  .optional()
const contextStat = z.object({
  context_id: z.string(),
  name: z.string(),
  name_en: z.string(),
  errors: count,
  applications: count,
  independent_successes: count,
})
export const writingSrsItemSchema = z
  .object({
    _id: id,
    content_id: z.string(),
    context_id: z.string().nullable().optional(),
    grammar_knowledge_id: z.string().nullable().optional(),
    status: z.enum(['PENDING', 'PAUSED']),
    due_at: date,
    interval_days: count,
    writing: z
      .object({
        kind,
        label: z.string(),
        label_en: z.string(),
        state: z.enum(['MONITORING', 'NEEDS_PRACTICE', 'IMPROVING', 'STABLE']),
        original: z.string().optional(),
        corrected: z.string().optional(),
        explanation: z.string(),
        error_count: count,
        applied_count: count,
        independent_successes: count,
        last_exercise_title: z.string(),
        last_submission_id: refId,
        last_source_type: sourceType.optional(),
        last_source_meta: sourceMeta,
        last_error_submission_id: refId.optional(),
        last_error_exercise_title: z.string().optional(),
        last_error_source_type: sourceType.optional(),
        last_error_source_meta: sourceMeta,
        last_observed_at: date,
        context_stats: z.array(contextStat),
      })
      .passthrough(),
  })
  .passthrough()
export const writingSrsListSchema = z.object({
  items: z.array(writingSrsItemSchema),
  total: count,
  page: count.positive(),
  limit: count.positive(),
  summary: z.object({ total: count, due: count, stable: count, paused: count }),
  contexts: z.array(
    contextStat.omit({ context_id: true }).extend({ _id: z.string() }),
  ),
  pending_submissions: count,
})
export const writingSrsDetailSchema = z.object({
  item: writingSrsItemSchema,
  can_rewrite: z.boolean(),
  candidates: z.array(
    z.object({
      id,
      title: z.string(),
      title_vi: z.string().optional(),
      exercise_type: z.string(),
      cefr_level: z.string(),
      match: z.enum(['CONTEXT', 'TARGET']),
    }),
  ),
  history: z.array(
    z.object({
      submission_id: refId,
      exercise_id: refId,
      source_type: sourceType.optional(),
      source_meta: sourceMeta,
      created_at: date,
      observations: z.array(
        z.object({
          key: z.string(),
          outcome: z.enum(['ERROR', 'APPLIED', 'NOT_OBSERVED']),
          explanation: z.string(),
          evidence: z.array(z.string()),
          credited: z.boolean(),
          reason: z.string(),
        }),
      ),
    }),
  ),
})
export const writingReviewSessionSchema = z.object({
  _id: id,
  exercise_id: id,
  mode: z.enum(['REWRITE', 'TRANSFER']),
  assisted: z.boolean(),
  can_submit: z.boolean(),
  submission_id: id.optional(),
  expires_at: date,
  targets: z.array(
    z.object({
      id,
      key: z.string(),
      kind,
      label: z.string(),
      label_en: z.string(),
      original: z.string().optional(),
      corrected: z.string().optional(),
      explanation: z.string().optional(),
    }),
  ),
})
export const writingSrsStartSchema = z.object({
  review_session_id: id,
  exercise_id: id,
})
export const writingSrsSyncSchema = z.object({
  processed: count,
  remaining: count,
  retry_needed: z.boolean(),
})
export type WritingSrsItem = z.infer<typeof writingSrsItemSchema>
export type WritingSrsList = z.infer<typeof writingSrsListSchema>
export type WritingSrsDetail = z.infer<typeof writingSrsDetailSchema>
export type WritingReviewSession = z.infer<typeof writingReviewSessionSchema>
export type WritingSrsFilter = {
  status: 'DUE' | 'ALL' | 'STABLE' | 'PAUSED'
  kind: string
  context_id: string
  search: string
  page: number
}
export const writingSrsKey = ['writing-srs'] as const
