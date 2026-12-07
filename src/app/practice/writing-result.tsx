// Màn hình hiển thị kết quả chi tiết bài làm Writing từ submission ID
import { useEffect, useState } from 'react'
import { View, Text, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  useWritingExerciseDetailQuery,
  useWritingSubmissionDetailQuery,
} from '@/features/practice/hooks/use.writing.query'
import { WritingResultModal } from '@/features/practice/components/writing.result.modal'
import { WritingWorkspace } from '@/features/practice/components/writing.workspace'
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

export default function WritingResultScreen() {
  const { t } = useTranslation()
  const params = useLocalSearchParams()
  const id = routeId(params.submission_id)
  const query = useWritingSubmissionDetailQuery(id)

  const [rewriting, setRewriting] = useState(false)
  const [nextResult, setNextResult] = useState<WritingSubmission | null>(null)
  const [savedTimeMode, setSavedTimeMode] = useState<'fast' | 'normal' | 'slow'>('normal')

  useEffect(() => {
    void getSavedWritingTimeMode().then((mode) => {
      if (mode) setSavedTimeMode(mode)
    })
  }, [])

  const activeSubmission = nextResult || query.data || null
  const exerciseQuery = useWritingExerciseDetailQuery(
    activeSubmission?.exercise_id,
    Boolean(activeSubmission?.exercise_id) && !activeSubmission?.exercise,
  )
  const resolvedExercise = activeSubmission?.exercise || exerciseQuery.data || null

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

  if (!activeSubmission)
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-surfaceSubtle">
        <ActivityIndicator />
        <Text className="text-sm text-textSecondary">
          {t('writing.loadingResult')}
        </Text>
      </SafeAreaView>
    )

  if (rewriting) {
    if (resolvedExercise) {
      const timeLimitSeconds =
        writingTimeOptions(
          resolvedExercise.exercise_type,
          resolvedExercise.estimated_minutes,
        )[savedTimeMode] ??
        writingTimeOptions(
          resolvedExercise.exercise_type,
          resolvedExercise.estimated_minutes,
        ).normal

      return (
        <WritingWorkspace
          key={`${resolvedExercise.id}:${activeSubmission.id}`}
          exercise={resolvedExercise}
          timeLimitSeconds={timeLimitSeconds}
          parentSubmissionId={activeSubmission.id}
          versionNumber={(activeSubmission.version_number || 1) + 1}
          onBack={() => setRewriting(false)}
          onFinish={(submission) => {
            setRewriting(false)
            setNextResult(submission)
          }}
          onQueued={() => {
            setRewriting(false)
            router.replace('/practice/writing')
          }}
        />
      )
    }
    if (exerciseQuery.isPending) {
      return (
        <SafeAreaView className="flex-1 items-center justify-center bg-surfaceSubtle">
          <ActivityIndicator />
        </SafeAreaView>
      )
    }
  }

  return (
    <WritingResultModal
      visible
      submission={activeSubmission}
      exercise={resolvedExercise}
      onClose={() => (params.from === 'history' ? router.back() : notebook())}
      onTryAgain={() => {
        if (
          resolvedExercise ||
          (activeSubmission.exercise_id && !exerciseQuery.isError)
        ) {
          setRewriting(true)
        } else {
          router.replace('/practice/writing')
        }
      }}
      onReviewMistakes={notebook}
    />
  )
}
