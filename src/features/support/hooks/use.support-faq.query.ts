// React Query hooks tải và cập nhật trạng thái đánh giá like/dislike câu hỏi FAQ hỗ trợ.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supportFaqService } from '@/features/support/services/support-faq.service'
import type { FaqVoteType, SupportFaqVoteSummary } from '@/features/support/schemas/support-faq.schema'

export const supportFaqKeys = {
  all: ['support-faq'] as const,
  votes: () => [...supportFaqKeys.all, 'votes'] as const,
}

export function useSupportFaqVotesQuery() {
  return useQuery({
    queryKey: supportFaqKeys.votes(),
    queryFn: () => supportFaqService.getFaqVotes(),
    staleTime: 30 * 1000,
    refetchOnMount: 'always',
  })
}

export function useVoteSupportFaqMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ faqId, voteType }: { faqId: string; voteType: FaqVoteType }) =>
      supportFaqService.voteFaq(faqId, voteType),
    onSuccess: (updatedSummary) => {
      queryClient.setQueryData<SupportFaqVoteSummary[]>(supportFaqKeys.votes(), (prev) => {
        const list = Array.isArray(prev) ? prev : []
        const exists = list.some((item) => item.faq_id === updatedSummary.faq_id)
        if (!exists) {
          return [...list, updatedSummary]
        }
        return list.map((item) =>
          item.faq_id === updatedSummary.faq_id ? updatedSummary : item,
        )
      })
    },
  })
}
