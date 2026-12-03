// Service gọi API lấy và lưu lượt like/dislike của câu hỏi FAQ hỗ trợ từ máy chủ.
import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import {
  SupportFaqVoteSummaryListSchema,
  SupportFaqVoteSummarySchema,
  type FaqVoteType,
  type SupportFaqVoteSummary,
} from '@/features/support/schemas/support.faq.schema'

export const supportFaqService = {
  async getFaqVotes(): Promise<SupportFaqVoteSummary[]> {
    return api.get<SupportFaqVoteSummary[]>(
      API_CONFIG.ENDPOINTS.SUPPORT.FAQ_VOTES,
      undefined,
      SupportFaqVoteSummaryListSchema,
    )
  },

  async voteFaq(faqId: string, voteType: FaqVoteType): Promise<SupportFaqVoteSummary> {
    return api.post<SupportFaqVoteSummary>(
      API_CONFIG.ENDPOINTS.SUPPORT.VOTE_FAQ(faqId),
      { vote_type: voteType },
      SupportFaqVoteSummarySchema,
    )
  },
}
