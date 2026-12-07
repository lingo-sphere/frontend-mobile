// Màn hình phiên học tương tác từ vựng đa dạng 7 chế độ và tổng kết SRS cho học viên trên ứng dụng di động
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { showToast } from '@/components/ui/feedback/feedback.service'
import { VocabularyLearningSession } from '@/features/vocabulary/components/vocabulary.learning.session'
import { LearningResultView } from '@/features/vocabulary/components/learning.result.view'
import type {
  ExerciseMode,
  LearningResult,
} from '@/features/vocabulary/types/vocabulary.session'

const VALID_EXERCISE_MODES: ReadonlySet<ExerciseMode> = new Set<ExerciseMode>([
  'FLASHCARD',
  'MULTIPLE_CHOICE',
  'REVERSE',
  'TYPE_WORD',
  'LISTEN_TYPE',
  'CONTEXT',
  'SMART_ADAPTIVE',
])

export default function SrsReviewScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const params = useLocalSearchParams<{
    sessionId?: string
    deckId?: string
    topicId?: string
    sourceId?: string
    sourceType?: 'DECK' | 'TOPIC' | 'WRONG_WORDS' | 'DUE_SRS'
    mode?: string
    sessionType?: 'LEARN_NEW' | 'REVIEW'
  }>()

  const deckId = params.deckId || ''
  const topicId = params.topicId || ''
  const initialSourceType =
    params.sourceType ||
    (params.mode === 'WRONG_WORDS'
      ? 'WRONG_WORDS'
      : deckId
        ? 'DECK'
        : topicId
          ? 'TOPIC'
          : 'DUE_SRS')
  const initialSourceId = params.sourceId || deckId || topicId || undefined
  const initialMode: ExerciseMode =
    params.mode && VALID_EXERCISE_MODES.has(params.mode as ExerciseMode)
      ? (params.mode as ExerciseMode)
      : 'SMART_ADAPTIVE'
  const initialSessionType: 'LEARN_NEW' | 'REVIEW' =
    params.sessionType ||
    (initialSourceType === 'DUE_SRS' || initialSourceType === 'WRONG_WORDS'
      ? 'REVIEW'
      : 'LEARN_NEW')

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const isAuthLoading = useAuthStore((state) => state.isLoading)

  const [sessionKey, setSessionKey] = useState(0)
  const [sourceType, setSourceType] = useState<'DECK' | 'TOPIC' | 'WRONG_WORDS' | 'DUE_SRS'>(initialSourceType)
  const [sourceId, setSourceId] = useState<string | undefined>(initialSourceId)
  const [sessionType, setSessionType] = useState<'LEARN_NEW' | 'REVIEW'>(initialSessionType)
  const [sessionResult, setSessionResult] = useState<LearningResult | null>(null)

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      showToast({ type: 'error', message: t('vocabExtra.loginToReviewSrs') })
      const timer = setTimeout(() => {
        router.replace('/(auth)/login')
      }, 0)
      return () => clearTimeout(timer)
    }
  }, [isAuthLoading, isAuthenticated, router, t])

  const handleComplete = (result: LearningResult) => {
    setSessionResult(result)
  }

  const handleRetry = () => {
    setSessionResult(null)
    setSessionKey((prev) => prev + 1)
  }

  const handleReviewWeakWords = () => {
    setSourceType('WRONG_WORDS')
    setSourceId(undefined)
    setSessionType('REVIEW')
    setSessionResult(null)
    setSessionKey((prev) => prev + 1)
  }

  const handleExit = () => {
    router.back()
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      {sessionResult ? (
        <LearningResultView
          result={sessionResult}
          onRetry={handleRetry}
          onBackToHome={handleExit}
          onReviewWeakWords={handleReviewWeakWords}
        />
      ) : (
        <VocabularyLearningSession
          key={sessionKey}
          initialSessionId={params.sessionId}
          sourceType={sourceType}
          sourceId={sourceId}
          initialMode={initialMode}
          sessionType={sessionType}
          onComplete={handleComplete}
          onExit={handleExit}
        />
      )}
    </SafeAreaView>
  )
}
