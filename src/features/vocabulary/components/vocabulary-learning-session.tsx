// Interactive Adaptive Learning Engine Runner trên Mobile (Hỗ trợ 7 chế độ học, Server-side Grading, Typo Feedback)
import { useState, useEffect, useRef, useCallback } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
} from 'react-native'
import { useTranslation } from 'react-i18next'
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
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { showToast, showAlert, showConfirm } from '@/components/ui/feedback/feedback.service'
import type {
  ExerciseMode,
  QuestionPrompt,
  QuestionOption,
  FeedbackState,
  LearningResult,
  WeakVocabularyItem,
} from '../types/vocabulary.session'

interface VocabularyLearningSessionProps {
  sourceType?: 'DECK' | 'TOPIC' | 'WRONG_WORDS' | 'DUE_SRS'
  sourceId?: string
  deckTitle?: string
  initialMode?: ExerciseMode
  sessionType?: 'LEARN_NEW' | 'REVIEW'
  onComplete: (result: LearningResult) => void
  onExit: () => void
}

export function VocabularyLearningSession({
  sourceType = 'DECK',
  sourceId,
  initialMode = 'SMART_ADAPTIVE',
  sessionType = 'LEARN_NEW',
  onComplete,
  onExit,
}: VocabularyLearningSessionProps) {
  const { t, i18n } = useTranslation()
  const isEn = i18n.language === 'en'

  const user = useAuthStore((state) => state.user)
  const userId = user?.user_id

  const [sessionId, setSessionId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedMode, setSelectedMode] = useState<ExerciseMode>(initialMode)
  const [showModeModal, setShowModeModal] = useState(false)

  // Current Question
  const [currentQuestion, setCurrentQuestion] = useState<{
    lexical_item_id: string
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
  const [userInput, setUserInput] = useState('')
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null)
  const [isFlipped, setIsFlipped] = useState(false)
  const [feedback, setFeedback] = useState<FeedbackState | null>(null)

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

  const { playPronunciation } = useImperativeAudioPlayer()

  // Timer & Flip Animations
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const startTimeRef = useRef<number>(Date.now())
  const flipAnimation = useRef(new Animated.Value(0)).current

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60)
    const secs = totalSec % 60
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  const handlePlayAudio = (accent: 'us' | 'uk' | 'word') => {
    if (!currentQuestion) return
    const p = currentQuestion.prompt
    const normalizedAccent = accent === 'uk' ? 'uk' : 'us'
    const audioUrl =
      normalizedAccent === 'uk' ? p.audio_url_uk || p.audio_url : p.audio_url_us || p.audio_url
    void playPronunciation({
      word: p.word,
      accent: normalizedAccent,
      audioUrl,
    })
  }

  const flipCard = () => {
    const nextFlipped = !isFlipped
    setIsFlipped(nextFlipped)
    flipAnimation.stopAnimation()
    Animated.timing(flipAnimation, {
      toValue: nextFlipped ? 180 : 0,
      duration: 320,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }

  const frontInterpolate = flipAnimation.interpolate({
    inputRange: [0, 180],
    outputRange: ['0deg', '180deg'],
  })

  const frontOpacity = flipAnimation.interpolate({
    inputRange: [0, 89, 90, 180],
    outputRange: [1, 1, 0, 0],
  })

  const backInterpolate = flipAnimation.interpolate({
    inputRange: [0, 180],
    outputRange: ['180deg', '360deg'],
  })

  const backOpacity = flipAnimation.interpolate({
    inputRange: [0, 89, 90, 180],
    outputRange: [0, 0, 1, 1],
  })

  // 1. Khởi tạo phiên học từ Backend Learning Engine
  const fetchNextQuestion = useCallback(
    async (activeSessionId: string, requestedMode?: string, targetVocabId?: string) => {
      setIsLoading(true)
      setFeedback(null)
      setUserInput('')
      setSelectedOptionId(null)
      setIsFlipped(false)
      flipAnimation.setValue(0)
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

        setCurrentQuestion({
          lexical_item_id: q.lexical_item_id || '',
          mode: q.mode || 'FLASHCARD',
          prompt: q.prompt || {},
          options: q.options || [],
          progress: q.progress,
        })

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

        if (q.prompt?.word || q.prompt?.audio_url_us || q.prompt?.audio_url) {
          void playPronunciation({
            word: q.prompt?.word,
            accent: 'us',
            audioUrl: q.prompt?.audio_url_us || q.prompt?.audio_url,
          })
        }
      } catch (err) {
        console.error('Lỗi khi tải câu hỏi kế tiếp:', err)
        showAlert({
          title: isEn ? 'Error' : 'Lỗi',
          message: isEn ? 'Failed to fetch next question.' : 'Không thể tải câu hỏi kế tiếp.',
          type: 'error',
        })
      } finally {
        setIsLoading(false)
      }
    },
    [isEn, playPronunciation, selectedMode],
  )

  const handleFinishSession = async (activeSessionId: string) => {
    try {
      const summary = await vocabularyService.completeLearningSession(activeSessionId)
      const totalWords = Math.max(1, summary.total_words || 1)
      const correctAnswers = Math.min(totalWords, Math.max(0, summary.correct_count ?? 0))
      const accuracy = Math.min(100, Math.max(0, summary.accuracy_percent ?? 0))

      const result: LearningResult = {
        totalWords,
        totalItems: summary.total_items ?? totalWords,
        correctAnswers,
        firstTryCorrectCount: summary.first_try_correct_count ?? correctAnswers,
        recoveredCount: summary.recovered_count ?? 0,
        recoveryBonusXp: summary.recovery_bonus_xp ?? 0,
        firstTryAccuracy: summary.accuracy_percent ?? accuracy,
        assessmentType: summary.assessment_type || 'TESTED',
        accuracy,
        xpEarned: summary.xp_earned,
        durationSeconds: summary.duration_seconds || elapsedSeconds,
        skillBreakdown: {
          meaning: accuracy,
          spelling: Math.min(100, Math.max(0, Math.round(accuracy * 0.95))),
          listening: Math.min(100, Math.max(0, Math.round(accuracy * 1.05))),
          context: accuracy,
        },
        weakWords: wrongItems,
      }

      showToast({
        type: 'success',
        title: isEn ? 'Session Completed!' : 'Hoàn thành phiên học! 🎉',
        message: isEn
          ? `You achieved ${accuracy}% accuracy.`
          : `Bạn đạt ${accuracy}% độ chính xác.`,
      })

      onComplete(result)
    } catch (err) {
      console.error('Lỗi khi chốt phiên học:', err)
      onExit()
    }
  }

  useEffect(() => {
    let isMounted = true

    async function initSession() {
      setIsLoading(true)
      try {
        const res = await vocabularyService.startLearningSession({
          source_type: sourceType,
          source_id: sourceId,
          session_mode: selectedMode,
          session_type: sessionType,
        })

        if (!isMounted) return
        setSessionId(res.session_id)
        setTotalCount(res.total_items)

        await fetchNextQuestion(res.session_id)
      } catch (err) {
        console.error('Không thể khởi tạo phiên học:', err)
        showAlert({
          title: isEn ? 'Error' : 'Lỗi',
          message: isEn
            ? 'Failed to start learning session.'
            : 'Không thể bắt đầu phiên học, vui lòng thử lại sau.',
          type: 'error',
        })
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    initSession()

    return () => {
      isMounted = false
    }
  }, [fetchNextQuestion, isEn, sessionType, selectedMode, sourceId, sourceType])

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
      showAlert({
        title: t('auth.login'),
        message: isEn ? 'Please login to save words' : 'Vui lòng đăng nhập để lưu từ vựng',
        type: 'info',
      })
      return
    }
    if (!currentQuestion?.lexical_item_id) return

    try {
      setIsSaving(true)
      if (isSaved) {
        await vocabularyService.unsaveVocabulary(userId, currentQuestion.lexical_item_id, 0)
        setIsSaved(false)
        showToast({
          type: 'info',
          title: isEn ? 'Unsaved' : 'Đã bỏ lưu',
          message: isEn ? 'Removed from notebook' : 'Đã bỏ lưu khỏi sổ tay',
        })
      } else {
        await vocabularyService.saveVocabulary(userId, currentQuestion.lexical_item_id, 0)
        setIsSaved(true)
        showToast({
          type: 'success',
          title: isEn ? 'Saved' : 'Đã lưu',
          message: isEn ? 'Saved word to notebook' : 'Đã lưu từ vào sổ tay',
        })
      }
    } catch {
      showAlert({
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
    if (!sessionId || !currentQuestion || isSubmitting || feedback) return

    setIsSubmitting(true)
    const timeSpent = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000))

    try {
      const res = await vocabularyService.submitLearningAnswer(sessionId, {
        lexical_item_id: currentQuestion.lexical_item_id,
        mode: currentQuestion.mode,
        answer_raw: answerRaw,
        time_spent_seconds: timeSpent,
      })

      setFeedback(res)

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
    } catch (err) {
      console.error('Lỗi khi nộp câu trả lời:', err)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleNextStep = () => {
    if (!sessionId) return
    fetchNextQuestion(sessionId)
  }

  const handleInitiateExit = () => {
    showConfirm({
      title: isEn ? 'Exit Session?' : 'Rời khỏi phiên học?',
      message: isEn
        ? 'Your progress in this session will be preserved. Are you sure you want to exit?'
        : 'Tiến độ học của bạn sẽ được lưu lại. Bạn có chắc chắn muốn thoát không?',
      confirmText: isEn ? 'Exit' : 'Thoát ra',
      cancelText: isEn ? 'Stay' : 'Ở lại học tiếp',
      variant: 'destructive',
      onConfirm: onExit,
    })
  }

  const progressPercent = Math.min(100, Math.round((resolvedCount / Math.max(1, totalCount)) * 100))
  const prompt = currentQuestion?.prompt || {}
  const options = currentQuestion?.options || []
  const mode = currentQuestion?.mode || 'FLASHCARD'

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
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text className="text-xs font-semibold text-textSecondary mt-3">
          {isEn ? 'Preparing adaptive session...' : 'Đang chuẩn bị phiên học thích ứng...'}
        </Text>
      </View>
    )
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-background"
    >
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Bar */}
        <View className="flex-row items-center justify-between mb-3">
          <TouchableOpacity
            onPress={handleInitiateExit}
            className="w-10 h-10 rounded-2xl bg-surfaceSubtle border border-border/70 items-center justify-center"
            activeOpacity={0.7}
          >
            <X size={18} color={theme.colors.textPrimary} />
          </TouchableOpacity>

          <View className="flex-row items-center gap-2">
            <Text className="text-sm font-black text-textPrimary">
              {mode === 'FLASHCARD'
                ? isEn
                  ? `Card ${currentIndex}/${totalCount}`
                  : `Thẻ ${currentIndex}/${totalCount}`
                : isEn
                ? `Question ${currentIndex}/${totalCount}`
                : `Câu ${currentIndex}/${totalCount}`}
            </Text>

            {/* Resolved Count Badge */}
            <View className="flex-row items-center gap-1 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
              <Check size={12} color={theme.colors.success} />
              <Text className="text-[11px] font-black text-success">{resolvedCount}</Text>
            </View>

            {/* Relearning Badge */}
            {isRelearning && (
              <View className="flex-row items-center gap-1 bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 rounded-full">
                <RotateCcw size={11} color="#d97706" />
                <Text className="text-[10px] font-extrabold text-amber-700 dark:text-amber-300">
                  {isEn ? '⚡ Active Recall' : '⚡ Chinh phục lại'}
                </Text>
              </View>
            )}
          </View>

          {/* Timer Stopwatch */}
          <View className="flex-row items-center gap-1.5 bg-primarySoft px-3 py-1.5 rounded-xl border border-primary/20">
            <Timer size={13} color={theme.colors.primary} />
            <Text className="text-xs font-mono font-bold text-primary">
              {formatTimer(elapsedSeconds)}
            </Text>
          </View>
        </View>

        {/* Progress Bar & Streak */}
        <View className="mb-4">
          <View className="h-2 w-full bg-surfaceSubtle rounded-full overflow-hidden border border-border/40">
            <View
              className="h-full rounded-full bg-primary"
              style={{ width: `${progressPercent}%` }}
            />
          </View>

          <View className="flex-row justify-between items-center mt-1.5 px-0.5">
            <TouchableOpacity
              className="flex-row items-center gap-1"
              onPress={() => setShowModeModal(true)}
              activeOpacity={0.7}
            >
              <Brain size={12} color={theme.colors.primary} />
              <Text className="text-[11px] font-bold text-primary">{getModeLabel(mode)}</Text>
              <ChevronDown size={12} color={theme.colors.primary} />
            </TouchableOpacity>

            {correctStreak > 1 && (
              <View className="flex-row items-center gap-1">
                <Sparkles size={12} color="#f59e0b" />
                <Text className="text-[11px] font-black text-amber-600 dark:text-amber-400">
                  {correctStreak} streak!
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* WORKSPACE CARDS BY MODE */}
        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-xs mb-4">
          {/* Quick Bookmark Button */}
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
                <ActivityIndicator size="small" color={isSaved ? '#ffffff' : theme.colors.primary} />
              ) : (
                <Bookmark
                  size={14}
                  color={isSaved ? '#ffffff' : theme.colors.textSecondary}
                  fill={isSaved ? '#ffffff' : 'transparent'}
                />
              )}
            </TouchableOpacity>
          </View>

          {mode === 'FLASHCARD' && (
            <View className="items-center">
              <TouchableOpacity
                onPress={flipCard}
                activeOpacity={0.95}
                className="w-full relative"
              >
                <Animated.View
                  pointerEvents={isFlipped ? 'none' : 'auto'}
                  style={{
                    backfaceVisibility: 'hidden',
                    opacity: frontOpacity,
                    transform: [{ perspective: 1000 }, { rotateY: frontInterpolate }],
                  }}
                  className="w-full min-h-[240px] justify-center items-center rounded-3xl p-6 border border-primary/20 bg-primarySoft/30 gap-2"
                >
                  <Text className="text-3xl font-black text-textPrimary tracking-tight text-center">
                    {prompt.word}
                  </Text>
                  {prompt.ipa ? (
                    <Text className="text-sm font-mono text-textTertiary">/{prompt.ipa}/</Text>
                  ) : null}

                  <View className="flex-row gap-2 mt-2">
                    <TouchableOpacity
                      className="flex-row items-center bg-primary px-3 py-1.5 rounded-xl gap-1.5 shadow-2xs"
                      onPress={(e) => {
                        e.stopPropagation()
                        handlePlayAudio('us')
                      }}
                      activeOpacity={0.8}
                    >
                      <Volume2 size={14} color="#ffffff" />
                      <Text className="text-xs font-extrabold text-white">US</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      className="flex-row items-center bg-surface border border-primary/30 px-3 py-1.5 rounded-xl gap-1.5"
                      onPress={(e) => {
                        e.stopPropagation()
                        handlePlayAudio('uk')
                      }}
                      activeOpacity={0.7}
                    >
                      <Volume2 size={14} color={theme.colors.primary} />
                      <Text className="text-xs font-extrabold text-primary">UK</Text>
                    </TouchableOpacity>
                  </View>

                  {prompt.examples && prompt.examples.length > 0 && (
                    <View className="mt-3 bg-surface/80 p-3 rounded-2xl border border-border/60 w-full">
                      <Text className="text-xs italic text-textSecondary text-center">
                        "{prompt.examples[0].e}"
                      </Text>
                      {prompt.examples[0].v ? (
                        <Text className="text-[11px] text-textTertiary text-center mt-1">
                          {prompt.examples[0].v}
                        </Text>
                      ) : null}
                    </View>
                  )}

                  <Text className="text-[11px] text-textTertiary font-medium mt-3">
                    {isEn ? 'Tap to flip card 👆' : 'Chạm vào thẻ để xem nghĩa 👆'}
                  </Text>
                </Animated.View>

                <Animated.View
                  pointerEvents={isFlipped ? 'auto' : 'none'}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backfaceVisibility: 'hidden',
                    opacity: backOpacity,
                    transform: [{ perspective: 1000 }, { rotateY: backInterpolate }],
                  }}
                  className="justify-center items-center rounded-3xl p-6 border border-primary/20 bg-primarySoft/30 gap-2"
                >
                  <Text className="text-xl font-black text-primary text-center">
                    {prompt.meaning_vi || (isEn ? 'Meaning' : 'Đang cập nhật nghĩa')}
                  </Text>

                  <Text className="text-sm font-bold text-textSecondary text-center mt-1">
                    {prompt.word}
                  </Text>

                  <Text className="text-[11px] text-textTertiary font-medium mt-4">
                    {isEn ? 'Tap to flip back' : 'Chạm để lật lại mặt trước'}
                  </Text>
                </Animated.View>
              </TouchableOpacity>

              {/* Flashcard Evaluation Buttons */}
              <View className="flex-row gap-3 w-full mt-5">
                <TouchableOpacity
                  className="flex-1 py-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex-row items-center justify-center gap-2"
                  onPress={() => handleSubmitAnswer('NO')}
                  disabled={isSubmitting || Boolean(feedback)}
                  activeOpacity={0.7}
                >
                  <RotateCcw size={15} color={theme.colors.error} />
                  <Text className="text-xs font-black text-rose-600 dark:text-rose-400">
                    {isEn ? 'Review Later' : 'Chưa thuộc'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  className="flex-1 py-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex-row items-center justify-center gap-2"
                  onPress={() => handleSubmitAnswer('YES')}
                  disabled={isSubmitting || Boolean(feedback)}
                  activeOpacity={0.7}
                >
                  <Check size={16} color={theme.colors.success} />
                  <Text className="text-xs font-black text-emerald-700 dark:text-emerald-300">
                    {isEn ? 'Mastered' : 'Đã thuộc'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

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

                <View className="flex-row gap-2 mt-2.5">
                  <TouchableOpacity
                    className="flex-row items-center bg-primarySoft px-3 py-1 rounded-xl gap-1 border border-primary/20"
                    onPress={() => handlePlayAudio('us')}
                    activeOpacity={0.7}
                  >
                    <Volume2 size={13} color={theme.colors.primary} />
                    <Text className="text-[11px] font-extrabold text-primary">en-US</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    className="flex-row items-center bg-primarySoft px-3 py-1 rounded-xl gap-1 border border-primary/20"
                    onPress={() => handlePlayAudio('uk')}
                    activeOpacity={0.7}
                  >
                    <Volume2 size={13} color={theme.colors.primary} />
                    <Text className="text-[11px] font-extrabold text-primary">en-UK</Text>
                  </TouchableOpacity>
                </View>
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
                        <Check size={16} color={theme.colors.success} />
                      ) : feedback && isWrongPick ? (
                        <X size={16} color={theme.colors.error} />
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
                placeholderTextColor={theme.colors.textTertiary}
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
                    <Volume2 size={18} color={theme.colors.textPrimary} />
                    <Text className="text-xs font-bold text-textPrimary">en-UK</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <TextInput
                className="w-full bg-surfaceSubtle border-2 border-border/80 rounded-2xl p-3.5 text-center text-lg font-black text-textPrimary tracking-wider"
                placeholder={isEn ? 'Type what you hear...' : 'Nhập từ nghe được...'}
                placeholderTextColor={theme.colors.textTertiary}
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
                placeholderTextColor={theme.colors.textTertiary}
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
              <View className="flex-row items-start gap-3">
                <View
                  className={`w-7 h-7 rounded-xl items-center justify-center ${
                    mode === 'FLASHCARD'
                      ? feedback.is_correct
                        ? 'bg-emerald-500'
                        : 'bg-primary'
                      : feedback.result === 'CORRECT'
                      ? 'bg-emerald-500'
                      : feedback.result === 'NEAR_CORRECT'
                      ? 'bg-amber-500'
                      : 'bg-rose-500'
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
                  ) : feedback.result === 'NEAR_CORRECT' ? (
                    <AlertTriangle size={15} color="#ffffff" />
                  ) : (
                    <X size={16} color="#ffffff" />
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
                      : feedback.result === 'NEAR_CORRECT'
                      ? isEn
                        ? 'Almost Correct! (Typo detected)'
                        : 'Suýt đúng rồi! (Phát hiện lỗi chính tả nhẹ)'
                      : isEn
                      ? 'Incorrect'
                      : 'Chưa chính xác'}
                  </Text>

                  {mode !== 'FLASHCARD' && feedback.result !== 'CORRECT' && (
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

      {/* Mode Selector Modal */}
      <AppModal
        visible={showModeModal}
        onClose={() => setShowModeModal(false)}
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
                {isSelected && <Check size={16} color={theme.colors.primary} />}
              </TouchableOpacity>
            )
          })}
        </View>
      </AppModal>
    </KeyboardAvoidingView>
  )
}
