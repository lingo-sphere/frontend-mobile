// Màn hình hiển thị kết quả bài luyện nói từ submission ID
import { View, Text, ActivityIndicator, TouchableOpacity, Platform } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ArrowLeft } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { api } from '@/services/api.client'
import { SpeakingResultView } from '@/features/practice/components/speaking.result.view'
import type { SpeakingAttempt } from '@/features/practice/types/speaking'

export default function SpeakingResultScreen() {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const params = useLocalSearchParams<{ submission_id?: string }>()
  const id = typeof params.submission_id === 'string' ? params.submission_id : ''
  const validId = /^[a-f\d]{24}$/i.test(id)

  const query = useQuery({
    queryKey: ['speaking-result', id],
    refetchOnMount: 'always',
    enabled: validId,
    queryFn: () =>
      api.get<SpeakingAttempt>(`/practice/review-results/SPEAKING/${id}/submission`),
  })

  const handlePracticeAgain = () => {
    const targetExerciseId =
      query.data?.exercise?._id ||
      query.data?.exercise?.id ||
      query.data?.exercise_id
    if (targetExerciseId) {
      router.replace({
        pathname: '/practice/speaking',
        params: { exercise_id: String(targetExerciseId) },
      })
    } else {
      router.replace('/practice/speaking')
    }
  }

  return (
    <SafeAreaView
      className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'}
      edges={Platform.OS === 'ios' ? ['top', 'left', 'right'] : undefined}
    >
      <View className="flex-row items-center justify-between px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text className="flex-1 text-center text-base font-black text-textPrimary mx-2" numberOfLines={1}>
          {t('speaking.detailTitle')}
        </Text>
        <View className="w-9" />
      </View>

      <View className="flex-1 bg-background">
      {query.isPending && validId ? (
        <View className="flex-1 items-center justify-center p-6">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : query.data?.exercise ? (
        <SpeakingResultView
          attempt={query.data}
          exercise={query.data.exercise}
          onClose={() => router.back()}
          onPracticeAgain={handlePracticeAgain}
        />
      ) : (
        <View className="flex-1 items-center justify-center gap-3 p-6">
          <Text className="text-sm font-medium text-textPrimary text-center">
            {t('speaking.cannotLoadResult')}
          </Text>
          <TouchableOpacity
            className="bg-primary px-5 py-2.5 rounded-2xl"
            onPress={() => void query.refetch()}
            activeOpacity={0.85}
          >
            <Text className="text-xs font-bold text-primaryForeground">{t('common.retry')}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7}>
            <Text className="text-xs font-semibold text-textSecondary">{t('common.back')}</Text>
          </TouchableOpacity>
        </View>
      )}
      </View>
    </SafeAreaView>
  )
}
