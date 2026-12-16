// Trình chạy phiên học từ vựng thích ứng đa chế độ trên di động với thẻ Flashcard 3D mượt mà
import { playLearningSoundEffect } from '@/lib/learning.sound.effects'
import { memo, useState, useEffect, useRef, useCallback, useMemo, type MutableRefObject } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  AppState,
  BackHandler,
} from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { randomUUID } from 'expo-crypto'
import { useFocusEffect, usePreventRemove, useRouter } from 'expo-router'
import { useSettings } from '@/features/user/store/settings.store'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { ApiRequestError } from '@/services/api.client'
import { extractDeckQuotaError } from '@/features/vocabulary/utils/deck.filter.utils'
import { refreshAfterActivity } from '@/features/progress/utils/refresh.after.activity'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import {
  X,
  ChevronDown,
  Brain,
  Check,
  RotateCcw,
  Volume2,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  Timer,
  Bookmark,
} from 'lucide-react-native'
import { AppModal } from '@/components/ui/modal/app.modal'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { showToast, showConfirm } from '@/components/ui/feedback/feedback.service'
import { FlashcardStageView } from '@/features/vocabulary/components/flashcard.stage.view'
import type {
  ExerciseMode,
  QuestionPrompt,
  QuestionOption,
  FeedbackState,
  LearningResult,
  WeakVocabularyItem,
} from '@/features/vocabulary/types/vocabulary.session'

interface VocabularyLearningSessionProps {
  initialSessionId?: string
  sourceType?: 'DECK' | 'TOPIC' | 'WRONG_WORDS' | 'DUE_SRS'
  sourceId?: string
  deckTitle?: string
  initialMode?: ExerciseMode
  sessionType?: 'LEARN_NEW' | 'REVIEW'
  onComplete: (result: LearningResult) => void
  onExit: () => void
}

interface AnsweredCardSnapshot {
  lexical_item_id: string
  question_id?: string
  mode: string
  prompt: QuestionPrompt
  options?: QuestionOption[]
  userAnswer: string
  selectedOptionId: string | null
  isFlipped: boolean
  feedback: FeedbackState
}

