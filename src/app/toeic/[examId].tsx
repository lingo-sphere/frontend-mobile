// Màn hình phòng thi TOEIC 120 phút với bảng câu hỏi Floating Answer Palette và chấm điểm 990
import { useState, useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter, usePreventRemove } from 'expo-router'
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import {
  CheckCircle2,
  XCircle,
  Award,
  AlertCircle,
  HelpCircle,
  RefreshCw,
  BookOpen,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useQueryClient } from '@tanstack/react-query'
import { useToeicExamDetailQuery } from '@/features/toeic/hooks/use.toeic.query'
import { toeicKeys } from '@/features/toeic/keys/toeic.keys'
import { progressKeys } from '@/features/progress/keys/progress.keys'
import { examService, type ExamResult } from '@/features/toeic/services/exam.service'
import { showConfirm, showToast } from '@/components/ui/feedback/feedback.service'
import { UserScoreUpgradeModal } from '@/features/user/components/user.score.upgrade.modal'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { userService } from '@/features/user/services/user.service'
import type { UpdateUserProfilePayload } from '@/types/api.types'
import { resolveMediaUrl } from '@/lib/media.utils'
import { ensurePlaybackAudioMode } from '@/lib/audio.playback'
import { ExamRoomHeader } from '@/components/exam/exam.room.header'
import { ExamAudioBar } from '@/components/exam/exam.audio.bar'
import { ExamQuestionCard } from '@/components/exam/exam.question.card'
import { ExamBottomDock } from '@/components/exam/exam.bottom.dock'
import { ExamPaletteSheet } from '@/components/exam/exam.palette.sheet'
import { ApiRequestError } from '@/services/api.client'
import { getToeicQuestionId } from '@/features/toeic/lib/exam.question.id'
import { getListeningMaskMode } from '@/lib/listening.mask'

interface FlatQuestion {
  id: string
  questionNumber: number
  partNumber: number | string
  partTitle: string
  questionType: 'MULTIPLE_CHOICE' | 'SPEAKING' | 'WRITING'
  skillType?: string
  imageUrl?: string
  audioUrl?: string
  questionText?: string
  options: Array<{ key: string; text: string }>
  correctAnswer?: string
  explanation?: string
}

