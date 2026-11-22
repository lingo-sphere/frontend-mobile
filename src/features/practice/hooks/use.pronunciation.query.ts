// Hook quản lý truy vấn dữ liệu độ làm chủ âm vị và luyện phát âm IPA
import { useQuery } from '@tanstack/react-query'
import {
  pronunciationService,
  type PhonemeMasteryResponse,
  type PhonemeSkillItem,
  type PronunciationAnalyticsResponse,
} from '@/features/practice/services/pronunciation.service'
import { practiceKeys } from '@/features/practice/keys/practice.keys'

export function usePhonemeMasteryQuery(userId: string, enabled = true) {
  return useQuery<PhonemeMasteryResponse>({
    queryKey: practiceKeys.phonemeMastery(userId),
    queryFn: () => pronunciationService.getPhonemeMastery(userId),
    enabled: Boolean(userId && userId !== 'guest') && enabled,
    staleTime: 5 * 60 * 1000,
  })
}

export function usePronunciationRecommendationsQuery(userId: string, enabled = true) {
  return useQuery<{
    recommendations: PhonemeSkillItem[]
    chronic_errors: Array<{ expected_phoneme: string; actual_phoneme: string; frequency: number }>
  }>({
    queryKey: practiceKeys.pronunciationRecommendations(userId),
    queryFn: () => pronunciationService.getRecommendations(userId),
    enabled: Boolean(userId && userId !== 'guest') && enabled,
    staleTime: 5 * 60 * 1000,
  })
}

export function usePronunciationAnalyticsQuery(userId: string, enabled = true, period = 'all') {
  return useQuery<PronunciationAnalyticsResponse>({
    queryKey: [...practiceKeys.pronunciationAnalytics(userId), period],
    queryFn: () => pronunciationService.getPhonemeAnalytics(userId, period),
    enabled: Boolean(userId && userId !== 'guest') && enabled,
    staleTime: 5 * 60 * 1000,
  })
}

