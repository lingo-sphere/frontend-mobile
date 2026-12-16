// Modal luyện tập phát âm IPA tương tác đa dạng (Minimal Pair, Word to Sound, Sound Perception)
import { playLearningSoundEffect } from '@/lib/learning.sound.effects'
import { useSettings } from '@/features/user/store/settings.store'
import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import {
  AppState,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  ActivityIndicator,
} from 'react-native'
import { useTranslation } from 'react-i18next'
import { showConfirm } from '@/components/ui/feedback/feedback.service'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import { useQueryClient } from '@tanstack/react-query'
import {
  X,
  Volume2,
  Sparkles,
  Award,
  RotateCcw,
  CheckCircle2,
  XCircle,
  ArrowRight,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import {
  pronunciationService,
  type PronunciationExerciseItem,
} from '@/features/practice/services/pronunciation.service'
import { resolveAudioUrl } from '@/lib/media.utils'
import { refreshAfterActivity } from '@/features/progress/utils/refresh.after.activity'
import { practiceKeys } from '@/features/practice/keys/practice.keys'

interface IpaPracticeModalProps {
  visible: boolean
  onClose: () => void
  userId: string
  targetPhoneme?: string
  mode?: 'TARGETED' | 'FREE_PRACTICE'
  onPracticeComplete?: () => void
}

export function IpaPracticeModal({
  visible,
  onClose,
  userId,
  targetPhoneme,
  mode = 'FREE_PRACTICE',
  onPracticeComplete,
}: IpaPracticeModalProps) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'
  const { colors } = useTheme()
  const queryClient = useQueryClient()

  const [loading, setLoading] = useState(true)
  const [exercises, setExercises] = useState<PronunciationExerciseItem[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedOption, setSelectedOption] = useState<string | null>(null)
  const [isAnswered, setIsAnswered] = useState(false)
  const [isCorrect, setIsCorrect] = useState(false)
  const [correctCount, setCorrectCount] = useState(0)
  const [isCompleted, setIsCompleted] = useState(false)
  const [audioReplaysCount, setAudioReplaysCount] = useState(1)

  const questionStartTimeRef = useRef<number>(0)
  const { playUrl, playPronunciation, stop } = useImperativeAudioPlayer()
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [revealedAnswer, setRevealedAnswer] = useState('')
  const submitLock = useRef(false)
  const generation = useRef(0)
  useEffect(() => {
    if (!visible) { generation.current++; stop() }
    return () => { generation.current++; stop() }
  }, [visible, stop])

  const playAudio = useCallback(
    (rawUrl?: string, isUserClick: boolean = false) => {
      if (!rawUrl) return
      if (isUserClick) {
        setAudioReplaysCount((prev) => prev + 1)
      }
      const resolved = resolveAudioUrl(rawUrl)
      if (resolved) {
        void playUrl(resolved)
      }
    },
    [playUrl]
  )

  // Tải phiên bài tập mới
  const loadExercises = useCallback(() => {
    if (!userId) {
      setExercises([])
      setSubmitError(isVietnamese ? 'Vui lòng đăng nhập để luyện tập.' : 'Please sign in to practice.')
      setLoading(false)
      return
    }

    const request = ++generation.current
    submitLock.current = false
    setSubmitting(false)
    setSubmitError('')
    setRevealedAnswer('')
    setLoading(true)
    setIsCompleted(false)
    setCurrentIndex(0)
    setCorrectCount(0)
    setSelectedOption(null)
    setIsAnswered(false)
    setAudioReplaysCount(1)
    questionStartTimeRef.current = Date.now()

    pronunciationService
      .getPracticeSession(userId, {
        phoneme: targetPhoneme,
        mode: mode === 'FREE_PRACTICE' ? 'FREE_PRACTICE' : 'TARGETED',
        size: 10,
      })
      .then((data) => {
        if (request !== generation.current) return
        setExercises(data || [])
        setAudioReplaysCount(1)
        questionStartTimeRef.current = Date.now()
      })
      .catch((err) => {
        if (request === generation.current) { setExercises([]); setSubmitError(err instanceof Error ? err.message : 'Could not load exercises') }
      })
      .finally(() => {
        if (request === generation.current) setLoading(false)
      })
  }, [userId, targetPhoneme, mode, isVietnamese])

  useEffect(() => {
    if (visible) {
      loadExercises()
    }
  }, [visible, loadExercises])

  const currentEx = exercises[currentIndex]

  // Xáo trộn ngẫu nhiên vị trí các lựa chọn
  const randomizedOptions = useMemo(() => {
    if (!currentEx) return { minimalPair: [], multipleChoice: [] }

    if (currentEx.minimal_pair) {
      const list = [
        {
          word: currentEx.minimal_pair.word_a,
          ipa: currentEx.minimal_pair.ipa_a,
          audio: currentEx.minimal_pair.audio_a,
        },
        {
          word: currentEx.minimal_pair.word_b,
          ipa: currentEx.minimal_pair.ipa_b,
          audio: currentEx.minimal_pair.audio_b,
        },
      ]
      const seed = (currentEx._id || currentEx.id || `${currentIndex}`)
        .split('')
        .reduce((acc, c) => acc + c.charCodeAt(0), 0)
      return {
        minimalPair: seed % 2 === 0 ? list : [list[1], list[0]],
        multipleChoice: [],
      }
    }

    if (currentEx.options && currentEx.options.length > 0) {
      const opts = [...currentEx.options]
      const seed = (currentEx._id || currentEx.id || `${currentIndex}`)
        .split('')
        .reduce((acc, c) => acc + c.charCodeAt(0), 0)
      for (let i = opts.length - 1; i > 0; i--) {
        const j = (seed * (i + 1) + i) % (i + 1)
        const temp = opts[i]
        opts[i] = opts[j]
        opts[j] = temp
      }
      return {
        minimalPair: [],
        multipleChoice: opts,
      }
    }

    return { minimalPair: [], multipleChoice: [] }
  }, [currentEx, currentIndex])

  const { status: settingsStatus, data: settingsData } = useSettings()
  const autoPlayAudio =
    settingsStatus === 'ready' && settingsData?.autoPlayAudio === true
  const getPromptAudioUrl = useCallback(() => currentEx?.prompt_audio_url || currentEx?.audio_id, [currentEx])
  const playPrompt = useCallback((replay = false) => {
    if (!currentEx) return
    if (replay) setAudioReplaysCount(count => count + 1)
    void playPronunciation({
      word: currentEx.prompt_tts_word || currentEx.target_words?.[0] || currentEx.minimal_pair?.word_a,
      audioUrl: getPromptAudioUrl(),
    })
  }, [currentEx, getPromptAudioUrl, playPronunciation])
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') stop()
    })
    return () => {
      subscription.remove()
      stop()
    }
  }, [stop])
  useEffect(() => {
    if (!visible || !currentEx || isCompleted || !autoPlayAudio) {
      stop()
      return
    }
    const timer = setTimeout(() => playPrompt(), 400)
    return () => {
      clearTimeout(timer)
      stop()
    }
  }, [visible, currentEx, isCompleted, autoPlayAudio, playPrompt, stop])

  // Chọn đáp án
  const handleSelectOption = async (option: string) => {
    if (isAnswered || submitLock.current || !currentEx) return
    submitLock.current = true
    const request = generation.current
    setSubmitting(true)
    setSelectedOption(option)
    setSubmitError('')
    try {
      const timeSpent = Math.max(1, Math.round((Date.now() - questionStartTimeRef.current) / 1000))
      const response = await pronunciationService.submitAttempt(userId, {
        session_id: currentEx.practice_session_id,
        exercise_id: currentEx._id || currentEx.id || '',
        user_selected_option: option,
        user_guess: option,
        audio_replays_count: audioReplaysCount,
        time_spent_seconds: timeSpent,
        preparation_time_seconds: timeSpent,
        recording_time_seconds: 0,
      })
      if (request !== generation.current) return
      if (typeof response.is_correct !== 'boolean') throw new Error('Invalid grading response')
      playLearningSoundEffect(response.is_correct ? 'correct' : 'incorrect')
      setIsCorrect(response.is_correct)
      setRevealedAnswer(response.correct_answer || '')
      setIsAnswered(true)
      if (response.is_correct) setCorrectCount(count => count + 1)
      refreshAfterActivity(queryClient)
    } catch (error) {
      if (request === generation.current) setSubmitError(error instanceof Error ? error.message : (isVietnamese ? 'Chưa gửi được đáp án. Hãy thử lại.' : 'Could not save your answer. Retry.'))
    } finally {
      if (request === generation.current) { submitLock.current = false; setSubmitting(false) }
    }
  }

  // Chuyển câu tiếp theo
  const handleNextQuestion = () => {
    if (!isAnswered || submitting) return
    setSubmitError('')
    setRevealedAnswer('')
    if (currentIndex + 1 < exercises.length) {
      setCurrentIndex((prev) => prev + 1)
      setSelectedOption(null)
      setIsAnswered(false)
      setIsCorrect(false)
      setAudioReplaysCount(1)
      questionStartTimeRef.current = Date.now()
    } else {
      setIsCompleted(true)
      queryClient.invalidateQueries({ queryKey: practiceKeys.phonemeMastery(userId) })
      queryClient.invalidateQueries({ queryKey: ['progress'] })
      refreshAfterActivity(queryClient)
      onPracticeComplete?.()
    }
  }

  const handleRequestClose = () => {
    if (submitting) return
    if (isCompleted || (!selectedOption && currentIndex === 0)) {
      onClose()
      return
    }
    showConfirm({
      title: isVietnamese ? 'Tạm dừng luyện tập?' : 'Pause Practice?',
      message: isVietnamese
        ? 'Các câu bạn đã hoàn thành sẽ được lưu vào hồ sơ ngữ âm. Bạn có chắc muốn dừng bài tập?'
        : 'Your answered questions have been recorded. Do you want to exit?',
      confirmText: isVietnamese ? 'Thoát' : 'Exit',
      cancelText: isVietnamese ? 'Làm tiếp' : 'Continue',
      variant: 'destructive',
      onConfirm: onClose,
    })
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent statusBarTranslucent
      onRequestClose={handleRequestClose}
    >
      <View className="flex-1 bg-black/70 justify-center p-4">
        <View className="bg-surface rounded-3xl max-h-[90%] border border-border/80 shadow-2xl overflow-hidden flex-col">
          {/* Header */}
          <View className="flex-row items-center justify-between p-4 border-b border-border/70 bg-surface">
            <View className="flex-row items-center gap-2.5 flex-1 mr-2">
              <View className="w-9 h-9 rounded-xl bg-primarySoft items-center justify-center">
                <Sparkles size={18} color={colors.primary} />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-black text-textPrimary" numberOfLines={1}>
                  {targetPhoneme
                    ? isVietnamese
                      ? `Luyện tập âm ${targetPhoneme}`
                      : `Practice ${targetPhoneme}`
                    : isVietnamese
                    ? 'Luyện phát âm thích ứng'
                    : 'Adaptive Phoneme Practice'}
                </Text>
                <Text className="text-[10px] text-textTertiary font-medium">
                  {isVietnamese ? 'Củng cố khả năng nhận biết âm' : 'Discriminate English sounds'}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={handleRequestClose}
              className="w-8 h-8 rounded-full bg-surfaceSubtle items-center justify-center border border-border/60"
              activeOpacity={0.7}
            >
              <X size={16} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Body Content */}
          <ScrollView contentContainerStyle={{ padding: 18 }} showsVerticalScrollIndicator={false}>
            {submitError ? (
              <View className="mb-3 rounded-xl border border-error/25 bg-errorSoft p-3 gap-2">
                <Text accessibilityRole="alert" className="text-xs font-medium text-error">
                  {submitError}
                </Text>
                <TouchableOpacity
                  disabled={submitting}
                  onPress={() => (selectedOption ? void handleSelectOption(selectedOption) : loadExercises())}
                >
                  <Text className="text-xs font-bold text-primary">
                    {isVietnamese ? 'Thử lại' : 'Retry'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}
            {submitting ? <ActivityIndicator size="small" color={colors.primary} /> : null}
            {loading ? (
              <View className="py-16 items-center justify-center">
                <ActivityIndicator size="large" color={colors.primary} />
                <Text className="text-xs text-textSecondary font-medium mt-3 text-center">
                  {isVietnamese ? 'Đang chuẩn bị bộ câu hỏi phù hợp...' : 'Preparing questions...'}
                </Text>
              </View>
            ) : isCompleted ? (
              /* Màn hình hoàn thành */
              <View className="py-6 items-center">
                <View className="w-16 h-16 rounded-2xl bg-warningSoft items-center justify-center mb-3 border border-warning/30">
                  <Award size={36} color={colors.warning} />
                </View>
                <Text className="text-lg font-black text-textPrimary text-center">
                  {isVietnamese ? 'Hoàn thành phiên luyện tập! 🎉' : 'Session Completed! 🎉'}
                </Text>
                <Text className="text-xs text-textSecondary text-center mt-1">
                  {isVietnamese
                    ? `Bạn đã trả lời đúng ${correctCount}/${exercises.length} câu hỏi.`
                    : `You answered ${correctCount}/${exercises.length} questions correctly.`}
                </Text>

                <View className="flex-row gap-3 w-full my-5">
                  <View className="flex-1 bg-surfaceSubtle rounded-2xl p-3 border border-border/70 items-center">
                    <Text className="text-[10px] font-bold text-textTertiary">
                      {isVietnamese ? 'ĐỘ CHÍNH XÁC' : 'ACCURACY'}
                    </Text>
                    <Text className="text-xl font-black text-primary mt-0.5">
                      {Math.round((correctCount / (exercises.length || 1)) * 100)}%
                    </Text>
                  </View>

                  <View className="flex-1 bg-surfaceSubtle rounded-2xl p-3 border border-border/70 items-center">
                    <Text className="text-[10px] font-bold text-textTertiary">
                      {isVietnamese ? 'SỐ CÂU ĐÚNG' : 'CORRECT'}
                    </Text>
                    <Text className="text-xl font-black text-success mt-0.5">
                      {correctCount}/{exercises.length}
                    </Text>
                  </View>
                </View>

                <View className="flex-row gap-2.5 w-full">
                  <TouchableOpacity
                    onPress={loadExercises}
                    className="flex-1 bg-surfaceSubtle py-3.5 rounded-2xl border border-border/80 flex-row items-center justify-center gap-1.5"
                    activeOpacity={0.8}
                  >
                    <RotateCcw size={15} color={colors.textPrimary} />
                    <Text className="text-xs font-bold text-textPrimary">
                      {isVietnamese ? 'Luyện lại' : 'Practice Again'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={onClose}
                    className="flex-1 bg-primary py-3.5 rounded-2xl flex-row items-center justify-center gap-1.5 shadow-sm"
                    activeOpacity={0.85}
                  >
                    <Text className="text-xs font-black text-primaryForeground">
                      {isVietnamese ? 'Hoàn tất' : 'Done'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : exercises.length === 0 ? (
              <View className="py-12 items-center justify-center">
                <Text className="text-xs text-textSecondary text-center">
                  {isVietnamese ? 'Hiện chưa có câu hỏi cho âm vị này.' : 'No exercises found.'}
                </Text>
                <TouchableOpacity
                  onPress={onClose}
                  className="mt-4 px-6 py-2.5 rounded-xl bg-surfaceSubtle border border-border/80"
                >
                  <Text className="text-xs font-bold text-textPrimary">
                    {isVietnamese ? 'Đóng' : 'Close'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              /* Giao diện câu hỏi */
              <View>
                {/* Progress bar & Loại câu */}
                <View className="flex-row items-center justify-between mb-4">
                  <View className="bg-primarySoft px-2.5 py-0.5 rounded-md border border-primary/20">
                    <Text className="text-[11px] font-black text-primary">
                      {isVietnamese
                        ? `Câu ${currentIndex + 1} / ${exercises.length}`
                        : `Question ${currentIndex + 1} / ${exercises.length}`}
                    </Text>
                  </View>
                  <Text className="text-[10px] font-bold text-textTertiary uppercase">
                    {currentEx?.exercise_type === 'MINIMAL_PAIR_LISTEN'
                      ? isVietnamese ? 'Cặp âm tối thiểu' : 'Minimal Pair'
                      : isVietnamese ? 'Nhận diện âm IPA' : 'Sound Perception'}
                  </Text>
                </View>

                {/* Khối Audio Player */}
                <View className="bg-surfaceSubtle rounded-2xl p-5 border border-border/70 items-center justify-center mb-5">
                  <Text className="text-xs font-medium text-textSecondary text-center mb-3">
                    {currentEx?.prompt_text ||
                      (isVietnamese
                        ? 'Nghe âm thanh và chọn câu trả lời đúng:'
                        : 'Listen and choose the correct answer:')}
                  </Text>

                  <TouchableOpacity
                    onPress={() => {
                      playPrompt(true)
                    }}
                    className="w-16 h-16 rounded-2xl bg-primary items-center justify-center shadow-md active:scale-95"
                    activeOpacity={0.85}
                  >
                    <Volume2 size={28} color={colors.primaryForeground} />
                  </TouchableOpacity>
                  <Text className="text-[10px] font-medium text-textTertiary mt-2">
                    {isVietnamese ? 'Bấm để nghe lại phát âm' : 'Tap to replay audio'}
                  </Text>
                </View>

                {/* Các lựa chọn trả lời */}
                {currentEx?.minimal_pair ? (
                  /* Dạng Minimal Pair */
                  <View className="flex-row gap-3">
                    {(randomizedOptions.minimalPair || []).map((pairItem) => {
                      const isSelected = selectedOption === pairItem.word
                      const isTheCorrect =
                        pairItem.word.toLowerCase() ===
                        revealedAnswer.toLowerCase()

                      let cardBorder = 'border-border/80 bg-surface'
                      if (isAnswered) {
                        if (isTheCorrect) {
                          cardBorder = 'border-success bg-successSoft'
                        } else if (isSelected && !isTheCorrect) {
                          cardBorder = 'border-error bg-errorSoft'
                        } else {
                          cardBorder = 'border-border/40 opacity-50'
                        }
                      }

                      return (
                        <TouchableOpacity
                          key={pairItem.word}
                          disabled={isAnswered || submitting}
                          onPress={() => handleSelectOption(pairItem.word)}
                          className={`flex-1 rounded-2xl border p-4 items-center justify-center ${cardBorder}`}
                          activeOpacity={0.8}
                        >
                          <Text className="text-lg font-black text-textPrimary">
                            {pairItem.word}
                          </Text>
                          <Text className="text-xs font-mono font-bold text-primary mt-1">
                            {pairItem.ipa}
                          </Text>

                          {isAnswered ? (
                            <TouchableOpacity
                              onPress={() => playAudio(pairItem.audio, true)}
                              className="mt-2.5 flex-row items-center gap-1 bg-surface py-1 px-2.5 rounded-lg border border-border/70"
                              activeOpacity={0.7}
                            >
                              <Volume2 size={11} color={colors.primary} />
                              <Text className="text-[10px] font-bold text-primary">
                                {isVietnamese ? 'Nghe' : 'Listen'}
                              </Text>
                            </TouchableOpacity>
                          ) : null}
                        </TouchableOpacity>
                      )
                    })}
                  </View>
                ) : (
                  /* Dạng trắc nghiệm 4 lựa chọn */
                  <View className="flex-row flex-wrap gap-2.5">
                    {(randomizedOptions.multipleChoice || []).map((opt) => {
                      const isSelected = selectedOption === opt
                      const cleanOpt = opt.trim().toLowerCase()
                      const cleanCorrect = revealedAnswer.trim().toLowerCase()
                      const isTheCorrect = cleanOpt === cleanCorrect

                      let btnBorder = 'border-border/80 bg-surface'
                      if (isAnswered) {
                        if (isTheCorrect) {
                          btnBorder = 'border-success bg-successSoft'
                        } else if (isSelected && !isTheCorrect) {
                          btnBorder = 'border-error bg-errorSoft'
                        } else {
                          btnBorder = 'border-border/40 opacity-50'
                        }
                      }

                      return (
                        <TouchableOpacity
                          key={opt}
                          disabled={isAnswered || submitting}
                          onPress={() => handleSelectOption(opt)}
                          className={`w-[48%] py-3.5 rounded-2xl border items-center justify-center ${btnBorder}`}
                          activeOpacity={0.8}
                        >
                          <Text className="text-base font-mono font-bold text-textPrimary">
                            {opt}
                          </Text>
                        </TouchableOpacity>
                      )
                    })}
                  </View>
                )}

                {/* Feedback Bar */}
                {isAnswered ? (
                  <View
                    className={`mt-4 rounded-2xl border p-3.5 flex-row items-center justify-between ${
                      isCorrect
                        ? 'border-success/30 bg-successSoft'
                        : 'border-error/30 bg-errorSoft'
                    }`}
                  >
                    <View className="flex-row items-center gap-2 flex-1 mr-2">
                      {isCorrect ? (
                        <>
                          <CheckCircle2 size={18} color={colors.success} />
                          <Text className="text-xs font-bold text-success flex-1">
                            {isVietnamese ? 'Chính xác! Làm tốt lắm 🎉' : 'Correct! Well done 🎉'}
                          </Text>
                        </>
                      ) : (
                        <>
                          <XCircle size={18} color={colors.error} />
                          <Text className="text-xs font-bold text-error flex-1">
                            {isVietnamese
                              ? `Chưa đúng! Đáp án: ${revealedAnswer}`
                              : `Incorrect! Answer: ${revealedAnswer}`}
                          </Text>
                        </>
                      )}
                    </View>

                    <TouchableOpacity
                      onPress={handleNextQuestion}
                      className="bg-primary px-3.5 py-2 rounded-xl flex-row items-center gap-1 shadow-sm"
                      activeOpacity={0.85}
                    >
                      <Text className="text-xs font-black text-primaryForeground">
                        {isVietnamese ? 'Tiếp tục' : 'Next'}
                      </Text>
                      <ArrowRight size={13} color={colors.primaryForeground} />
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}
