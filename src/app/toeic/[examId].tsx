// Màn hình phòng thi TOEIC 120 phút với bảng câu hỏi Floating Answer Palette và chấm điểm 990
import { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  ActivityIndicator,
} from 'react-native'
import { Image as ExpoImage } from 'expo-image'
import { SafeAreaView } from 'react-native-safe-area-context'
import Animated, { FadeInLeft, FadeInRight } from 'react-native-reanimated'
import { useLocalSearchParams, useRouter, usePreventRemove } from 'expo-router'
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import {
  ArrowLeft,
  Clock,
  LayoutGrid,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Award,
  AlertCircle,
  HelpCircle,
  RefreshCw,
  Volume2,
  Bookmark,
  BookOpen,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useToeicExamDetailQuery } from '@/features/toeic/hooks/use.toeic.query'
import { examService, type ExamResult } from '@/features/toeic/services/exam.service'
import { AppBottomSheet } from '@/components/ui/modal/app.bottom.sheet'
import { showConfirm, showToast } from '@/components/ui/feedback/feedback.service'
import { UserScoreUpgradeModal } from '@/features/user/components/user.score.upgrade.modal'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { userService } from '@/features/user/services/user.service'
import type { UpdateUserProfilePayload } from '@/types/api.types'
import { resolveMediaUrl } from '@/lib/media.utils'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import {
  MOTION_DURATION,
  MOTION_EASING,
  useMotionReduced,
} from '@/components/ui/motion/motion.tokens'

interface FlatQuestion {
  id: string
  questionNumber: number
  partNumber: number
  partTitle: string
  imageUrl?: string
  audioUrl?: string
  questionText?: string
  options: Array<{ key: string; text: string }>
  correctAnswer?: string
  explanation?: string
}

