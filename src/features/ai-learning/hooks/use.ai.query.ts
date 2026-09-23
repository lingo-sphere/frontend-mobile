// Custom hook quản lý hạn ngạch và tương tác cùng Gia sư AI Gemini bằng TanStack Query
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { aiService, type UserAiQuotaSummary, type AiChatMessage } from '@/features/ai-learning/services/ai.service'
import { aiKeys } from '@/features/ai-learning/keys/ai.keys'

export function useAiQuotaQuery(enabled = true) {
  return useQuery<UserAiQuotaSummary>({
    queryKey: aiKeys.quota(),
    queryFn: () => aiService.getAiQuota(),
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useAiChatMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ message, history }: { message: string; history?: AiChatMessage[] }) =>
      aiService.chatWithAiTutor(message, history),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: aiKeys.quota() })
    },
  })
}
