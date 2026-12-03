// Màn hình hiển thị kết quả chi tiết bài làm Writing từ submission ID
import { View, Text, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useWritingSubmissionDetailQuery } from '@/features/practice/hooks/use.writing.query'
import { WritingResultModal } from '@/features/practice/components/writing.result.modal'
import {
  WritingAction,
  WritingError,
} from '@/features/practice/components/writing.ui'
import { routeId } from '@/features/practice/lib/writing.mobile'

export default function WritingResultScreen() {
  const { t } = useTranslation()
  const params = useLocalSearchParams()
  const id = routeId(params.submission_id)
  const query = useWritingSubmissionDetailQuery(id)

  const notebook = () =>
    router.replace({
      pathname: '/practice/mistakes',
      params: { section: 'WRITING' },
    })

  if (!id || query.isError)
    return (
      <SafeAreaView className="flex-1 bg-surfaceSubtle">
        <View className="p-5 gap-3">
          <WritingError
            message={query.error?.message || t('writing.invalidSubmissionId')}
            retryLabel={t('common.retry')}
            onRetry={id ? () => void query.refetch() : undefined}
          />
          <WritingAction
            secondary
            label={t('writing.backToNotebook')}
            onPress={notebook}
          />
        </View>
      </SafeAreaView>
    )

  if (!query.data)
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-surfaceSubtle">
        <ActivityIndicator />
        <Text className="text-sm text-textSecondary">
          {t('writing.loadingResult')}
        </Text>
      </SafeAreaView>
    )

  return (
    <WritingResultModal
      visible
      submission={query.data}
      exercise={query.data.exercise || null}
      onClose={() => (params.from === 'history' ? router.back() : notebook())}
      onTryAgain={() => router.replace('/practice/writing')}
      onReviewMistakes={notebook}
    />
  )
}