export default function ToeicExamRoomScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const { examId } = useLocalSearchParams<{ examId: string }>()
  const { data: exam, isLoading, isError, refetch } = useToeicExamDetailQuery(examId || '')

  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<number, boolean>>({})
  const [timeLeft, setTimeLeft] = useState(120 * 60)
  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [, setLastSyncedAt] = useState<string | null>(null)
  const [isPaletteVisible, setIsPaletteVisible] = useState(false)
  const [, setIsSubmitting] = useState(false)
  const [examResult, setExamResult] = useState<ExamResult | null>(null)
  const user = useAuthStore((state) => state.user)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const isAuthLoading = useAuthStore((state) => state.isLoading)
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const [upgradeData, setUpgradeData] = useState<{
    newTotal: number
    newListening: number
    newReading: number
  } | null>(null)

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      showToast({ type: 'error', message: t('toeic.loginToTakeExam') })
      const timer = setTimeout(() => {
        router.replace('/(auth)/login')
      }, 0)
      return () => clearTimeout(timer)
    }
  }, [isAuthLoading, isAuthenticated, router, t])

  const flatQuestions: FlatQuestion[] = useMemo(() => {
    if (!exam) return []
    if (exam.parts && exam.parts.length > 0) {
      const list: FlatQuestion[] = []
      exam.parts.forEach((part) => {
        part.questions.forEach((q) => {
          const rawQ = q as Record<string, unknown>
          const rawImg = q.image_url || rawQ.media_url
          const rawAud = q.audio_url || rawQ.media_url
          list.push({
            id: `${part.part_number}_${q.question_number}`,
            questionNumber: q.question_number,
            partNumber: part.part_number,
            partTitle: part.title,
            imageUrl: rawImg ? resolveMediaUrl(String(rawImg)) : undefined,
            audioUrl: rawAud ? resolveMediaUrl(String(rawAud)) : undefined,
            questionText: q.question_text,
            options: Array.isArray(q.options)
              ? q.options.map((opt: unknown, optIdx: number) => {
                  const fallbackKey = String.fromCharCode(65 + optIdx)
                  if (typeof opt === 'string') return { key: fallbackKey, text: opt }
                  if (opt && typeof opt === 'object') {
                    const o = opt as Record<string, unknown>
                    return {
                      key: String(o.key || fallbackKey),
                      text: String(o.text || o.text_en || o.text_vi || o.content || o.label || ''),
                    }
                  }
                  return { key: fallbackKey, text: String(opt ?? '') }
                })
              : [],
            correctAnswer: q.correct_answer,
            explanation: q.explanation,
          })
        })
      })
      list.sort((a, b) => a.questionNumber - b.questionNumber)
      return list
    }

    if (exam.questions && Array.isArray(exam.questions) && exam.questions.length > 0) {
      const list: FlatQuestion[] = []
      exam.questions.forEach((rawQ, idx) => {
        const q = rawQ as Record<string, unknown>
        const partNum = typeof q.part_number === 'number' ? q.part_number : 1
        const qNum = typeof q.question_number === 'number' ? q.question_number : idx + 1
        const rawOpts = Array.isArray(q.options) ? q.options : []
        const parsedOpts = rawOpts.map((opt: unknown, optIdx: number) => {
          const fallbackKey = String.fromCharCode(65 + optIdx)
          if (typeof opt === 'string') return { key: fallbackKey, text: opt }
          if (opt && typeof opt === 'object') {
            const o = opt as Record<string, unknown>
            return {
              key: String(o.key || fallbackKey),
              text: String(o.text || o.text_en || o.text_vi || o.content || o.label || ''),
            }
          }
          return { key: fallbackKey, text: String(opt ?? '') }
        })

        const rawImg = typeof q.image_url === 'string' ? q.image_url : (typeof q.media_url === 'string' ? q.media_url : undefined)
        const rawAud = typeof q.audio_url === 'string' ? q.audio_url : (typeof q.media_url === 'string' ? q.media_url : undefined)

        list.push({
          id: String(q._id || `${partNum}_${qNum}`),
          questionNumber: qNum,
          partNumber: partNum,
          partTitle: String(q.part_title || `Part ${partNum}`),
          imageUrl: rawImg ? resolveMediaUrl(rawImg) : undefined,
          audioUrl: rawAud ? resolveMediaUrl(rawAud) : undefined,
          questionText: typeof q.question_text === 'string' ? q.question_text : undefined,
          options: parsedOpts,
          correctAnswer: typeof q.correct_answer === 'string' ? q.correct_answer : undefined,
          explanation: typeof q.explanation === 'string' ? q.explanation : undefined,
        })
      })
      list.sort((a, b) => a.questionNumber - b.questionNumber)
      return list
    }

    return []
  }, [exam])

  const currentQuestion = flatQuestions[currentIndex] || null
  const rawAudio = currentQuestion?.audioUrl || exam?.audio_full_url || exam?.audio_url || null
  const audioSource = rawAudio ? resolveMediaUrl(rawAudio) : null
  const player = useAudioPlayer(audioSource)
  const playerStatus = useAudioPlayerStatus(player)

  useEffect(() => {
    if (exam && exam.duration_minutes) {
      setTimeLeft(exam.duration_minutes * 60)
    }
  }, [exam])

  useEffect(() => {
    const initSession = async () => {
      if (!examId || !exam || flatQuestions.length === 0) return
      try {
        const active = await examService.getActiveExamAttempt(examId)
        if (active && !active.is_expired && active.status === 'IN_PROGRESS') {
          setAttemptId(active.attempt_id)
          if (active.interim_answers && active.interim_answers.length > 0) {
            const restored: Record<number, string> = {}
            active.interim_answers.forEach((ans) => {
              if (ans.question_number && ans.selected_option) {
                restored[ans.question_number] = ans.selected_option
              }
            })
            setAnswers(restored)
          }
          if (active.expires_at) {
            const remaining = Math.max(0, Math.floor((new Date(active.expires_at).getTime() - Date.now()) / 1000))
            if (remaining > 0) setTimeLeft(remaining)
          }
          return
        }
      } catch {}

      try {
        const startRes = await examService.startExamAttempt(examId, { mode: 'FULL' })
        if (startRes?.attempt_id) {
          setAttemptId(startRes.attempt_id)
        }
      } catch {
        showToast({ type: 'error', message: t('toeic.cannotInitAttempt') })
        router.back()
      }
    }

    initSession()
  }, [examId, exam, flatQuestions.length])

  useEffect(() => {
    if (flatQuestions.length === 0) return
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [flatQuestions.length])

  const shouldPreventRemove = !examResult && flatQuestions.length > 0
  usePreventRemove(shouldPreventRemove, ({ repeat }) => {
    showConfirm({
      title: t('toeicExam.leaveExamTitle'),
      message: t('toeicExam.leaveExamMsg'),
      confirmText: t('toeicExam.leaveExamConfirm'),
      cancelText: t('toeicExam.continueExam'),
      variant: 'destructive',
      onConfirm: () => {
        repeat()
      },
    })
  })

  useEffect(() => {
    if (!attemptId) return
    const syncTimer = setInterval(async () => {
      const answeredKeys = Object.keys(answers)
      if (answeredKeys.length === 0) return

      const formattedAnswers = flatQuestions
        .filter((q) => answers[q.questionNumber])
        .map((q) => ({
          question_id: q.id,
          selected_option: answers[q.questionNumber],
          question_number: q.questionNumber,
        }))

      const timeSpent = (exam?.duration_minutes ? exam.duration_minutes * 60 : 120 * 60) - timeLeft
      try {
        await examService.syncExamAnswers(attemptId, formattedAnswers, Math.max(0, timeSpent))
        setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
      } catch {}
    }, 30000)

    return () => clearInterval(syncTimer)
  }, [attemptId, answers, flatQuestions, timeLeft, exam?.duration_minutes])

  const toggleFlag = (qNum: number) => {
    setFlaggedQuestions((prev) => ({
      ...prev,
      [qNum]: !prev[qNum],
    }))
  }

  const answeredCount = Object.keys(answers).length
  const totalQuestions = flatQuestions.length || (exam?.total_questions ?? 200)

  const toggleAudio = () => {
    if (!audioSource) return
    if (playerStatus.playing) {
      player.pause()
    } else {
      player.play()
    }
  }

  const handleSelectOption = (optionKey: string) => {
    if (!currentQuestion) return
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.questionNumber]: optionKey,
    }))
  }

  const [navDirection, setNavDirection] = useState<'next' | 'prev'>('next')
  const reducedMotion = useMotionReduced()

  const handleNext = () => {
    if (currentIndex < flatQuestions.length - 1) {
      setNavDirection('next')
      setCurrentIndex((prev) => prev + 1)
    }
  }

  const handlePrev = () => {
    if (currentIndex > 0) {
      setNavDirection('prev')
      setCurrentIndex((prev) => prev - 1)
    }
  }

  const handleJumpToQuestion = (index: number) => {
    setNavDirection(index >= currentIndex ? 'next' : 'prev')
    setCurrentIndex(index)
    setIsPaletteVisible(false)
  }

  const confirmSubmit = () => {
    const unanswered = totalQuestions - answeredCount
    showConfirm({
      title: t('toeic.submitExamTitle'),
      message: t('toeic.submitExamMsg', { answered: answeredCount, total: totalQuestions, unanswered }),
      confirmText: t('toeic.submitExamNow'),
      cancelText: t('toeic.continueTest'),
      variant: 'primary',
      onConfirm: submitExam,
    })
  }

  const checkScoreUpgrade = (result: ExamResult) => {
    const total = Number(result.total_scaled_score || result.total_score || 0)
    const listening = Number(result.listening_scaled_score || result.listening_score || 0)
    const reading = Number(result.reading_scaled_score || result.reading_score || 0)

    const currentTotal = Number(
      user?.placement_test_score ??
      (Number(user?.placement_listening_score || 0) + Number(user?.placement_reading_score || 0))
    )
    const currentListening = Number(user?.placement_listening_score || 0)
    const currentReading = Number(user?.placement_reading_score || 0)

    const isHigher =
      total > currentTotal ||
      listening > currentListening ||
      reading > currentReading

    if (isHigher && total > 0) {
      setUpgradeData({
        newTotal: total,
        newListening: listening,
        newReading: reading,
      })
      setShowUpgradeModal(true)
    }
  }

  const handleConfirmUpgrade = async () => {
    if (!upgradeData) return
    const payload: UpdateUserProfilePayload = {
      placement_test_score: upgradeData.newTotal,
      placement_listening_score: upgradeData.newListening,
      placement_reading_score: upgradeData.newReading,
      placement_skills_type: '2SKILLS',
      target_toeic_score:
        user?.target_toeic_score && user.target_toeic_score > upgradeData.newTotal
          ? user.target_toeic_score
          : Math.min(990, Math.ceil((upgradeData.newTotal + 50) / 10) * 10),
      current_estimated_score: upgradeData.newTotal,
      is_score_manually_edited: false,
      placement_tested_at: new Date().toISOString(),
    }
    const updatedUser = await userService.updateProfile(payload)
    const currentUser = useAuthStore.getState().user
    if (currentUser) {
      useAuthStore.getState().setUser({ ...currentUser, ...payload, ...(updatedUser || {}) })
    }
  }

  const submitExam = async () => {
    setIsSubmitting(true)
    try {
      const timeSpent = (exam?.duration_minutes ? exam.duration_minutes * 60 : 120 * 60) - timeLeft
      const formattedAnswers = flatQuestions
        .filter((q) => answers[q.questionNumber])
        .map((q) => ({
          question_id: q.id,
          selected_option: answers[q.questionNumber],
        }))

      if (!attemptId) {
        showToast({ type: 'error', message: t('toeic.noValidSession') })
        return
      }

      const res = await examService.submitExamAttempt(attemptId, formattedAnswers, Math.max(0, timeSpent))
      setExamResult(res)
      checkScoreUpgrade(res)
    } catch {
      showToast({ type: 'error', message: t('toeic.submitFailed') })
    } finally {
      setIsSubmitting(false)
    }
  }

  const formatTimer = (secs: number) => {
    const hours = Math.floor(secs / 3600)
    const minutes = Math.floor((secs % 3600) / 60)
    const seconds = secs % 60
    if (hours > 0) {
      return `${hours}:${minutes < 10 ? '0' : ''}${minutes}:${seconds < 10 ? '0' : ''}${seconds}`
    }
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`
  }

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-14 h-14 rounded-2xl bg-surface items-center justify-center border border-border/80 shadow-sm mb-3">
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
        <Text className="text-xs text-textSecondary font-semibold">{t('toeic.preparingExam')}</Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-16 h-16 rounded-3xl bg-errorSoft items-center justify-center mb-4 border border-error/20">
          <AlertCircle size={30} color={theme.colors.error} />
        </View>
        <Text className="text-base font-bold text-textPrimary">{t('toeic.loadError')}</Text>
        <Text className="text-xs text-textSecondary text-center mt-1.5 mb-5 max-w-[280px] leading-5">
          {t('toeic.checkNetwork')}
        </Text>
        <TouchableOpacity
          className="flex-row items-center bg-primary px-6 py-3 rounded-2xl shadow-sm gap-2"
          onPress={() => refetch()}
          activeOpacity={0.85}
        >
          <RefreshCw size={16} color="#ffffff" />
          <Text className="text-xs font-bold text-primaryForeground">{t('common.retry')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  if (!exam) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-16 h-16 rounded-3xl bg-surfaceSubtle items-center justify-center mb-4 border border-border">
          <HelpCircle size={30} color={theme.colors.textTertiary} />
        </View>
        <Text className="text-base font-bold text-textPrimary mb-1">{t('toeic.emptyTitle')}</Text>
        <Text className="text-xs text-textSecondary text-center mb-5 leading-5">
          {t('toeic.emptyDesc')}
        </Text>
        <TouchableOpacity
          className="bg-primary px-6 py-3 rounded-2xl shadow-sm"
          onPress={() => router.back()}
          activeOpacity={0.85}
        >
          <Text className="text-xs font-bold text-primaryForeground">{t('common.back')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  if (flatQuestions.length === 0) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-16 h-16 rounded-3xl bg-surfaceSubtle items-center justify-center mb-4 border border-border">
          <BookOpen size={30} color={theme.colors.textTertiary} />
        </View>
        <Text className="text-base font-extrabold text-textPrimary mb-1 text-center">
          {t('toeic.examUpdatingTitle')}
        </Text>
        <Text className="text-xs text-textSecondary text-center mb-6 leading-5 max-w-[280px]">
          {t('toeic.examUpdatingMsg')}
        </Text>
        <TouchableOpacity
          className="bg-primary px-6 py-3 rounded-2xl shadow-sm"
          onPress={() => router.back()}
          activeOpacity={0.85}
        >
          <Text className="text-xs font-bold text-primaryForeground">{t('toeic.backToExams')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity onPress={() => router.back()} className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60" activeOpacity={0.7}>
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <View className="flex-row items-center gap-1.5 bg-surfaceSubtle px-3 py-1.5 rounded-full border border-border/60">
          <Clock size={14} color={timeLeft < 300 ? theme.colors.error : theme.colors.primary} />
          <Text className={`text-xs font-black ${timeLeft < 300 ? 'text-error' : 'text-textPrimary'}`}>
            {formatTimer(timeLeft)}
          </Text>
        </View>

        <TouchableOpacity className="bg-primary px-3.5 py-1.5 rounded-xl shadow-sm" onPress={confirmSubmit} activeOpacity={0.85}>
          <Text className="text-xs font-extrabold text-primaryForeground">{t('toeic.submitExam')}</Text>
        </TouchableOpacity>
      </View>

      {(exam.audio_full_url || exam.audio_url || currentQuestion?.audioUrl) && (
        <View className="flex-row items-center bg-primarySoft/60 px-4 py-2 border-b border-primary/20 gap-2.5">
          <TouchableOpacity className="w-8 h-8 rounded-xl bg-primary items-center justify-center shadow-sm" onPress={toggleAudio} activeOpacity={0.85}>
            {playerStatus.playing ? (
              <Pause size={14} color="#ffffff" />
            ) : (
              <Play size={14} color="#ffffff" className="ml-0.5" />
            )}
          </TouchableOpacity>
          <View className="flex-1">
            <Text className="text-[10px] font-extrabold text-primary mb-1 uppercase tracking-wide">
              ETS Audio Listening (Part {currentQuestion?.partNumber || 1})
            </Text>
            <View className="h-1.5 bg-black/10 rounded-full overflow-hidden">
              <View
                className="h-full bg-primary rounded-full"
                style={{
                  width: `${playerStatus.duration > 0 ? (playerStatus.currentTime / playerStatus.duration) * 100 : 0}%`,
                }}
              />
            </View>
          </View>
          <Volume2 size={16} color={theme.colors.primary} />
        </View>
      )}

      <ScrollView contentContainerClassName="p-4 pb-44" showsVerticalScrollIndicator={false}>
        {currentQuestion ? (
          <Animated.View
            key={`toeic-q-${currentQuestion.questionNumber}`}
            entering={
              reducedMotion
                ? undefined
                : (navDirection === 'next' ? FadeInRight : FadeInLeft)
                    .duration(MOTION_DURATION.fast)
                    .easing(MOTION_EASING.enter)
            }
            className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm"
          >
            <View className="flex-row items-center justify-between mb-3.5">
              <View className="bg-primarySoft px-2.5 py-1 rounded-lg border border-primary/20">
                <Text className="text-[10px] font-extrabold text-primary">
                  PART {currentQuestion.partNumber}: {currentQuestion.partTitle || 'Section'}
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
                <TouchableOpacity
                  className={`flex-row items-center gap-1 px-2.5 py-1 rounded-full border ${
                    flaggedQuestions[currentQuestion.questionNumber]
                      ? 'bg-amber-500/10 border-amber-500/30'
                      : 'bg-surfaceSubtle border-border/60'
                  }`}
                  onPress={() => toggleFlag(currentQuestion.questionNumber)}
                  activeOpacity={0.7}
                >
                  <Bookmark
                    size={12}
                    color={flaggedQuestions[currentQuestion.questionNumber] ? theme.colors.streak : theme.colors.textDisabled}
                    fill={flaggedQuestions[currentQuestion.questionNumber] ? theme.colors.streak : 'transparent'}
                  />
                  <Text
                    className={`text-[11px] font-bold ${
                      flaggedQuestions[currentQuestion.questionNumber] ? 'text-streak' : 'text-textTertiary'
                    }`}
                  >
                    {flaggedQuestions[currentQuestion.questionNumber] ? t('toeicExam.flagged') : t('toeic.markQuestion')}
                  </Text>
                </TouchableOpacity>
                <View className="bg-surfaceSubtle px-2 py-0.5 rounded-md border border-border/50">
                  <Text className="text-[11px] font-semibold text-textTertiary">
                    {t('courseExam.questionCounter', { current: currentQuestion.questionNumber, total: totalQuestions })}
                  </Text>
                </View>
              </View>
            </View>

            {currentQuestion.imageUrl ? (
              <View className="w-full h-[200px] rounded-2xl mb-4 overflow-hidden bg-surfaceSubtle border border-border/60 items-center justify-center">
                <ExpoImage
                  source={{ uri: currentQuestion.imageUrl }}
                  style={{ width: '100%', height: '100%' }}
                  contentFit="contain"
                  transition={200}
                  cachePolicy="memory-disk"
                />
              </View>
            ) : null}

            {currentQuestion.questionText ? (
              <Text className="text-sm font-bold text-textPrimary leading-6 mb-4">{currentQuestion.questionText}</Text>
            ) : null}

            <View className="gap-2.5">
              {currentQuestion.options.map((opt) => {
                const isSelected = answers[currentQuestion.questionNumber] === opt.key
                return (
                  <AnimatedPressable
                    key={opt.key}
                    scaleTo={0.975}
                    className={`flex-row items-center p-3.5 rounded-2xl border ${
                      isSelected ? 'bg-primarySoft/80 border-primary' : 'bg-surfaceSubtle border-border/70'
                    }`}
                    onPress={() => handleSelectOption(opt.key)}
                  >
                    <View className={`w-6 h-6 rounded-full items-center justify-center mr-3 border ${
                      isSelected ? 'bg-primary border-primary' : 'bg-surface border-border'
                    }`}>
                      <Text className={`text-xs font-black ${isSelected ? 'text-primaryForeground' : 'text-textSecondary'}`}>
                        {opt.key}
                      </Text>
                    </View>
                    <Text className={`flex-1 text-xs leading-5 ${
                      isSelected ? 'font-bold text-primary' : 'text-textPrimary font-medium'
                    }`}>
                      {typeof opt.text === 'string' ? opt.text : String(opt.text ?? '')}
                    </Text>
                  </AnimatedPressable>
                )
              })}
            </View>
          </Animated.View>
        ) : (
          <View className="p-8 items-center bg-surface rounded-3xl border border-border/80 shadow-sm">
            <Text className="text-xs text-textSecondary text-center leading-5">
              {t('toeicExam.questionNotReady')}
            </Text>
          </View>
        )}
      </ScrollView>

      <View className="absolute bottom-0 left-0 right-0 bg-surface border-t border-border/80 px-4 pt-2.5 pb-7 shadow-lg">
        <View className="flex-row items-center justify-between mb-2.5">
          <TouchableOpacity
            className={`w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60 ${currentIndex === 0 ? 'opacity-40' : ''}`}
            onPress={handlePrev}
            disabled={currentIndex === 0}
            activeOpacity={0.7}
          >
            <ChevronLeft size={18} color={currentIndex === 0 ? theme.colors.textTertiary : theme.colors.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center gap-1.5 bg-primarySoft px-4 py-1.5 rounded-full border border-primary/20"
            onPress={() => setIsPaletteVisible(true)}
            activeOpacity={0.85}
          >
            <LayoutGrid size={14} color={theme.colors.primary} />
            <Text className="text-xs font-black text-primary">
              {t('toeicExam.question', { number: currentIndex + 1 })} ({answeredCount}/{totalQuestions})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            className={`w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60 ${currentIndex >= flatQuestions.length - 1 ? 'opacity-40' : ''}`}
            onPress={handleNext}
            disabled={currentIndex >= flatQuestions.length - 1}
            activeOpacity={0.7}
          >
            <ChevronRight
              size={18}
              color={currentIndex >= flatQuestions.length - 1 ? theme.colors.textTertiary : theme.colors.textPrimary}
            />
          </TouchableOpacity>
        </View>

        <View className="flex-row gap-2">
          {['A', 'B', 'C', 'D'].map((key) => {
            const isSelected = currentQuestion ? answers[currentQuestion.questionNumber] === key : false
            return (
              <AnimatedPressable
                key={key}
                scaleTo={0.93}
                containerStyle={{ flex: 1 }}
                className={`h-11 rounded-2xl border items-center justify-center shadow-sm ${
                  isSelected ? 'bg-primary border-primary' : 'bg-surfaceSubtle border-border/80'
                }`}
                onPress={() => handleSelectOption(key)}
              >
                <Text className={`text-sm font-black ${isSelected ? 'text-primaryForeground' : 'text-textPrimary'}`}>
                  {key}
                </Text>
              </AnimatedPressable>
            )
          })}
        </View>
      </View>

      <AppBottomSheet
        visible={isPaletteVisible}
        onClose={() => setIsPaletteVisible(false)}
        title={t('toeicExam.answerPalette')}
        subtitle={t('toeicExam.answeredCountProgress', { answered: answeredCount, total: totalQuestions })}
      >
        <View className="pb-4">
          <View className="flex-row items-center justify-around py-2 mb-3 bg-surfaceSubtle rounded-2xl border border-border/60">
            <View className="flex-row items-center gap-1.5">
              <View className="w-2.5 h-2.5 rounded-full bg-primary" />
              <Text className="text-[10px] font-semibold text-textSecondary">{t('toeicExam.answered')}</Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View className="w-2.5 h-2.5 rounded-full bg-surface border border-border" />
              <Text className="text-[10px] font-semibold text-textSecondary">{t('toeicExam.notAnswered')}</Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View className="w-2.5 h-2.5 rounded-full border-2 border-warning bg-surface" />
              <Text className="text-[10px] font-semibold text-textSecondary">{t('toeicExam.currentViewing')}</Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View className="w-2.5 h-2.5 rounded-full bg-streak" />
              <Text className="text-[10px] font-semibold text-textSecondary">{t('toeicExam.flagged', { count: Object.values(flaggedQuestions).filter(Boolean).length })}</Text>
            </View>
          </View>

          <View className="flex-row flex-wrap gap-2">
            {flatQuestions.map((q, idx) => {
              const isAnswered = Boolean(answers[q.questionNumber])
              const isFlagged = Boolean(flaggedQuestions[q.questionNumber])
              const isCurrent = idx === currentIndex
              return (
                <TouchableOpacity
                  key={q.id}
                  className={`w-[17%] aspect-square rounded-xl items-center justify-center relative border ${
                    isCurrent
                      ? 'border-2 border-warning bg-surface'
                      : isAnswered
                        ? 'bg-primary border-primary'
                        : 'bg-surfaceSubtle border-border'
                  }`}
                  onPress={() => handleJumpToQuestion(idx)}
                  activeOpacity={0.75}
                >
                  {isFlagged && (
                    <View className="absolute top-1 right-1 w-2 h-2 rounded-full bg-streak" />
                  )}
                  <Text
                    className={`text-xs font-black ${
                      isCurrent
                        ? 'text-warning'
                        : isAnswered
                          ? 'text-primaryForeground'
                          : 'text-textPrimary'
                    }`}
                  >
                    {q.questionNumber}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>
        </View>
      </AppBottomSheet>

      {examResult && (
        <Modal visible={Boolean(examResult)} animationType="fade">
          <SafeAreaView className="flex-1 bg-background p-5 justify-center">
            <View className="items-center mb-5">
              <View className="w-20 h-20 rounded-full bg-streakSoft items-center justify-center mb-2 border border-streak/20">
                <Award size={44} color={theme.colors.streak} />
              </View>
              <Text className="text-xl font-black text-textPrimary mt-1">{t('toeicExam.resultTitle')}</Text>
              <Text className="text-xs text-textSecondary mt-0.5 text-center">{exam.title}</Text>
            </View>

            <View className="items-center mb-4">
              <View className="bg-surface py-4 px-8 rounded-3xl items-center border-2 border-primary shadow-sm">
                <Text className="text-5xl font-black text-primary">{examResult.total_scaled_score ?? 785}</Text>
                <Text className="text-[10px] font-extrabold text-textTertiary mt-1 uppercase tracking-wider">{t('toeicExam.totalScoreOver990')}</Text>
              </View>
            </View>

            <View className="flex-row gap-3 mb-4">
              <View className="flex-1 bg-surface p-4 rounded-2xl items-center border border-border/80 shadow-sm">
                <Text className="text-2xl font-black text-textPrimary">{examResult.listening_scaled_score ?? 400}</Text>
                <Text className="text-[10px] font-bold text-textTertiary mt-1 uppercase">Listening / 495</Text>
              </View>
              <View className="flex-1 bg-surface p-4 rounded-2xl items-center border border-border/80 shadow-sm">
                <Text className="text-2xl font-black text-textPrimary">{examResult.reading_scaled_score ?? 385}</Text>
                <Text className="text-[10px] font-bold text-textTertiary mt-1 uppercase">Reading / 495</Text>
              </View>
            </View>

            <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm gap-2.5 mb-5">
              <View className="flex-row items-center gap-2.5">
                <CheckCircle2 size={16} color={theme.colors.success} />
                <Text className="flex-1 text-xs text-textSecondary font-medium">{t('toeicExam.correctCount')}</Text>
                <Text className="text-xs font-black text-textPrimary">{examResult.total_correct} {t('toeicExam.correctCount')}</Text>
              </View>
              <View className="flex-row items-center gap-2.5">
                <XCircle size={16} color={theme.colors.error} />
                <Text className="flex-1 text-xs text-textSecondary font-medium">{t('toeicExam.incorrectCount')}</Text>
                <Text className="text-xs font-black text-textPrimary">{examResult.total_incorrect} {t('toeicExam.incorrectCount')}</Text>
              </View>
              <View className="flex-row items-center gap-2.5">
                <Award size={16} color={theme.colors.primary} />
                <Text className="flex-1 text-xs text-textSecondary font-medium">{t('toeicExam.accuracy')}</Text>
                <Text className="text-xs font-black text-primary">{examResult.accuracy_percent}%</Text>
              </View>
            </View>

            <TouchableOpacity
              className="bg-primary py-3.5 rounded-2xl items-center shadow-sm"
              onPress={() => {
                setExamResult(null)
                router.back()
              }}
              activeOpacity={0.85}
            >
              <Text className="text-xs font-extrabold text-primaryForeground">{t('toeicExam.finishExam')}</Text>
            </TouchableOpacity>
          </SafeAreaView>
        </Modal>
      )}

      {showUpgradeModal && upgradeData && (
        <UserScoreUpgradeModal
          visible={showUpgradeModal}
          onClose={() => setShowUpgradeModal(false)}
          examTitle={exam?.title || t('toeic.toeicTestTitle')}
          currentScores={{
            total: Number(
              user?.placement_test_score ??
              (Number(user?.placement_listening_score || 0) + Number(user?.placement_reading_score || 0))
            ),
            listening: Number(user?.placement_listening_score || 0),
            reading: Number(user?.placement_reading_score || 0),
            skillsType: '2SKILLS',
          }}
          newScores={{
            total: upgradeData.newTotal,
            listening: upgradeData.newListening,
            reading: upgradeData.newReading,
            skillsType: '2SKILLS',
          }}
          currentTargetScore={Number(user?.target_toeic_score) || undefined}
          onConfirm={handleConfirmUpgrade}
        />
      )}
    </SafeAreaView>
  )
}