const SessionTimerBadge = memo(function SessionTimerBadge({
  initialSeconds,
  elapsedSecondsRef,
  color,
}: {
  initialSeconds: number
  elapsedSecondsRef: MutableRefObject<number>
  color: string
}) {
  const [seconds, setSeconds] = useState(initialSeconds)

  useEffect(() => {
    setSeconds(initialSeconds)
    elapsedSecondsRef.current = initialSeconds
  }, [initialSeconds, elapsedSecondsRef])

  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds((prev) => {
        const next = prev + 1
        elapsedSecondsRef.current = next
        return next
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [elapsedSecondsRef])

  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`

  return (
    <View className="flex-row items-center gap-1.5 bg-primarySoft px-3 py-1.5 rounded-xl border border-primary/20">
      <Timer size={13} color={color} />
      <Text className="text-xs font-mono font-bold text-primary">{formatted}</Text>
    </View>
  )
})

export function VocabularyLearningSession({
  initialSessionId,
  sourceType = 'DECK',
  sourceId,
  initialMode = 'SMART_ADAPTIVE',
  sessionType = 'LEARN_NEW',
  onComplete,
  onExit,
}: VocabularyLearningSessionProps) {
  const { t, i18n } = useTranslation()
  const router = useRouter()
  const queryClient = useQueryClient()
  const handleFinishSessionRef = useRef<(sessionId: string) => Promise<void>>(async () => {})
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const isEn = i18n.language === 'en'

  const user = useAuthStore((state) => state.user)
  const userId = user?.user_id

  const [sessionId, setSessionId] = useState<string | null>(initialSessionId || null)
  const [isLoading, setIsLoading] = useState(true)
  const [initErrorState, setInitErrorState] = useState<{
    title: string
    message: string
    isEmptySource: boolean
  } | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedMode, setSelectedMode] = useState<ExerciseMode>(initialMode)
  const [showModeModal, setShowModeModal] = useState(false)

  // Current Question
  const [currentQuestion, setCurrentQuestion] = useState<{
    lexical_item_id: string
    question_id?: string
    queue_item_id?: string
    meaning_index?: number
    notice?: string
    mode: string
    prompt: QuestionPrompt
    options?: QuestionOption[]
    progress?: {
      resolved: number
      total: number
      current_index?: number
      is_relearning?: boolean
      unresolved_count?: number
    }
  } | null>(null)

  // Input & Answer States
  const [liveUserInput, setUserInput] = useState('')
  const [liveSelectedOptionId, setSelectedOptionId] = useState<string | null>(null)
  const [liveIsFlipped, setIsFlipped] = useState(false)
  const [liveFeedback, setFeedback] = useState<FeedbackState | null>(null)
  const [answeredCards, setAnsweredCards] = useState<AnsweredCardSnapshot[]>([])
  const [reviewIndex, setReviewIndex] = useState<number | null>(null)

  // Session Statistics
  const [resolvedCount, setResolvedCount] = useState(0)
  const [totalCount, setTotalCount] = useState(10)
  const [currentIndex, setCurrentIndex] = useState(1)
  const [isRelearning, setIsRelearning] = useState(false)
  const [wrongItems, setWrongItems] = useState<WeakVocabularyItem[]>([])
  const [correctStreak, setCorrectStreak] = useState(0)

  // Saved Word Tracking
  const [isSaved, setIsSaved] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const { playPronunciation, stop: stopAudio } = useImperativeAudioPlayer()
  const settings = useSettings()
  const [isForeground, setIsForeground] = useState(AppState.currentState === 'active')
  const [isFocused, setIsFocused] = useState(false)
  const canAutoPlay = settings.status === 'ready' && settings.data?.autoPlayAudio === true && isForeground && isFocused
  const canAutoPlayRef = useRef(false)
  canAutoPlayRef.current = canAutoPlay
  useFocusEffect(useCallback(() => {
    setIsFocused(true)
    return () => { canAutoPlayRef.current = false; setIsFocused(false); stopAudio() }
  }, [stopAudio]))
  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => {
      if (state !== 'active') { canAutoPlayRef.current = false; stopAudio() }
      setIsForeground(state === 'active')
    })
    return () => listener.remove()
  }, [stopAudio])
  const lastAutoPlayedKeyRef = useRef<string | null>(null)
  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearAutoAdvanceTimer = useCallback(() => {
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current)
      autoAdvanceTimerRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => {
      clearAutoAdvanceTimer()
    }
  }, [clearAutoAdvanceTimer])

  const [initialElapsedSeconds, setInitialElapsedSeconds] = useState(0)
  const [questionRevision, setQuestionRevision] = useState(0)
  const startTimeRef = useRef<number>(0)
  const elapsedSecondsRef = useRef<number>(0)
  const wrongItemsRef = useRef<WeakVocabularyItem[]>([])
  const revisionRef = useRef<number>(0)
  const initializedRef = useRef(false)
  const progressBarWidth = useSharedValue(0)

  const activeSessionPointerKey = `vocab-active-session:${userId || 'guest'}:${sourceType}:${sourceId || 'all'}`
  const draftStorageKey = sessionId ? `vocabulary-draft:${userId || 'guest'}:${sessionId}` : null

  const progressAnimatedStyle = useAnimatedStyle(() => ({
    width: `${progressBarWidth.value}%`,
  }))

  useEffect(() => {
    wrongItemsRef.current = wrongItems
  }, [wrongItems])

  const autoGenerateMissingAudio = useCallback(
    async (params: {
      lexicalItemId?: string
      word?: string
      accent: 'us' | 'uk'
      rawAudioUrl?: string
      promptRef?: QuestionPrompt
    }): Promise<string | undefined> => {
      if (!params.lexicalItemId && !params.word) return undefined
      const levelMatch = params.rawAudioUrl?.match(/\/(A1|A2|B1|B2|C1|C2)\//i)
      const cefrLevel = levelMatch ? levelMatch[1].toUpperCase() : 'B1'
      try {
        const generated = await vocabularyService.autoGenerateAudio({
          lexical_item_id: params.lexicalItemId,
          word: params.word,
          accent: params.accent,
          cefr_level: cefrLevel,
        })
        if (!generated?.success) return undefined
        const targetUrl =
          params.accent === 'uk' ? generated.audio_url_uk : generated.audio_url_us
        if (params.promptRef) {
          if (generated.audio_url_us) params.promptRef.audio_url_us = generated.audio_url_us
          if (generated.audio_url_uk) params.promptRef.audio_url_uk = generated.audio_url_uk
          if (targetUrl) params.promptRef.audio_url = targetUrl
        }
        return targetUrl
      } catch {
        return undefined
      }
    },
    [],
  )

  const handlePlayAudio = (accent: 'us' | 'uk' | 'word') => {
    const activePrompt =
      reviewIndex !== null && reviewIndex >= 0 && reviewIndex < answeredCards.length
        ? answeredCards[reviewIndex].prompt
        : currentQuestion?.prompt
    if (!activePrompt) return
    const p = activePrompt
    const normalizedAccent = accent === 'uk' ? 'uk' : 'us'
    const audioUrl =
      normalizedAccent === 'uk' ? p.audio_url_uk || p.audio_url : p.audio_url_us || p.audio_url
    const activeLexicalId =
      reviewIndex !== null && reviewIndex >= 0 && reviewIndex < answeredCards.length
        ? answeredCards[reviewIndex].lexical_item_id
        : currentQuestion?.lexical_item_id
    void playPronunciation({
      word: p.word,
      accent: normalizedAccent,
      audioUrl,
      onMissingAudio: () =>
        autoGenerateMissingAudio({
          lexicalItemId: activeLexicalId,
          word: p.word,
          accent: normalizedAccent,
          rawAudioUrl: audioUrl,
          promptRef: p,
        }),
    })
  }

  const flipCard = () => {
    setIsFlipped((prev) => !prev)
  }

  const saveSessionState = useCallback(
    async (action: 'SAVE' | 'PAUSE' | 'RESUME') => {
      if (!sessionId) return
      const draft = {
        question_id: currentQuestion?.question_id || currentQuestion?.lexical_item_id || '',
        user_input: liveUserInput,
        selected_option_id: liveSelectedOptionId,
        is_flipped: liveIsFlipped,
      }
      if (draftStorageKey) {
        try {
          await AsyncStorage.setItem(draftStorageKey, JSON.stringify(draft))
        } catch {}
      }
      try {
        const res = await vocabularyService.saveLearningSession(sessionId, {
          action,
          expected_revision: revisionRef.current,
          elapsed_seconds: elapsedSecondsRef.current,
          draft,
        })
        if (typeof res?.revision === 'number') {
          revisionRef.current = res.revision
        }
      } catch {}
    },
    [
      sessionId,
      currentQuestion?.question_id,
      currentQuestion?.lexical_item_id,
      liveUserInput,
      liveSelectedOptionId,
      liveIsFlipped,
      draftStorageKey,
    ],
  )

  useEffect(() => {
    if (!sessionId || !currentQuestion) return
    const timer = setTimeout(() => {
      void saveSessionState('SAVE')
    }, 700)
    return () => clearTimeout(timer)
  }, [
    sessionId,
    currentQuestion,
    liveUserInput,
    liveSelectedOptionId,
    liveIsFlipped,
    liveFeedback,
    saveSessionState,
  ])

  const handleFinishSession = useCallback(
    async (activeSessionId: string) => {
      try {
        const summary = await vocabularyService.completeLearningSession(activeSessionId)
        const totalWords = Math.max(1, summary.total_words || 1)
        const correctAnswers = Math.min(totalWords, Math.max(0, summary.correct_count ?? 0))
        const accuracy = Math.min(100, Math.max(0, summary.accuracy_percent ?? 0))
        const mappedWeakWords: WeakVocabularyItem[] =
          Array.isArray(summary.weak_words) && summary.weak_words.length > 0
            ? summary.weak_words.map((w) => ({
                id: String(w.id || w._id || w.word),
                word: w.word,
                meaningVi: w.meaning_vi || w.meaning || '',
                ipa: w.ipa,
              }))
            : wrongItemsRef.current

        const result: LearningResult = {
          totalWords,
          totalItems: summary.total_items ?? totalWords,
          correctAnswers,
          firstTryCorrectCount: summary.first_try_correct_count ?? correctAnswers,
          recoveredCount: summary.recovered_count ?? 0,
          firstTryAccuracy: summary.accuracy_percent ?? accuracy,
          assessmentType: summary.assessment_type || 'TESTED',
          accuracy,
          durationSeconds: summary.duration_seconds || elapsedSecondsRef.current,
          skillBreakdown: {
            meaning: summary.skill_breakdown?.meaning ?? null,
            spelling: summary.skill_breakdown?.spelling ?? null,
            listening: summary.skill_breakdown?.listening ?? null,
            context: summary.skill_breakdown?.context ?? null,
          },
          weakWords: mappedWeakWords,
        }

        try {
          await AsyncStorage.removeItem(activeSessionPointerKey)
          if (draftStorageKey) await AsyncStorage.removeItem(draftStorageKey)
        } catch {}
        void queryClient.invalidateQueries({ queryKey: ['vocabulary'] })
        refreshAfterActivity(queryClient)
        onComplete(result)
      } catch (err) {
        console.error('Lỗi khi chốt phiên học:', err)
        // Câu đã trả lời vẫn được lưu; cho người học thử chốt lại thay vì thoát và mất kết quả.
        showConfirm({
          title: isEn ? 'Could not finalize the session' : 'Chưa chốt được kết quả',
          message: isEn
            ? 'Your answers are saved. Retry to see the result?'
            : 'Các câu đã trả lời vẫn được lưu. Thử chốt lại để xem kết quả?',
          confirmText: isEn ? 'Retry' : 'Thử lại',
          cancelText: isEn ? 'Leave' : 'Rời đi',
          variant: 'primary',
          onConfirm: () => void handleFinishSessionRef.current(activeSessionId),
          onCancel: onExit,
        })
      }
    },
    [onComplete, onExit, queryClient, isEn, activeSessionPointerKey, draftStorageKey],
  )
  handleFinishSessionRef.current = handleFinishSession

  const fetchNextQuestion = useCallback(
    async (activeSessionId: string, requestedMode?: string, targetVocabId?: string) => {
      setIsLoading(true)
      setFeedback(null)
      setReviewIndex(null)
      setUserInput('')
      setSelectedOptionId(null)
      startTimeRef.current = Date.now()

      try {
        const modeParam =
          requestedMode !== undefined
            ? requestedMode !== 'SMART_ADAPTIVE'
              ? requestedMode
              : undefined
            : selectedMode !== 'SMART_ADAPTIVE'
            ? selectedMode
            : undefined

        const q = await vocabularyService.getNextLearningQuestion(
          activeSessionId,
          modeParam,
          targetVocabId,
        )

        if (q.is_completed) {
          await handleFinishSession(activeSessionId)
          return
        }

        if (typeof q.revision === 'number') {
          revisionRef.current = q.revision
        }

        setIsFlipped(false)
        setCurrentQuestion({
          lexical_item_id: q.lexical_item_id || '',
          question_id: q.question_id,
          queue_item_id: q.queue_item_id,
          meaning_index: q.meaning_index,
          notice: q.notice,
          mode: q.mode || 'FLASHCARD',
          prompt: q.prompt || {},
          options: q.options || [],
          progress: q.progress,
        })
        setQuestionRevision((prev) => prev + 1)

        if (q.progress) {
          setResolvedCount(q.progress.resolved)
          setTotalCount(q.progress.total)
          if (q.progress.current_index !== undefined) {
            setCurrentIndex(q.progress.current_index)
          }
          if (q.progress.is_relearning !== undefined) {
            setIsRelearning(Boolean(q.progress.is_relearning))
          }
        }
      } catch (err) {
        console.error('Lỗi khi tải câu hỏi kế tiếp:', err)
        showToast({
          title: isEn ? 'Error' : 'Lỗi',
          message: isEn ? 'Failed to fetch next question.' : 'Không thể tải câu hỏi kế tiếp.',
          type: 'error',
        })
      } finally {
        setIsLoading(false)
      }
    },
    [handleFinishSession, isEn, selectedMode],
  )

  // Tự động phát âm 1 lần duy nhất khi hiển thị câu hỏi có phát âm (Flashcard, Trắc nghiệm, Nghe & Gõ)
  useEffect(() => {
    if (!canAutoPlay) { stopAudio(); return }
    if (isLoading || !currentQuestion || liveFeedback || reviewIndex !== null) return
    const mode = currentQuestion.mode
    const hasPronunciation =
      mode === 'FLASHCARD' || mode === 'MULTIPLE_CHOICE' || mode === 'LISTEN_TYPE'
    if (!hasPronunciation) {
      stopAudio()
      return
    }
    const autoPlayKey = `${currentQuestion.question_id || currentQuestion.lexical_item_id}:${mode}:${questionRevision}`
    if (lastAutoPlayedKeyRef.current === autoPlayKey) return

    const prompt = currentQuestion.prompt
    const initialAudioUrl = prompt?.audio_url_us || prompt?.audio_url || prompt?.audio_url_uk
    if (!prompt?.word && !initialAudioUrl && !currentQuestion.lexical_item_id) return

    lastAutoPlayedKeyRef.current = autoPlayKey
    const timer = setTimeout(() => {
      if (!canAutoPlayRef.current) return
      void playPronunciation({
        shouldPlay: () => canAutoPlayRef.current,
        word: prompt?.word,
        accent: 'us',
        audioUrl: initialAudioUrl,
        onMissingAudio: () =>
          autoGenerateMissingAudio({
            lexicalItemId: currentQuestion.lexical_item_id,
            word: prompt?.word,
            accent: 'us',
            rawAudioUrl: initialAudioUrl,
            promptRef: prompt,
          }),
      })
    }, 180)

    return () => {
      clearTimeout(timer)
      stopAudio()
    }
  }, [
    canAutoPlay,
    autoGenerateMissingAudio,
    currentQuestion,
    isLoading,
    liveFeedback,
    playPronunciation,
    questionRevision,
    reviewIndex,
    stopAudio,
  ])

  useEffect(() => {
    if (initializedRef.current) return
    initializedRef.current = true
    let isMounted = true

    async function initSession() {
      setIsLoading(true)
      try {
        if (initialSessionId) {
          const detail = await vocabularyService.readLearningSession(initialSessionId)
          if (!isMounted) return
          const activeId = detail.session_id || initialSessionId
          setSessionId(activeId)
          if (typeof detail.total_items === 'number') {
            setTotalCount(Math.max(1, detail.total_items))
          }
          if (typeof detail.resolved_count === 'number') {
            setResolvedCount(detail.resolved_count)
          }
          if (typeof detail.elapsed_seconds === 'number') {
            setInitialElapsedSeconds(detail.elapsed_seconds)
            elapsedSecondsRef.current = detail.elapsed_seconds
          }
          revisionRef.current = typeof detail.revision === 'number' ? detail.revision : 0

          try {
            const resumed = await vocabularyService.saveLearningSession(activeId, {
              action: 'RESUME',
              expected_revision: revisionRef.current,
              elapsed_seconds: elapsedSecondsRef.current,
            })
            if (typeof resumed?.revision === 'number') {
              revisionRef.current = resumed.revision
            }
          } catch {}

          await fetchNextQuestion(activeId)

          const draftObj =
            detail.draft ||
            (await AsyncStorage.getItem(`vocabulary-draft:${userId || 'guest'}:${activeId}`)
              .then((raw) => (raw ? (JSON.parse(raw) as Record<string, unknown>) : null))
              .catch(() => null))
          if (draftObj && isMounted) {
            if (typeof draftObj.user_input === 'string') setUserInput(draftObj.user_input)
            if (typeof draftObj.selected_option_id === 'string') {
              setSelectedOptionId(draftObj.selected_option_id)
            }
            if (typeof draftObj.is_flipped === 'boolean') setIsFlipped(draftObj.is_flipped)
          }
          return
        }

        const res = await vocabularyService.startLearningSession({
          source_type: sourceType,
          source_id: sourceId,
          session_mode: selectedMode,
          session_type: sessionType,
          session_key: randomUUID(),
        })

        if (!isMounted) return
        setSessionId(res.session_id)
        setTotalCount(res.total_items)
        revisionRef.current = typeof res.revision === 'number' ? res.revision : 0
        try {
          await AsyncStorage.setItem(activeSessionPointerKey, res.session_id)
        } catch {}

        await fetchNextQuestion(res.session_id)
      } catch (err) {
        if (!isMounted) return
        const quotaErr = extractDeckQuotaError(err)
        if (quotaErr) {
          showConfirm({
            title: isEn ? 'Free Plan Limit Reached' : 'Đạt giới hạn gói Miễn phí',
            message:
              quotaErr.message ||
              (isEn
                ? 'Free plan allows up to 3 saved/active decks. Remove a completed deck or upgrade to VIP.'
                : 'Gói Miễn phí chỉ lưu/học tối đa 3 bộ thẻ có sẵn. Hãy gỡ bớt bộ đã học xong hoặc nâng cấp VIP!'),
            confirmText: isEn ? 'Upgrade VIP' : 'Nâng cấp VIP',
            cancelText: isEn ? 'Later' : 'Để sau',
            variant: 'primary',
            onConfirm: () => {
              onExit()
              router.push('/upgrade')
            },
          })
          onExit()
          return
        }

        const isEmptySource =
          err instanceof ApiRequestError &&
          (err.status === 400 || err.message.includes('Không có thẻ hợp lệ'))

        if (isEmptySource) {
          const emptyCopy =
            sourceType === 'DUE_SRS'
              ? {
                  title: isEn ? 'All Caught Up!' : 'Chưa có từ đến hạn ôn tập SRS',
                  message: isEn
                    ? 'You have no vocabulary due for review right now. Learn new words from decks and they will automatically return at the optimal SRS interval.'
                    : 'Hiện tại chưa có từ vựng nào đến hạn ôn lại. Bạn có thể học thêm từ mới trong các bộ thẻ, hệ thống sẽ tự nhắc ôn đúng lúc sắp quên.',
                }
              : sourceType === 'WRONG_WORDS'
                ? {
                    title: isEn ? 'No Weak Words' : 'Chưa có từ hay sai cần ôn',
                    message: isEn
                      ? 'Great job! You currently have no active weak words to review.'
                      : 'Tuyệt vời! Hiện bạn không có từ hay sai nào cần củng cố.',
                  }
                : {
                    title: isEn ? 'No Cards Available' : 'Chưa có thẻ từ vựng hợp lệ',
                    message: isEn
                      ? 'This deck or topic currently has no valid cards to study.'
                      : 'Bộ thẻ hoặc chủ đề này hiện chưa có thẻ từ vựng hợp lệ để bắt đầu phiên học.',
                  }
          setInitErrorState({ ...emptyCopy, isEmptySource: true })
          return
        }

        const fallbackMsg =
          err instanceof Error && err.message
            ? err.message
            : isEn
              ? 'Failed to start learning session.'
              : 'Không thể bắt đầu phiên học, vui lòng thử lại sau.'
        console.warn('Không thể khởi tạo phiên học:', fallbackMsg)
        setInitErrorState({
          title: isEn ? 'Unable to start session' : 'Không thể bắt đầu phiên học',
          message: fallbackMsg,
          isEmptySource: false,
        })
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    initSession()

    return () => {
      isMounted = false
    }
  }, [
    initialSessionId,
    sourceType,
    sourceId,
    sessionType,
    selectedMode,
    userId,
    activeSessionPointerKey,
    fetchNextQuestion,
    isEn,
  ])

  // Kiểm tra trạng thái đã lưu vào sổ tay
  useEffect(() => {
    if (!currentQuestion?.lexical_item_id || !userId) {
      setIsSaved(false)
      return
    }
    vocabularyService
      .getSavedMeaningIndices(userId, currentQuestion.lexical_item_id)
      .then((indices) => setIsSaved(indices.length > 0))
      .catch(() => setIsSaved(false))
  }, [currentQuestion?.lexical_item_id, userId])

  const handleToggleSave = async () => {
    if (!userId) {
      showToast({
        title: t('auth.login'),
        message: isEn ? 'Please login to save words' : 'Vui lòng đăng nhập để lưu từ vựng',
        type: 'info',
      })
      return
    }
    if (!currentQuestion?.lexical_item_id) return

    try {
      setIsSaving(true)
      const meaningIdx = currentQuestion.meaning_index ?? 0
      if (isSaved) {
        await vocabularyService.unsaveVocabulary(userId, currentQuestion.lexical_item_id, meaningIdx)
        setIsSaved(false)
      } else {
        await vocabularyService.saveVocabulary(userId, currentQuestion.lexical_item_id, meaningIdx)
        setIsSaved(true)
      }
    } catch {
      showToast({
        title: isEn ? 'Error' : 'Lỗi',
        message: isEn ? 'Failed to update saved status' : 'Không thể cập nhật trạng thái lưu từ',
        type: 'error',
      })
    } finally {
      setIsSaving(false)
    }
  }

  // 2. Nộp câu trả lời để Server tự đánh giá
  const handleSubmitAnswer = async (answerRaw: string) => {
    if (!sessionId || !currentQuestion || isSubmitting || liveFeedback || reviewIndex !== null) return

    stopAudio()
    setIsSubmitting(true)
    const timeSpent = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000))

    try {
      const res = await vocabularyService.submitLearningAnswer(sessionId, {
        lexical_item_id: currentQuestion.lexical_item_id,
        question_id: currentQuestion.question_id,
        request_key: randomUUID(),
        mode: currentQuestion.mode,
        answer_raw: answerRaw,
        time_spent_seconds: timeSpent,
      })

      if (typeof res.revision === 'number') {
        revisionRef.current = res.revision
      }
      if (currentQuestion.mode !== 'FLASHCARD') {
        setFeedback(res)
      }
      const snapshot: AnsweredCardSnapshot = {
        lexical_item_id: currentQuestion.lexical_item_id,
        question_id: currentQuestion.question_id,
        mode: currentQuestion.mode,
        prompt: currentQuestion.prompt,
        options: currentQuestion.options,
        userAnswer: liveUserInput || answerRaw,
        selectedOptionId: liveSelectedOptionId,
        isFlipped: liveIsFlipped,
        feedback: res,
      }
      setAnsweredCards((prev) => {
        const key = snapshot.question_id || snapshot.lexical_item_id
        if (prev.some((c) => (c.question_id || c.lexical_item_id) === key)) {
          return prev
        }
        return [...prev, snapshot]
      })

      playLearningSoundEffect(res.is_correct ? 'correct' : 'incorrect')
      if (res.is_correct) {
        setCorrectStreak((prev) => prev + 1)
        setWrongItems((prev) =>
          prev.filter((it) => it.id !== currentQuestion.lexical_item_id),
        )
      } else {
        setCorrectStreak(0)
        setWrongItems((prev) => {
          if (prev.some((it) => it.id === currentQuestion.lexical_item_id)) {
            return prev
          }
          return [
            ...prev,
            {
              id: currentQuestion.lexical_item_id,
              word: currentQuestion.prompt.word || res.correct_answer,
              meaningVi: res.meaning_vi || currentQuestion.prompt.meaning_vi || '',
              ipa: currentQuestion.prompt.ipa,
            },
          ]
        })
      }

      if (res.progress) {
        setResolvedCount(res.progress.resolved)
        if (res.progress.is_relearning !== undefined) {
          setIsRelearning(Boolean(res.progress.is_relearning))
        }
      }

      clearAutoAdvanceTimer()
      if (currentQuestion.mode === 'FLASHCARD') {
        void fetchNextQuestion(sessionId)
      } else if (res.is_correct) {
        autoAdvanceTimerRef.current = setTimeout(() => {
          autoAdvanceTimerRef.current = null
          void fetchNextQuestion(sessionId)
        }, 650)
      }
    } catch (err) {
      console.error('Lỗi khi nộp câu trả lời:', err)
      showToast({
        type: 'error',
        message: isEn ? 'Could not submit your answer. Please try again.' : 'Chưa gửi được câu trả lời. Hãy thử lại.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleNextStep = useCallback(() => {
    clearAutoAdvanceTimer()
    if (reviewIndex !== null) {
      if (reviewIndex + 1 < answeredCards.length) {
        setReviewIndex(reviewIndex + 1)
      } else {
        setReviewIndex(null)
      }
      return
    }
    if (!sessionId) return
    void fetchNextQuestion(sessionId)
  }, [answeredCards.length, clearAutoAdvanceTimer, fetchNextQuestion, reviewIndex, sessionId])

  const canSwipeAdvanceRef = useRef(false)
  canSwipeAdvanceRef.current = Boolean(liveFeedback || reviewIndex !== null) && !isSubmitting && !isLoading
  const handleNextStepRef = useRef(handleNextStep)
  handleNextStepRef.current = handleNextStep

  const triggerSwipeAdvance = () => {
    if (!canSwipeAdvanceRef.current) return
    handleNextStepRef.current()
  }

  const quizSwipeNextGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-30, 30])
        .failOffsetY([-22, 22])
        .onEnd((e) => {
          if (e.translationX < -65 || e.velocityX < -600) {
            runOnJS(triggerSwipeAdvance)()
          }
        }),
    [],
  )

  const handleCloseModeModal = useCallback(() => {
    setShowModeModal(false)
  }, [])

  const [leaving, setLeaving] = useState(false)
  const exitDialogOpenRef = useRef(false)

  const handleInitiateExit = useCallback(
    (onConfirmAction?: unknown) => {
      if (exitDialogOpenRef.current) return
      exitDialogOpenRef.current = true
      showConfirm({
        title: isEn ? 'Exit Vocabulary Session?' : 'Rời khỏi phiên học từ vựng?',
        message: isEn
          ? 'Words you already practiced have been saved to your Spaced Repetition schedule. Are you sure you want to exit?'
          : 'Các từ bạn đã trả lời đã được lưu vào lịch ôn tập SRS. Bạn có chắc chắn muốn thoát không?',
        confirmText: isEn ? 'Exit' : 'Thoát ra',
        cancelText: isEn ? 'Stay' : 'Ở lại học tiếp',
        variant: 'destructive',
        onCancel: () => {
          exitDialogOpenRef.current = false
        },
        onConfirm: () => {
          exitDialogOpenRef.current = false
          setLeaving(true)
          if (typeof onConfirmAction === 'function') {
            ;(onConfirmAction as () => void)()
          } else {
            onExit()
          }
        },
      })
    },
    [isEn, onExit],
  )

  const hasActiveStudySession = Boolean(sessionId && currentQuestion && !isLoading && !leaving)
  usePreventRemove(hasActiveStudySession, ({ repeat }) => {
    handleInitiateExit(repeat)
  })
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!hasActiveStudySession) return false
      handleInitiateExit()
      return true
    })
    return () => sub.remove()
  }, [hasActiveStudySession, handleInitiateExit])

  const progressPercent = Math.min(100, Math.round((resolvedCount / Math.max(1, totalCount)) * 100))

  useEffect(() => {
    progressBarWidth.set(
      withTiming(progressPercent, {
        duration: 320,
        easing: Easing.out(Easing.cubic),
      }),
    )
  }, [progressPercent, progressBarWidth])

  const isReviewing =
    reviewIndex !== null && reviewIndex >= 0 && reviewIndex < answeredCards.length
  const reviewCard = isReviewing ? answeredCards[reviewIndex] : null
  const prompt = reviewCard ? reviewCard.prompt : currentQuestion?.prompt || {}
  const options = reviewCard ? reviewCard.options || [] : currentQuestion?.options || []
  const mode = reviewCard ? reviewCard.mode : currentQuestion?.mode || 'FLASHCARD'
  const userInput = reviewCard ? reviewCard.userAnswer : liveUserInput
  const selectedOptionId = reviewCard ? reviewCard.selectedOptionId : liveSelectedOptionId
  const isFlipped = reviewCard ? true : liveIsFlipped
  const feedback = reviewCard ? reviewCard.feedback : liveFeedback
  const cardTransitionKey = reviewCard
    ? `review-${reviewIndex}-${reviewCard.lexical_item_id}`
    : `${currentQuestion?.lexical_item_id || 'card'}-${questionRevision}`
  const displayIndex = isReviewing ? (reviewIndex ?? 0) + 1 : currentIndex

  const getModeLabel = (m: string) => {
    switch (m) {
      case 'FLASHCARD':
        return isEn ? 'Flashcard' : 'Thẻ từ (Flashcard)'
      case 'MULTIPLE_CHOICE':
        return isEn ? 'Multiple Choice' : 'Trắc nghiệm nghĩa'
      case 'REVERSE':
        return isEn ? 'Reverse Quiz' : 'Trắc nghiệm đảo'
      case 'TYPE_WORD':
        return isEn ? 'Type Word' : 'Gõ từ vựng'
      case 'LISTEN_TYPE':
        return isEn ? 'Listen & Type' : 'Nghe & Chép chính tả'
      case 'CONTEXT':
        return isEn ? 'Context Cloze' : 'Điền ngữ cảnh'
      default:
        return isEn ? 'Smart Adaptive' : 'Thích ứng thông minh'
    }
  }

  if (isLoading && !currentQuestion) {
    return (
      <View className="flex-1 bg-background items-center justify-center p-6">
        <ActivityIndicator size="large" color={colors.primary} />
        <Text className="text-xs font-semibold text-textSecondary mt-3">
          {isEn ? 'Preparing adaptive session...' : 'Đang chuẩn bị phiên học thích ứng...'}
        </Text>
      </View>
    )
  }

  if (initErrorState || !currentQuestion) {
    return (
      <View className="flex-1 bg-background items-center justify-center px-6">
        <View className="w-full max-w-sm bg-surface rounded-3xl p-6 border border-border/80 items-center shadow-xs">
          <View
            className={`w-14 h-14 rounded-2xl items-center justify-center mb-4 border ${
              initErrorState?.isEmptySource
                ? 'bg-primarySoft border-primary/20'
                : 'bg-errorSoft border-error/25'
            }`}
          >
            {initErrorState?.isEmptySource ? (
              <Check size={26} color={colors.primary} strokeWidth={2.5} />
            ) : (
              <AlertTriangle size={26} color={colors.error} strokeWidth={2.2} />
            )}
          </View>
          <Text className="text-base font-black text-textPrimary text-center">
            {initErrorState?.title ||
              (isEn ? 'No cards available' : 'Chưa có từ vựng để ôn tập')}
          </Text>
          <Text className="text-xs text-textSecondary text-center leading-5 mt-2 mb-6">
            {initErrorState?.message ||
              (isEn
                ? 'Please return and choose another deck to continue learning.'
                : 'Vui lòng quay lại và chọn bộ thẻ khác để tiếp tục học tập.')}
          </Text>
          <TouchableOpacity
            onPress={onExit}
            activeOpacity={0.85}
            className="w-full bg-primary py-3.5 rounded-2xl items-center justify-center"
          >
            <Text className="text-xs font-black text-white">
              {isEn ? 'Go Back' : 'Quay lại'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-background"
    >
      <View className="px-4 pt-3 pb-2">
        <View className="flex-row items-center justify-between mb-3">
          <TouchableOpacity
            onPress={handleInitiateExit}
            className="w-10 h-10 rounded-2xl bg-surface border border-border items-center justify-center shadow-2xs"
            activeOpacity={0.7}
          >
            <X size={18} color={colors.textPrimary} />
          </TouchableOpacity>

          <View className="flex-row items-center gap-1.5">
            <Text className="text-sm font-black text-textPrimary">
              {mode === 'FLASHCARD'
                ? isEn
                  ? `Card ${displayIndex}/${totalCount}`
                  : `Thẻ ${displayIndex}/${totalCount}`
                : isEn
                ? `Question ${displayIndex}/${totalCount}`
                : `Câu ${displayIndex}/${totalCount}`}
            </Text>

            {isRelearning && (
              <View className="flex-row items-center gap-1 bg-warningSoft border border-warning/30 px-2.5 py-0.5 rounded-full">
                <RotateCcw size={11} color="#d97706" />
                <Text className="text-[10px] font-extrabold text-warning">
                  {isEn ? 'Recall' : 'Ôn lại'}
                </Text>
              </View>
            )}
          </View>

          <SessionTimerBadge
            initialSeconds={initialElapsedSeconds}
            elapsedSecondsRef={elapsedSecondsRef}
            color={colors.primary}
          />
        </View>

        <View className="h-2 w-full bg-surfaceSubtle rounded-full overflow-hidden border border-border/50">
          <Animated.View
            className="h-full rounded-full bg-primary"
            style={progressAnimatedStyle}
          />
        </View>

        <View className="flex-row justify-between items-center mt-2 px-0.5">
          <TouchableOpacity
            className="flex-row items-center gap-1.5 bg-surface px-3 py-1.5 rounded-full border border-border/80"
            onPress={() => setShowModeModal(true)}
            activeOpacity={0.75}
          >
            <Brain size={13} color={colors.primary} />
            <Text className="text-[11.5px] font-extrabold text-primary">{getModeLabel(mode)}</Text>
            <ChevronDown size={13} color={colors.primary} />
          </TouchableOpacity>

          {correctStreak > 1 ? (
            <View className="flex-row items-center gap-1 bg-warningSoft px-2.5 py-1 rounded-full border border-warning/25">
              <Sparkles size={12} color="#f59e0b" />
              <Text className="text-[11px] font-black text-warning">
                {correctStreak} streak!
              </Text>
            </View>
          ) : null}
        </View>

        {!isReviewing && currentQuestion?.notice ? (
          <View className="mt-2 bg-primarySoft border border-primary/20 rounded-xl px-3 py-2 flex-row items-center gap-2">
            <AlertTriangle size={13} color={colors.primary} />
            <Text className="flex-1 text-[11px] font-semibold text-primary">
              {currentQuestion.notice}
            </Text>
          </View>
        ) : null}
      </View>

      {mode === 'FLASHCARD' ? (
        <FlashcardStageView
          cardKey={cardTransitionKey}
          prompt={prompt}
          isEn={isEn}
          isFlipped={isFlipped}
          isSaved={isSaved}
          isSaving={isSaving}
          isSubmitting={isSubmitting}
          isLoadingNext={isLoading}
          feedback={feedback}
          bottomInset={insets.bottom}
          onFlip={isReviewing ? () => {} : flipCard}
          onPlayAudio={(accent) => handlePlayAudio(accent)}
          onToggleSave={handleToggleSave}
          onSubmitRating={isReviewing ? () => {} : (rating) => handleSubmitAnswer(rating)}
          onContinue={handleNextStep}
        />
      ) : (
      <GestureDetector gesture={quizSwipeNextGesture}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 24) + 16 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-xs mb-4">
          <View className="flex-row justify-between items-center mb-3">
            <View className="bg-surfaceSubtle px-2.5 py-1 rounded-lg border border-border/60">
              <Text className="text-[10px] font-extrabold text-textSecondary uppercase">
                {prompt.part_of_speech || (isEn ? 'Vocabulary' : 'Từ vựng')}
              </Text>
            </View>

            <TouchableOpacity
              className={`w-8 h-8 rounded-xl items-center justify-center border ${
                isSaved ? 'bg-primary border-primary' : 'bg-surfaceSubtle border-border/70'
              }`}
              onPress={handleToggleSave}
              disabled={isSaving}
              activeOpacity={0.7}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color={isSaved ? '#ffffff' : colors.primary} />
              ) : (
                <Bookmark
                  size={14}
                  color={isSaved ? '#ffffff' : colors.textSecondary}
                  fill={isSaved ? '#ffffff' : 'transparent'}
                />
              )}
            </TouchableOpacity>
          </View>

          {/* ==================== 2 & 3. MULTIPLE CHOICE & REVERSE ==================== */}
          {(mode === 'MULTIPLE_CHOICE' || mode === 'REVERSE') && (
            <View className="items-center">
              <View className="items-center mb-5">
                <Text className="text-[11px] font-bold text-textTertiary uppercase">
                  {mode === 'REVERSE'
                    ? isEn
                      ? 'Select matching English word'
                      : 'Chọn từ tiếng Anh phù hợp'
                    : isEn
                    ? 'Select correct Vietnamese meaning'
                    : 'Chọn nghĩa tiếng Việt chính xác'}
                </Text>

                <Text className="text-2xl font-black text-textPrimary text-center mt-2">
                  {mode === 'REVERSE' ? prompt.meaning_vi : prompt.word}
                </Text>

                {prompt.ipa && mode !== 'REVERSE' ? (
                  <Text className="text-xs font-mono text-textTertiary mt-0.5">/{prompt.ipa}/</Text>
                ) : null}

                {mode !== 'REVERSE' ? (
                  <View className="flex-row gap-2 mt-2.5">
                    <TouchableOpacity
                      className="flex-row items-center bg-primarySoft px-3 py-1 rounded-xl gap-1 border border-primary/20"
                      onPress={() => handlePlayAudio('us')}
                      activeOpacity={0.7}
                    >
                      <Volume2 size={13} color={colors.primary} />
                      <Text className="text-[11px] font-extrabold text-primary">en-US</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      className="flex-row items-center bg-primarySoft px-3 py-1 rounded-xl gap-1 border border-primary/20"
                      onPress={() => handlePlayAudio('uk')}
                      activeOpacity={0.7}
                    >
                      <Volume2 size={13} color={colors.primary} />
                      <Text className="text-[11px] font-extrabold text-primary">en-UK</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>

              {/* Options */}
              <View className="w-full gap-2.5">
                {options.map((opt) => {
                  const isSelected = selectedOptionId === opt.id
                  const isCorrect = opt.id === currentQuestion?.lexical_item_id
                  const isWrongPick = isSelected && feedback && !feedback.is_correct

                  let cardStyle = 'bg-surfaceSubtle border-border/80'
                  let textStyle = 'text-textPrimary'

                  if (feedback) {
                    if (isCorrect) {
                      cardStyle = 'bg-emerald-500/15 border-emerald-500'
                      textStyle = 'text-emerald-700 dark:text-emerald-300 font-black'
                    } else if (isWrongPick) {
                      cardStyle = 'bg-rose-500/15 border-rose-500'
                      textStyle = 'text-rose-600 dark:text-rose-300 font-bold'
                    } else {
                      cardStyle = 'bg-surfaceSubtle opacity-40 border-border/50'
                    }
                  } else if (isSelected) {
                    cardStyle = 'bg-primarySoft border-primary'
                    textStyle = 'text-primary font-bold'
                  }

                  return (
                    <TouchableOpacity
                      key={opt.id}
                      className={`p-3.5 rounded-2xl border flex-row items-center justify-between ${cardStyle}`}
                      onPress={() => {
                        if (!feedback && !isSubmitting) {
                          setSelectedOptionId(opt.id)
                          handleSubmitAnswer(opt.id)
                        }
                      }}
                      disabled={Boolean(feedback) || isSubmitting}
                      activeOpacity={0.7}
                    >
                      <Text className={`text-xs flex-1 pr-2 ${textStyle}`}>{opt.text}</Text>
                      {feedback && isCorrect ? (
                        <Check size={16} color={colors.success} />
                      ) : feedback && isWrongPick ? (
                        <X size={16} color={colors.error} />
                      ) : null}
                    </TouchableOpacity>
                  )
                })}
              </View>
            </View>
          )}

          {/* ==================== 4. MODE: TYPE WORD ==================== */}
          {mode === 'TYPE_WORD' && (
            <View className="items-center">
              <View className="items-center mb-4">
                <Text className="text-[11px] font-bold text-textTertiary uppercase">
                  {isEn ? 'Type the English word' : 'Đánh máy từ tiếng Anh'}
                </Text>
                <Text className="text-xl font-black text-textPrimary text-center mt-2">
                  {prompt.meaning_vi}
                </Text>
                {prompt.first_letter_hint ? (
                  <View className="flex-row items-center gap-1 mt-1.5 bg-primarySoft px-3 py-1 rounded-full border border-primary/20">
                    <Text className="text-[11px] font-bold text-primary">
                      {isEn ? 'Starts with:' : 'Bắt đầu bằng:'}{' '}
                      <Text className="font-mono">{prompt.first_letter_hint.toUpperCase()}...</Text>{' '}
                      ({prompt.word_length} {isEn ? 'chars' : 'ký tự'})
                    </Text>
                  </View>
                ) : null}
              </View>

              <TextInput
                className="w-full bg-surfaceSubtle border-2 border-border/80 rounded-2xl p-3.5 text-center text-lg font-black text-textPrimary tracking-wider"
                placeholder={isEn ? 'Type English word here...' : 'Gõ từ tiếng Anh vào đây...'}
                placeholderTextColor={colors.textTertiary}
                value={userInput}
                onChangeText={setUserInput}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!feedback && !isSubmitting}
              />

              {!feedback && (
                <TouchableOpacity
                  className={`w-full mt-4 py-3.5 rounded-2xl items-center justify-center shadow-xs ${
                    userInput.trim() ? 'bg-primary' : 'bg-primary/40'
                  }`}
                  disabled={!userInput.trim() || isSubmitting}
                  onPress={() => handleSubmitAnswer(userInput.trim())}
                  activeOpacity={0.85}
                >
                  <Text className="text-xs font-black text-white">
                    {isEn ? 'Check Answer' : 'Kiểm tra'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* ==================== 5. MODE: LISTEN & TYPE ==================== */}
          {mode === 'LISTEN_TYPE' && (
            <View className="items-center">
              <View className="items-center mb-4">
                <Text className="text-[11px] font-bold text-textTertiary uppercase">
                  {isEn ? 'Listen & Type' : 'Nghe và chép chính tả'}
                </Text>
                <Text className="text-xs text-textSecondary text-center mt-1">
                  {isEn ? 'Listen carefully and type the word' : 'Nghe phát âm chuẩn và gõ lại từ vựng'}
                </Text>

                <View className="flex-row gap-3 mt-4">
                  <TouchableOpacity
                    className="flex-row items-center justify-center bg-primary px-5 py-3 rounded-2xl gap-2 shadow-xs"
                    onPress={() => handlePlayAudio('us')}
                    activeOpacity={0.8}
                  >
                    <Volume2 size={18} color="#ffffff" />
                    <Text className="text-xs font-black text-white">en-US</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    className="flex-row items-center justify-center bg-surfaceSubtle border border-border/80 px-5 py-3 rounded-2xl gap-2"
                    onPress={() => handlePlayAudio('uk')}
                    activeOpacity={0.7}
                  >
                    <Volume2 size={18} color={colors.textPrimary} />
                    <Text className="text-xs font-bold text-textPrimary">en-UK</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <TextInput
                className="w-full bg-surfaceSubtle border-2 border-border/80 rounded-2xl p-3.5 text-center text-lg font-black text-textPrimary tracking-wider"
                placeholder={isEn ? 'Type what you hear...' : 'Nhập từ nghe được...'}
                placeholderTextColor={colors.textTertiary}
                value={userInput}
                onChangeText={setUserInput}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!feedback && !isSubmitting}
              />

              {!feedback && (
                <TouchableOpacity
                  className={`w-full mt-4 py-3.5 rounded-2xl items-center justify-center shadow-xs ${
                    userInput.trim() ? 'bg-primary' : 'bg-primary/40'
                  }`}
                  disabled={!userInput.trim() || isSubmitting}
                  onPress={() => handleSubmitAnswer(userInput.trim())}
                  activeOpacity={0.85}
                >
                  <Text className="text-xs font-black text-white">
                    {isEn ? 'Check Answer' : 'Kiểm tra'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* ==================== 6. MODE: CONTEXT CLOZE ==================== */}
          {mode === 'CONTEXT' && (
            <View className="items-center">
              <View className="items-center mb-4">
                <Text className="text-[11px] font-bold text-textTertiary uppercase">
                  {isEn ? 'Context Cloze' : 'Điền từ vào ngữ cảnh câu'}
                </Text>

                <View className="bg-surfaceSubtle p-4 rounded-2xl border border-border/70 mt-3 w-full">
                  <Text className="text-base font-bold text-textPrimary text-center leading-6">
                    {prompt.context_sentence_en}
                  </Text>
                  {prompt.context_sentence_vi ? (
                    <Text className="text-xs text-textSecondary text-center mt-2 italic">
                      "{prompt.context_sentence_vi}"
                    </Text>
                  ) : null}
                </View>

                {prompt.meaning_vi ? (
                  <Text className="text-xs text-textTertiary mt-2">
                    {isEn ? 'Meaning clue:' : 'Gợi ý nghĩa:'}{' '}
                    <Text className="font-bold text-textPrimary">{prompt.meaning_vi}</Text>
                  </Text>
                ) : null}
              </View>

              <TextInput
                className="w-full bg-surfaceSubtle border-2 border-border/80 rounded-2xl p-3.5 text-center text-base font-black text-textPrimary"
                placeholder={isEn ? 'Fill in the blank...' : 'Điền từ vào chỗ trống...'}
                placeholderTextColor={colors.textTertiary}
                value={userInput}
                onChangeText={setUserInput}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!feedback && !isSubmitting}
              />

              {!feedback && (
                <TouchableOpacity
                  className={`w-full mt-4 py-3.5 rounded-2xl items-center justify-center shadow-xs ${
                    userInput.trim() ? 'bg-primary' : 'bg-primary/40'
                  }`}
                  disabled={!userInput.trim() || isSubmitting}
                  onPress={() => handleSubmitAnswer(userInput.trim())}
                  activeOpacity={0.85}
                >
                  <Text className="text-xs font-black text-white">
                    {isEn ? 'Check Answer' : 'Kiểm tra'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* ==================== SERVER FEEDBACK BOX ==================== */}
          {feedback && (
            <View
              className={`mt-5 p-4 rounded-2xl border ${
                mode === 'FLASHCARD'
                  ? feedback.is_correct
                    ? 'bg-emerald-500/10 border-emerald-500/30'
                    : 'bg-primarySoft/50 border-primary/30'
                  : feedback.result === 'CORRECT'
                  ? 'bg-emerald-500/10 border-emerald-500/30'
                  : feedback.result === 'NEAR_CORRECT'
                  ? 'bg-amber-500/10 border-amber-500/30'
                  : 'bg-rose-500/10 border-rose-500/30'
              }`}
            >
              {mode !== 'FLASHCARD' &&
              feedback.result !== 'CORRECT' &&
              feedback.result !== 'NEAR_CORRECT' ? (
                <Text className="text-xs font-semibold text-textPrimary">
                  {isEn ? 'Incorrect, the answer is: ' : 'Chưa chính xác, đáp án là: '}
                  <Text className="font-black text-textPrimary underline">
                    {feedback.correct_answer}
                  </Text>
                </Text>
              ) : (
                <View className="flex-row items-start gap-3">
                  <View
                    className={`w-7 h-7 rounded-xl items-center justify-center ${
                      mode === 'FLASHCARD'
                        ? feedback.is_correct
                          ? 'bg-emerald-500'
                          : 'bg-primary'
                        : feedback.result === 'CORRECT'
                        ? 'bg-emerald-500'
                        : 'bg-amber-500'
                    }`}
                  >
                    {mode === 'FLASHCARD' ? (
                      feedback.is_correct ? (
                        <Check size={16} color="#ffffff" />
                      ) : (
                        <RotateCcw size={14} color="#ffffff" />
                      )
                    ) : feedback.result === 'CORRECT' ? (
                      <Check size={16} color="#ffffff" />
                    ) : (
                      <AlertTriangle size={15} color="#ffffff" />
                    )}
                  </View>

                  <View className="flex-1">
                    <Text className="text-xs font-black text-textPrimary">
                      {mode === 'FLASHCARD'
                        ? feedback.is_correct
                          ? isEn
                            ? 'Recorded! 👍'
                            : 'Đã ghi nhận! 👍'
                          : isEn
                          ? 'Will review this card at the end! 🔁'
                          : 'Sẽ ôn lại thẻ này ở cuối phiên! 🔁'
                        : feedback.is_recovered
                        ? isEn
                          ? '🎉 Recovered!'
                          : '🎉 Phục hồi thành công!'
                        : feedback.result === 'CORRECT'
                        ? isEn
                          ? 'Correct! Excellent 🎉'
                          : 'Chính xác! Xuất sắc 🎉'
                        : isEn
                        ? 'Almost Correct! (Typo detected)'
                        : 'Suýt đúng rồi! (Phát hiện lỗi chính tả nhẹ)'}
                    </Text>

                    {mode !== 'FLASHCARD' && feedback.result === 'NEAR_CORRECT' && (
                      <Text className="text-xs text-textSecondary mt-1">
                        {isEn ? 'Correct answer:' : 'Đáp án đúng là:'}{' '}
                        <Text className="font-black text-textPrimary underline">
                          {feedback.correct_answer}
                        </Text>
                      </Text>
                    )}

                    {feedback.message ? (
                      <Text className="text-[11px] text-textTertiary mt-1">{feedback.message}</Text>
                    ) : null}
                  </View>
                </View>
              )}

              {/* Continue Button */}
              <TouchableOpacity
                className="mt-3.5 py-3 rounded-xl bg-primary flex-row items-center justify-center gap-2 shadow-xs"
                onPress={handleNextStep}
                activeOpacity={0.85}
              >
                <Text className="text-xs font-black text-white">{isEn ? 'Continue' : 'Tiếp tục'}</Text>
                <ArrowRight size={14} color="#ffffff" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
      </GestureDetector>
      )}

      <AppModal
        visible={showModeModal}
        onClose={handleCloseModeModal}
        title={isEn ? 'Select Learning Mode' : 'Chọn chế độ học'}
        subtitle={
          isEn
            ? 'Customize your vocabulary practice session'
            : 'Tùy chỉnh phương pháp luyện tập từ vựng'
        }
        maxWidth={400}
      >
        <View className="gap-2 py-1">
          {[
            {
              id: 'SMART_ADAPTIVE',
              icon: '🧠',
              title: isEn ? 'Smart Adaptive (Recommended)' : 'Thích ứng thông minh (Khuyên dùng)',
              desc: isEn
                ? 'Dynamically varies question types based on progress'
                : 'Tự động luân chuyển dạng bài theo tiến độ',
            },
            {
              id: 'FLASHCARD',
              icon: '🗂️',
              title: isEn ? 'Flashcard Flip' : 'Thẻ từ (Flashcard 3D)',
              desc: isEn ? 'Flip card, listen & self-rate' : 'Lật thẻ, nghe phát âm và tự đánh giá',
            },
            {
              id: 'MULTIPLE_CHOICE',
              icon: '📝',
              title: isEn ? 'Multiple Choice' : 'Trắc nghiệm nghĩa',
              desc: isEn ? 'Pick correct Vietnamese meaning' : 'Chọn nghĩa tiếng Việt chính xác',
            },
            {
              id: 'REVERSE',
              icon: '🔄',
              title: isEn ? 'Reverse Quiz' : 'Trắc nghiệm đảo',
              desc: isEn ? 'Pick correct English word' : 'Chọn từ tiếng Anh phù hợp với nghĩa',
            },
            {
              id: 'TYPE_WORD',
              icon: '⌨️',
              title: isEn ? 'Type Word' : 'Gõ từ vựng',
              desc: isEn ? 'Type with first letter hint' : 'Tự gõ từ vựng với gợi ý chữ cái đầu',
            },
            {
              id: 'LISTEN_TYPE',
              icon: '🎧',
              title: isEn ? 'Listen & Type' : 'Nghe & Chép chính tả',
              desc: isEn ? 'Listen to audio and spell the word' : 'Nghe audio chuẩn và chép chính tả',
            },
            {
              id: 'CONTEXT',
              icon: '📖',
              title: isEn ? 'Context Cloze' : 'Điền ngữ cảnh',
              desc: isEn ? 'Fill word in sentence blank' : 'Điền từ thích hợp vào chỗ trống câu',
            },
          ].map((item) => {
            const isSelected = selectedMode === item.id
            return (
              <TouchableOpacity
                key={item.id}
                className={`p-3.5 rounded-2xl border flex-row items-center gap-3 ${
                  isSelected ? 'bg-primarySoft border-primary' : 'bg-surfaceSubtle border-border/80'
                }`}
                onPress={() => {
                  clearAutoAdvanceTimer()
                  setSelectedMode(item.id as ExerciseMode)
                  setShowModeModal(false)
                  if (sessionId) {
                    fetchNextQuestion(sessionId, item.id)
                  }
                }}
                activeOpacity={0.7}
              >
                <Text className="text-xl">{item.icon}</Text>
                <View className="flex-1">
                  <Text
                    className={`text-xs font-black ${
                      isSelected ? 'text-primary' : 'text-textPrimary'
                    }`}
                  >
                    {item.title}
                  </Text>
                  <Text className="text-[10px] text-textTertiary mt-0.5">{item.desc}</Text>
                </View>
                {isSelected && <Check size={16} color={colors.primary} />}
              </TouchableOpacity>
            )
          })}
        </View>
      </AppModal>
    </KeyboardAvoidingView>
  )
}
