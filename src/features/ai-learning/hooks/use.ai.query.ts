// Custom hook quản lý hạn ngạch, lịch sử dịch và tương tác cùng Gia sư AI Gemini bằng TanStack Query
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  aiService,
  type UserAiQuotaSummary,
  type AiChatMessage,
  type AiTranslationHistoryItem,
} from '@/features/ai-learning/services/ai.service'
import { aiKeys } from '@/features/ai-learning/keys/ai.keys'

export function useAiQuotaQuery(enabled = true) {
  return useQuery<UserAiQuotaSummary>({
    queryKey: aiKeys.quota(),
    queryFn: () => aiService.getAiQuota(),
    refetchOnWindowFocus: true,
    refetchInterval: query => Math.min(60000, Math.max(1000, Date.parse(query.state.data?.resets_at || "") - Date.now() + 250)) || 60000,
    enabled,
    staleTime: 30 * 1000,
  })
}

export function useAiTranslationsQuery(enabled = true) {
  return useQuery<AiTranslationHistoryItem[]>({
    queryKey: aiKeys.translations(),
    queryFn: () => aiService.getMyTranslations(),
    enabled,
    staleTime: 30 * 1000,
  })
}

export function useAiChatMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ message, history }: { message: string; history?: AiChatMessage[] }) =>
      aiService.chatWithAiTutor(message, history),
    onSuccess: (res) => {
      if (res?.quota) {
        queryClient.setQueryData<UserAiQuotaSummary | undefined>(aiKeys.quota(), (prev) =>
          prev
            ? {
                ...prev,
                is_premium: res.quota!.is_premium,
                chat: {
                  ...prev.chat,
                  remaining: res.quota!.remaining,
                  limit: res.quota!.limit,
                  is_unlimited: res.quota!.is_premium || res.quota!.limit === null,
                },
              }
            : prev,
        )
      }
      void queryClient.invalidateQueries({ queryKey: aiKeys.quota() })
    },
  })
}
