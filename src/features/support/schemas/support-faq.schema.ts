// Schema Zod định nghĩa hợp đồng dữ liệu lượt đánh giá hữu ích của câu hỏi FAQ hỗ trợ.
import { z } from 'zod'

export const FaqVoteTypeSchema = z.enum(['LIKE', 'DISLIKE'])
export type FaqVoteType = z.infer<typeof FaqVoteTypeSchema>

export const SupportFaqVoteSummarySchema = z.object({
  faq_id: z.string(),
  like_count: z.number(),
  dislike_count: z.number(),
  user_vote: FaqVoteTypeSchema.nullable(),
})

export const SupportFaqVoteSummaryListSchema = z.array(SupportFaqVoteSummarySchema)

export type SupportFaqVoteSummary = z.infer<typeof SupportFaqVoteSummarySchema>
