import { useCallback } from 'react'
import { useFocusEffect } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/services/api.client'
import { getQueryClient } from '@/config/query.config'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useAiQuotaQuery } from '@/features/ai-learning/hooks/use.ai.query'
import { aiKeys } from '@/features/ai-learning/keys/ai.keys'

export type PracticeSkill = 'LISTENING' | 'READING' | 'GRAMMAR' | 'IPA' | 'SPEAKING' | 'WRITING'
export interface PracticeLimitCounter {
  used: number
  limit: number | null
  remaining: number | null
  is_unlimited: boolean
}
interface DailyLimits {
  resets_at: string
  is_premium?: boolean
  skills: Record<string, PracticeLimitCounter>
}

export const PRACTICE_DAILY_LIMITS_KEY = ['practice-daily-limits'] as const

export function invalidatePracticeDailyLimits() {
  void getQueryClient().invalidateQueries({ queryKey: PRACTICE_DAILY_LIMITS_KEY })
}

export function invalidateAiQuota() {
  void getQueryClient().invalidateQueries({ queryKey: aiKeys.quota() })
}

export function usePracticeDailyLimit(skill: PracticeSkill): PracticeLimitCounter | undefined {
  const owner = useAuthStore((state) => state.user?.user_id)
  const aiSkill = skill === 'SPEAKING' || skill === 'WRITING'
  const ai = useAiQuotaQuery(Boolean(owner) && aiSkill)
  const practice = useQuery({
    queryKey: [...PRACTICE_DAILY_LIMITS_KEY, owner],
    queryFn: () => api.get<DailyLimits>('/practice/daily-limits'),
    enabled: Boolean(owner) && !aiSkill,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: 60000,
  })

  useFocusEffect(
    useCallback(() => {
      if (!owner) return
      if (aiSkill) void ai.refetch()
      else void practice.refetch()
    }, [owner, aiSkill, ai.refetch, practice.refetch]),
  )

  return aiSkill
    ? skill === 'SPEAKING'
      ? ai.data?.practice_speaking
      : ai.data?.practice_writing
    : practice.data?.skills[skill]
}

export function useAllPracticeDailyLimits(): {
  limits: Partial<Record<PracticeSkill, PracticeLimitCounter>>
  refetchAll: () => void
} {
  const owner = useAuthStore((state) => state.user?.user_id)
  const ai = useAiQuotaQuery(Boolean(owner))
  const practice = useQuery({
    queryKey: [...PRACTICE_DAILY_LIMITS_KEY, owner],
    queryFn: () => api.get<DailyLimits>('/practice/daily-limits'),
    enabled: Boolean(owner),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: 60000,
  })

  const refetchAll = useCallback(() => {
    if (!owner) return
    void ai.refetch()
    void practice.refetch()
  }, [owner, ai.refetch, practice.refetch])

  useFocusEffect(
    useCallback(() => {
      refetchAll()
    }, [refetchAll]),
  )

  return {
    limits: {
      LISTENING: practice.data?.skills?.LISTENING,
      READING: practice.data?.skills?.READING,
      GRAMMAR: practice.data?.skills?.GRAMMAR,
      IPA: practice.data?.skills?.IPA,
      SPEAKING: ai.data?.practice_speaking,
      WRITING: ai.data?.practice_writing,
    },
    refetchAll,
  }
}
