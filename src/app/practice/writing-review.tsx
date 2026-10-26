import { useState } from 'react'
import { View, Text, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams, type Href } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useWritingReviewSession } from '@/features/practice/hooks/useWritingSrs'
import { useWritingExerciseDetailQuery } from '@/features/practice/hooks/use.writing.query'
import { WritingWorkspace } from '@/features/practice/components/writing-workspace'
import { WritingResultModal } from '@/features/practice/components/writing-result-modal'
import {
  WritingAction,
  WritingError,
} from '@/features/practice/components/WritingUi'
import { routeId } from '@/features/practice/lib/writing-mobile'
import type { WritingSubmission } from '@/features/practice/types/writing-practice'
export default function WritingReviewScreen() {
  const { i18n } = useTranslation(),
    vi = i18n.language.startsWith('vi'),
    params = useLocalSearchParams(),
    id = routeId(params.review_session),
    owner = useAuthStore((state) => state.user?.user_id || state.user?.id)
  const review = useWritingReviewSession(id),
    exercise = useWritingExerciseDetailQuery(
      review.data?.exercise_id,
      !!review.data && !review.data.submission_id,
    )
  const [result, setResult] = useState<WritingSubmission | null>(null)
  const notebook = () =>
    router.replace({
      pathname: '/practice/mistakes',
      params: { section: 'WRITING' },
    })
  if (result)
    return (
      <WritingResultModal
        visible
        submission={result}
        exercise={exercise.data || null}
        onClose={notebook}
        onTryAgain={() => router.replace('/practice/writing')}
        onReviewMistakes={notebook}
      />
    )
  if (!id || review.isError || exercise.isError)
    return (
      <SafeAreaView className="flex-1 bg-surfaceSubtle">
        <View className="p-5 gap-4">
          <WritingError
            message={
              !id
                ? vi
                  ? 'Mã lượt ôn không hợp lệ.'
                  : 'Invalid review session.'
                : review.error?.message ||
                  exercise.error?.message ||
                  (vi
                    ? 'Không mở được lượt ôn.'
                    : 'Unable to open this review.')
            }
            onRetry={
              id
                ? () => {
                    void review.refetch()
                    void exercise.refetch()
                  }
                : undefined
            }
            retryLabel={vi ? 'Thử lại' : 'Retry'}
          />
          <WritingAction
            secondary
            label={vi ? 'Về sổ tay Writing' : 'Back to Writing notebook'}
            onPress={notebook}
          />
        </View>
      </SafeAreaView>
    )
  if (review.data?.submission_id)
    return (
      <SafeAreaView className="flex-1 bg-surfaceSubtle">
        <View className="p-5 gap-4">
          <Text className="text-base text-textPrimary">
            {vi
              ? 'Lượt ôn đã được nộp. Bạn có thể mở kết quả đã lưu.'
              : 'This review has been submitted. Open the saved result.'}
          </Text>
          <WritingAction
            label={vi ? 'Mở kết quả đã lưu' : 'Open saved result'}
            onPress={() =>
              router.replace(
                `/practice/writing-result?submission_id=${
                  review.data!.submission_id
                }` as Href,
              )
            }
          />
          <WritingAction
            secondary
            label={vi ? 'Về sổ tay Writing' : 'Back to Writing notebook'}
            onPress={notebook}
          />
        </View>
      </SafeAreaView>
    )
  if (!review.data || !exercise.data)
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-surfaceSubtle">
        <ActivityIndicator
          accessibilityLabel={vi ? 'Đang mở lượt ôn' : 'Opening review'}
        />
      </SafeAreaView>
    )
  return (
    <WritingWorkspace
      key={`${owner}:${id}:${exercise.data.id}`}
      exercise={exercise.data}
      timeLimitSeconds={
        exercise.data.exercise_type === 'WRITE_EMAIL'
          ? 600
          : exercise.data.exercise_type === 'EXPRESS_OPINION'
          ? 1800
          : 480
      }
      reviewSessionId={id}
      onBack={notebook}
      onFinish={setResult}
    />
  )
}