export default function ToeicExamRoomScreen() {
  const { t, i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const router = useRouter()
  const queryClient = useQueryClient()
  const { examId } = useLocalSearchParams<{ examId: string }>()
  const { data: exam, isLoading, isError, refetch } = useToeicExamDetailQuery(examId || '')

  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<number, boolean>>({})
  const [timeLeft, setTimeLeft] = useState(120 * 60)
  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [, setLastSyncedAt] = useState<string | null>(null)
  const [isPaletteVisible, setIsPaletteVisible] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const submissionPending = useRef(false)
  const submitExamRef = useRef<(options?: { silent?: boolean }) => Promise<boolean>>(async () => false)
  const [isLeavingAfterSubmit, setIsLeavingAfterSubmit] = useState(false)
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
          const rawImg = q.image_url
          const rawAud = part.part_number <= 4 ? (q.audio_url || rawQ.media_url) : undefined
          list.push({
            id: getToeicQuestionId(q, q.question_number),
            questionNumber: q.question_number,
            partNumber: part.part_number,
            partTitle: part.title,
            questionType: 'MULTIPLE_CHOICE',
            skillType: part.part_number <= 4 ? 'LISTENING' : 'READING',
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
        const rawPart = q.part_number
        const rawPartStr = String(rawPart ?? '').toLowerCase()
        const skillType = typeof q.skill_type === 'string' ? q.skill_type.toUpperCase() : undefined
        const qTypeRaw = typeof q.question_type === 'string' ? q.question_type.toUpperCase() : undefined
        const isWriting = qTypeRaw === 'WRITING' || qTypeRaw === 'ESSAY' || skillType === 'WRITING' || rawPartStr.includes('writ')
        const isSpeaking = !isWriting && (qTypeRaw === 'SPEAKING' || skillType === 'SPEAKING' || rawPartStr.includes('speak'))
        const partNum: number | string = isWriting
          ? 'writing'
          : isSpeaking
            ? 'speaking'
            : typeof rawPart === 'number'
              ? rawPart
              : /^\d+$/.test(rawPartStr)
                ? Number(rawPartStr)
                : 1
        const qNum = typeof q.question_number === 'number' ? q.question_number : idx + 1
        const rawOpts = Array.isArray(q.options) ? q.options : []
        const parsedOpts = isWriting || isSpeaking
          ? []
          : rawOpts.map((opt: unknown, optIdx: number) => {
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

        const resolvedSkillType = isWriting
          ? 'WRITING'
          : isSpeaking
            ? 'SPEAKING'
            : skillType === 'READING'
              ? 'READING'
              : skillType === 'LISTENING'
                ? 'LISTENING'
                : typeof partNum === 'number' && partNum >= 5
                  ? 'READING'
                  : 'LISTENING'

        const rawImg = typeof q.image_url === 'string' && q.image_url.trim() ? q.image_url.trim() : undefined
        const rawAud =
          resolvedSkillType === 'READING'
            ? undefined
            : typeof q.audio_url === 'string' && q.audio_url.trim()
              ? q.audio_url.trim()
              : typeof q.media_url === 'string' && q.media_url.trim()
                ? q.media_url.trim()
                : undefined

        list.push({
          id: getToeicQuestionId(q, qNum),
          questionNumber: qNum,
          partNumber: partNum,
          partTitle: isWriting
            ? 'Writing'
            : isSpeaking
              ? 'Speaking'
              : String(q.part_title || `Part ${partNum}`),
          questionType: isWriting ? 'WRITING' : isSpeaking ? 'SPEAKING' : 'MULTIPLE_CHOICE',
          skillType: resolvedSkillType,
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
  const isListeningQuestion = Boolean(
    currentQuestion &&
      (currentQuestion.skillType === 'LISTENING' ||
        (currentQuestion.questionType === 'MULTIPLE_CHOICE' &&
          currentQuestion.skillType !== 'READING' &&
          typeof currentQuestion.partNumber === 'number' &&
          currentQuestion.partNumber >= 1 &&
          currentQuestion.partNumber <= 4)),
  )
  const rawAudio = isListeningQuestion
    ? currentQuestion?.audioUrl || exam?.audio_full_url || exam?.audio_url || null
    : currentQuestion?.skillType === 'READING'
      ? null
      : currentQuestion?.audioUrl || null
  const audioSource = rawAudio ? resolveMediaUrl(rawAudio) : null
  const player = useAudioPlayer(audioSource, {
    updateInterval: 250,
    allowsExternalPlayback: false,
  })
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

      const isPlacementExam = Boolean(
        exam.is_system_placement ||
        exam.placement_type ||
        exam.exam_type === 'DIAGNOSTIC_TEST' ||
        examId.includes('placement'),
      )

      try {
        const startRes = await examService.startExamAttempt(examId, {
          attempt_type: isPlacementExam ? 'PLACEMENT' : 'FULL_TEST',
        })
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
    if (flatQuestions.length === 0 || examResult) return
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          setTimeout(() => {
            void submitExamRef.current()
          }, 0)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [flatQuestions.length, examResult])

  const totalQuestions = flatQuestions.length || (exam?.total_questions ?? 200)
  const answeredCount = Object.values(answers).filter((v) => String(v || '').trim().length > 0).length
  const shouldPreventRemove = !examResult && !isLeavingAfterSubmit && flatQuestions.length > 0
  usePreventRemove(shouldPreventRemove, ({ repeat }) => {
    const hasAnswered = answeredCount > 0
    showConfirm({
      title: t('toeicExam.leaveExamTitle'),
      message: hasAnswered
        ? isVi
          ? `Bạn đã trả lời ${answeredCount}/${totalQuestions} câu. Nếu thoát ngay bây giờ, hệ thống sẽ tự động nộp bài và lưu kết quả vào Lịch sử bài kiểm tra.`
          : `You have answered ${answeredCount}/${totalQuestions} questions. Leaving now will automatically submit and save your result to Exam History.`
        : t('toeicExam.leaveExamMsg'),
      confirmText: hasAnswered
        ? isVi
          ? 'Nộp bài & Thoát'
          : 'Submit & Exit'
        : t('toeicExam.leaveExamConfirm'),
      cancelText: t('toeicExam.continueExam'),
      variant: hasAnswered ? 'primary' : 'destructive',
      onConfirm: async () => {
        if (hasAnswered) {
          await submitExamRef.current({ silent: true })
        }
        setIsLeavingAfterSubmit(true)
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

  const toggleAudio = () => {
    if (!audioSource) return
    if (playerStatus.playing) {
      player.pause()
    } else {
      void ensurePlaybackAudioMode().then(() => {
        player.play()
      })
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
      onConfirm: async () => {
        await submitExam()
      },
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

  const submitExam = async (options?: { silent?: boolean }): Promise<boolean> => {
    if (submissionPending.current || examResult) return false
    submissionPending.current = true
    setIsSubmitting(true)
    try {
      const timeSpent = (exam?.duration_minutes ? exam.duration_minutes * 60 : 120 * 60) - timeLeft
      const formattedAnswers = flatQuestions
        .filter((q) => String(answers[q.questionNumber] || '').trim().length > 0)
        .map((q) => ({
          question_id: q.id,
          selected_option: String(answers[q.questionNumber]).trim(),
        }))

      let resolvedAttemptId = attemptId
      if (!resolvedAttemptId && examId && exam) {
        const isPlacementExam = Boolean(
          exam.is_system_placement ||
          exam.placement_type ||
          exam.exam_type === 'DIAGNOSTIC_TEST' ||
          examId.includes('placement'),
        )
        const startRes = await examService.startExamAttempt(examId, {
          attempt_type: isPlacementExam ? 'PLACEMENT' : 'FULL_TEST',
        })
        if (startRes?.attempt_id) {
          resolvedAttemptId = startRes.attempt_id
          setAttemptId(startRes.attempt_id)
        }
      }

      if (!resolvedAttemptId) {
        showToast({ type: 'error', message: t('toeic.noValidSession') })
        return false
      }

      const res = await examService.submitExamAttempt(resolvedAttemptId, formattedAnswers, Math.max(0, timeSpent))
      void queryClient.invalidateQueries({ queryKey: ['toeic-placement-exams'] })
      void queryClient.invalidateQueries({ queryKey: toeicKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['toeic-profile'] })
      void queryClient.invalidateQueries({ queryKey: progressKeys.testAttempts() })

      if (options?.silent) {
        showToast({
          type: 'success',
          message: isVi
            ? 'Đã tự động nộp bài và lưu vào Lịch sử bài kiểm tra.'
            : 'Automatically submitted and saved to Exam History.',
        })
        return true
      }

      setExamResult(res)
      checkScoreUpgrade(res)
      return true
    } catch (error) {
      console.error('[TOEIC] Exam submission failed', error)
      showToast({
        type: 'error',
        message: error instanceof ApiRequestError ? error.message : t('toeic.submitFailed'),
      })
      return false
    } finally {
      submissionPending.current = false
      setIsSubmitting(false)
    }
  }

  useEffect(() => {
    submitExamRef.current = submitExam
  })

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

  const partBadgeLabel = (() => {
    if (!currentQuestion) return 'TOEIC'
    if (currentQuestion.questionType === 'SPEAKING') return 'SPEAKING'
    if (currentQuestion.questionType === 'WRITING') return 'WRITING'
    const partPrefix = `PART ${currentQuestion.partNumber}`
    const title = (currentQuestion.partTitle || '').trim()
    if (!title || title.toLowerCase() === `part ${currentQuestion.partNumber}`) {
      return partPrefix
    }
    return `${partPrefix} · ${title}`
  })()

  return (
    <View className="flex-1 bg-background">
      <ExamRoomHeader
        title={exam.title || 'TOEIC Exam'}
        timerText={formatTimer(timeLeft)}
        isUrgent={timeLeft < 300}
        answeredCount={answeredCount}
        totalQuestions={totalQuestions}
        submitLabel={t('toeic.submitExam')}
        isSubmitting={isSubmitting}
        onBack={() => router.back()}
        onSubmit={confirmSubmit}
      />

      {rawAudio ? (
        <ExamAudioBar
          label={`ETS Audio Listening · Part ${currentQuestion?.partNumber || 1}`}
          isPlaying={playerStatus.playing}
          currentTime={playerStatus.currentTime}
          duration={playerStatus.duration}
          onToggle={toggleAudio}
        />
      ) : null}

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        {currentQuestion ? (
          <ExamQuestionCard
            questionKey={`toeic-q-${currentQuestion.questionNumber}`}
            badgeLabel={partBadgeLabel}
            counterLabel={t('courseExam.questionCounter', {
              current: currentQuestion.questionNumber,
              total: totalQuestions,
            })}
            questionText={currentQuestion.questionText}
            imageUrl={currentQuestion.imageUrl}
            options={currentQuestion.options}
            selectedOption={answers[currentQuestion.questionNumber]}
            isFlagged={Boolean(flaggedQuestions[currentQuestion.questionNumber])}
            questionType={currentQuestion.questionType}
            listeningMaskMode={getListeningMaskMode({
              partNumber: currentQuestion.partNumber,
              skillType: currentQuestion.skillType,
              hasAudio: Boolean(rawAudio),
              hasImage: Boolean(currentQuestion.imageUrl),
              questionText: currentQuestion.questionText,
            })}
            flagLabel={
              flaggedQuestions[currentQuestion.questionNumber]
                ? t('toeicExam.questionFlagged')
                : t('toeic.markQuestion')
            }
            navDirection={navDirection}
            onSelectOption={handleSelectOption}
            onToggleFlag={() => toggleFlag(currentQuestion.questionNumber)}
          />
        ) : (
          <View className="p-8 items-center bg-surface rounded-3xl border border-border/80 shadow-sm">
            <Text className="text-xs text-textSecondary text-center leading-5">
              {t('toeicExam.questionNotReady')}
            </Text>
          </View>
        )}
      </ScrollView>

      <ExamBottomDock
        currentIndex={currentIndex}
        totalQuestions={flatQuestions.length}
        paletteLabel={`${t('toeicExam.question', { number: currentIndex + 1 })} (${answeredCount}/${totalQuestions})`}
        optionKeys={currentQuestion?.options.map((opt) => opt.key) || ['A', 'B', 'C', 'D']}
        showQuickOptions={currentQuestion?.questionType === 'MULTIPLE_CHOICE'}
        selectedOption={currentQuestion ? answers[currentQuestion.questionNumber] : undefined}
        onPrev={handlePrev}
        onNext={handleNext}
        onOpenPalette={() => setIsPaletteVisible(true)}
        onSelectOption={handleSelectOption}
      />

      <ExamPaletteSheet
        visible={isPaletteVisible}
        onClose={() => setIsPaletteVisible(false)}
        title={t('toeicExam.answerPalette')}
        subtitle={t('toeicExam.answeredCountProgress', {
          answered: answeredCount,
          total: totalQuestions,
        })}
        items={flatQuestions.map((q) => ({
          id: q.id,
          questionNumber: q.questionNumber,
          isAnswered: Boolean(answers[q.questionNumber]),
          isFlagged: Boolean(flaggedQuestions[q.questionNumber]),
        }))}
        currentIndex={currentIndex}
        showFlagLegend
        labels={{
          answered: t('toeicExam.answered'),
          notAnswered: t('toeicExam.notAnswered'),
          currentViewing: t('toeicExam.currentViewing'),
          flagged: t('toeicExam.flagged', {
            count: Object.values(flaggedQuestions).filter(Boolean).length,
          }),
        }}
        onSelectIndex={handleJumpToQuestion}
      />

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
    </View>
  )
}
