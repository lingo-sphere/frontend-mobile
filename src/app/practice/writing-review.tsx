// Màn hình thực hiện lượt ôn tập Writing theo lịch lặp lại ngắt quãng SRS
import { useEffect, useState } from 'react'
import { View, Text, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams, type Href } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useWritingReviewSession } from '@/features/practice/hooks/use.writing.srs'
import { useWritingExerciseDetailQuery } from '@/features/practice/hooks/use.writing.query'
import { WritingWorkspace } from '@/features/practice/components/writing.workspace'
import { WritingResultModal } from '@/features/practice/components/writing.result.modal'
import {
  WritingAction,
  WritingError,
} from '@/features/practice/components/writing.ui'
import { routeId } from '@/features/practice/lib/writing.mobile'
import {
  getSavedWritingTimeMode,
  writingTimeOptions,
} from '@/features/practice/lib/writing.time.mode'
import type { WritingSubmission } from '@/features/practice/types/writing.practice'

export default function WritingReviewScreen() {
  const { t } = useTranslation()
  const params = useLocalSearchParams()
  const id = routeId(params.review_session)
  const owner = useAuthStore((state) => state.user?.user_id || state.user?.id)

  const review = useWritingReviewSession(id)
  const exercise = useWritingExerciseDetailQuery(
    review.data?.exercise_id,
    !!review.data && !review.data.submission_id,
  )

  const [result, setResult] = useState<WritingSubmission | null>(null)
  const [savedTimeMode, setSavedTimeMode] = useState<'fast' | 'normal' | 'slow'>('normal')

  useEffect(() => {
    void getSavedWritingTimeMode().then((mode) => {
      if (mode) setSavedTimeMode(mode)
    })
  }, [])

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
                ? t('writing.invalidReviewSession')
                : review.error?.message ||
                  exercise.error?.message ||
                  t('writing.cannotOpenReview')
            }
            onRetry={
              id
                ? () => {
                    void review.refetch()
                    void exercise.refetch()
                  }
                : undefined
            }
            retryLabel={t('common.retry')}
          />
          <WritingAction
            secondary
            label={t('writing.backToNotebook')}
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
            {t('writing.reviewAlreadySubmitted')}
          </Text>
          <WritingAction
            label={t('writing.openSavedResult')}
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
            label={t('writing.backToNotebook')}
            onPress={notebook}
          />
        </View>
      </SafeAreaView>
    )

  if (!review.data || !exercise.data)
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-surfaceSubtle">
        <ActivityIndicator
          accessibilityLabel={t('writing.openingReview')}
        />
      </SafeAreaView>
    )

  const reviewTimeLimitSeconds =
    writingTimeOptions(exercise.data.exercise_type, exercise.data.estimated_minutes)[savedTimeMode] ?? 600

  return (
    <WritingWorkspace
      key={`${owner}:${id}:${exercise.data.id}:${savedTimeMode}`}
      exercise={exercise.data}
      timeLimitSeconds={reviewTimeLimitSeconds}
      reviewSessionId={id}
      onBack={notebook}
      onFinish={setResult}
    />
  )
}
