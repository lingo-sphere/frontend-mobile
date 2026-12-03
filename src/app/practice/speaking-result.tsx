// Màn hình hiển thị kết quả bài luyện nói từ submission ID
import { View, Text, ActivityIndicator, TouchableOpacity } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api } from '@/services/api.client'
import { SpeakingResultView } from '@/features/practice/components/speaking.result.view'
import type { SpeakingAttempt } from '@/features/practice/types/speaking'

export default function SpeakingResultScreen() {
  const { t } = useTranslation()
  const params = useLocalSearchParams<{ submission_id?: string }>()
  const id = typeof params.submission_id === 'string' ? params.submission_id : ''

  const query = useQuery({
    queryKey: ['speaking-result', id],
    enabled: /^[a-f\d]{24}$/i.test(id),
    queryFn: () =>
      api.get<SpeakingAttempt>(`/practice/review-results/SPEAKING/${id}/submission`),
  })

  return (
    <SafeAreaView className="flex-1 bg-surfaceSubtle">
      {query.isPending && /^[a-f\d]{24}$/i.test(id) ? (
        <ActivityIndicator />
      ) : query.data?.exercise ? (
        <SpeakingResultView
          attempt={query.data}
          exercise={query.data.exercise}
          onClose={() => router.back()}
          onPracticeAgain={() => router.replace('/practice/speaking')}
        />
      ) : (
        <View className="gap-3 p-5">
          <Text className="text-sm font-medium text-textPrimary">{t('speaking.cannotLoadResult')}</Text>
          <TouchableOpacity onPress={() => void query.refetch()}>
            <Text className="text-sm font-bold text-primary">{t('common.retry')}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.back()}>
            <Text className="text-sm font-medium text-textSecondary">{t('common.back')}</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  )
}
