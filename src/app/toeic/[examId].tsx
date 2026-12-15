import { ExamSkillReview } from '@/components/exam/exam.skill.review'
import { ExamPartBreakdown, ExamCourseRecommendations } from '@/components/exam/exam.insights'
import { partBreakdownRows, examWeakSkills } from '@/features/toeic/lib/exam.breakdown'
import { parseToeicExamQuestions } from '@/features/toeic/lib/exam.question.parser'
import { examScoreSummary, resolveExamResultStats } from '@/features/toeic/lib/exam.review'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useAssessmentCountdown } from '@/features/courses/hooks/use.assessment.countdown'
import { isSavedExamResultFinal } from '@/features/toeic/lib/exam.submission'
import { refreshAfterActivity } from '@/features/progress/utils/refresh.after.activity'
// Màn hình phòng thi TOEIC 120 phút với bảng câu hỏi Floating Answer Palette và chấm điểm 990
import { useState, useEffect, useMemo, useLayoutEffect, useRef, type ComponentRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  ActivityIndicator,
  AppState,
  KeyboardAvoidingView,
  Platform,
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
import { useTheme } from '@/contexts/theme.context'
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
import { buildDraftPayload, withoutAudioAnswers } from '@/features/toeic/lib/exam.draft'
import {
  buildScoreUpgradeData,
  currentPlacementScores,
  isDifferentPlacement,
  isHigherPlacement,
  placementProfilePayload,
  type ScoreUpgrade,
} from '@/features/toeic/lib/score.upgrade'
import { resolveMediaUrl } from '@/lib/media.utils'
import { ensurePlaybackAudioMode } from '@/lib/audio.playback'
import { ExamRoomHeader } from '@/components/exam/exam.room.header'
import { ExamAudioBar } from '@/components/exam/exam.audio.bar'
import { ExamQuestionCard } from '@/components/exam/exam.question.card'
import { ExamBottomDock } from '@/components/exam/exam.bottom.dock'
import { ExamPaletteSheet } from '@/components/exam/exam.palette.sheet'
import { useExamKeyboard } from '@/components/exam/use.exam.keyboard'
import { ApiRequestError } from '@/services/api.client'
import { getToeicQuestionId } from '@/features/toeic/lib/exam.question.id'
import { getListeningMaskMode } from '@/lib/listening.mask'
import {
  buildToeicExamStages,
  resolveInitialToeicStageIndex,
  sortToeicQuestionsByStage,
  type ToeicExamStageKey,
} from '@/features/toeic/lib/toeic.exam.stages'
import {
  ToeicStageIntroCard,
  ToeicStageStepper,
} from '@/features/toeic/components/toeic.stage.stepper'

interface FlatQuestion {
  id: string
  questionNumber: number
  partNumber: number | string
  partTitle: string
  questionType: 'MULTIPLE_CHOICE' | 'SPEAKING' | 'WRITING'
  skillType?: string
  imageUrl?: string
  audioUrl?: string
  prepTimeSeconds?: number
  responseTimeSeconds?: number
  minWords?: number
  questionText?: string
  options: Array<{ key: string; text: string }>
  correctAnswer?: string
  explanation?: string
}

export default function ToeicExamRoomScreen() {
  const { t, i18n } = useTranslation()
  const vi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors } = useTheme()
  const router = useRouter()
  const queryClient = useQueryClient()
  const { examId } = useLocalSearchParams<{ examId: string }>()
  const { data: exam, isLoading, isError, refetch } = useToeicExamDetailQuery(examId || '')

  const [currentIndex, setCurrentIndex] = useState(0)
  const [activeStageIndex, setActiveStageIndex] = useState(0)
  const [showStageIntro, setShowStageIntro] = useState(false)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<number, boolean>>({})
  const [deadline, setDeadline] = useState<string | null>(null)
  const [syncError, setSyncError] = useState('')
  const [initVersion, setInitVersion] = useState(0)
  const startedAt = useRef(0)
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null)
  const warnedFiveMinRef = useRef(false)
  const warnedOneMinRef = useRef(false)
  const latestAnswers = useRef<Record<number, string>>({})
  useLayoutEffect(() => { latestAnswers.current = answers })
  const syncQueue = useRef<Promise<unknown>>(Promise.resolve())
  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [isPaletteVisible, setIsPaletteVisible] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [resumedGrading, setResumedGrading] = useState(false)
  const [submittedAt, setSubmittedAt] = useState<string | null>(null)
  const [showBackgroundExitOption, setShowBackgroundExitOption] = useState(false)
  const submissionPending = useRef(false)
  const serverGrading = useRef(false)
  const mountedRef = useRef(true)
  const backgroundedSubmitRef = useRef(false)
  const submitExamRef = useRef<(options?: { silent?: boolean; background?: boolean }) => Promise<boolean>>(async () => false)
  const [isLeavingAfterSubmit, setIsLeavingAfterSubmit] = useState(false)
  const [examResult, setExamResult] = useState<ExamResult | null>(null)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])
  const hasSpeakingWriting =
    examResult?.speaking_scaled_score != null || examResult?.writing_scaled_score != null
  const resultAttemptId = String(examResult?.attempt_id || examResult?.submission_id || attemptId || '')
  const isPlacementView = Boolean(
    exam?.is_system_placement ||
    exam?.placement_type ||
    exam?.exam_type === 'DIAGNOSTIC_TEST' ||
    String(examId || '').includes('placement'),
  )
  const user = useAuthStore((state) => state.user)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const isAuthLoading = useAuthStore((state) => state.isLoading)
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const [upgradeData, setUpgradeData] = useState<ScoreUpgrade | null>(null)

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      showToast({ type: 'error', message: t('toeic.loginToTakeExam') })
      const timer = setTimeout(() => {
        router.replace('/(auth)/login')
      }, 0)
      return () => clearTimeout(timer)
    }
  }, [isAuthLoading, isAuthenticated, router, t])

  const isKickedOut = useAuthStore((state) => state.isKickedOut)
  const wasKickedOutRef = useRef(false)
  useEffect(() => {
    if (isKickedOut && !wasKickedOutRef.current && !examResult && !submissionPending.current) {
      wasKickedOutRef.current = true
      void submitExamRef.current({ silent: true })
    }
  }, [isKickedOut, examResult])

  const flatQuestions: FlatQuestion[] = useMemo(() => {
    if (!exam) return []
    const parsed = parseToeicExamQuestions(exam as unknown as Record<string, unknown>)
    return sortToeicQuestionsByStage(
      parsed.map((q) => {
        const isWriting = q.questionType === 'WRITING'
        const isSpeaking = q.questionType === 'SPEAKING'
        return {
          id: q.id,
          questionNumber: q.questionNumber,
          partNumber: q.partNumber,
          partTitle: isWriting ? 'Writing' : isSpeaking ? 'Speaking' : `Part ${q.partNumber}`,
          questionType: q.questionType,
          skillType: q.skillType,
          imageUrl: q.imageUrl ? resolveMediaUrl(q.imageUrl) : undefined,
          audioUrl: q.audioUrl ? resolveMediaUrl(q.audioUrl) : undefined,
          prepTimeSeconds: isSpeaking ? q.preparationTimeSeconds || 45 : undefined,
          responseTimeSeconds: isSpeaking ? q.responseTimeSeconds || 60 : undefined,
          minWords: isWriting ? q.minWords || 100 : undefined,
          questionText: q.questionText || undefined,
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
        }
      }),
    )
  }, [exam])

  const stages = useMemo(() => buildToeicExamStages(flatQuestions), [flatQuestions])
  const safeStageIndex = stages.length > 0 ? Math.min(activeStageIndex, stages.length - 1) : 0
  const activeStage = stages[safeStageIndex] || null
  const nextStage = stages[safeStageIndex + 1] || null
  const isFinalStage = safeStageIndex >= Math.max(0, stages.length - 1)

  useEffect(() => {
    setActiveStageIndex(0)
    setCurrentIndex(0)
    setShowStageIntro(false)
    warnedFiveMinRef.current = false
    warnedOneMinRef.current = false
  }, [examId])

  useEffect(() => {
    if (!activeStage) return
    if (currentIndex < activeStage.firstIndex || currentIndex > activeStage.lastIndex) {
      setCurrentIndex(activeStage.firstIndex)
    }
  }, [activeStage, currentIndex])

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false })
  }, [currentIndex, showStageIntro])

  const currentQuestion = flatQuestions[currentIndex] || null
  const isWritingQuestion = Boolean(!showStageIntro && currentQuestion?.questionType === 'WRITING')
  const { keyboardVisible, scrollWritingIntoView, dismissKeyboard } = useExamKeyboard({
    scrollRef,
    isWritingActive: isWritingQuestion,
  })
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
  // Theo dõi trạng thái tạm dừng chủ động vì expo-audio trên iOS không phát sự kiện status ngay sau player.pause()
  const [audioPausedState, setAudioPausedState] = useState<{ source: string | null; paused: boolean }>({
    source: null,
    paused: true,
  })
  const isToeicAudioPaused =
    audioPausedState.source === audioSource ? audioPausedState.paused : true
  const isToeicAudioPlaying = Boolean(
    audioSource && !isToeicAudioPaused && !playerStatus.didJustFinish && !playerStatus.error,
  )

  const timeLeft = useAssessmentCountdown(deadline, Boolean(attemptId) && !examResult && !isSubmitting && !resumedGrading,
    () => { void submitExamRef.current() }, submittedAt)
  const isTimerReady = Boolean(deadline && attemptId && Number.isFinite(Date.parse(deadline)))

  useEffect(() => {
    if (!deadline || !attemptId || examResult || isSubmitting || resumedGrading || timeLeft <= 0) return
    if (timeLeft <= 60 && !warnedOneMinRef.current) {
      warnedOneMinRef.current = true
      warnedFiveMinRef.current = true
      showToast({
        type: 'error',
        title: vi ? 'Chỉ còn 1 phút!' : '1 minute remaining!',
        message: vi
          ? 'Hết thời gian hệ thống sẽ tự động nộp bài. Hãy kiểm tra và hoàn tất ngay.'
          : 'Your exam will be auto-submitted when time expires. Please finalize now.',
        durationMs: 4500,
      })
    } else if (timeLeft <= 300 && !warnedFiveMinRef.current) {
      warnedFiveMinRef.current = true
      showToast({
        type: 'warning',
        title: vi ? 'Còn 5 phút làm bài' : '5 minutes remaining',
        message: vi
          ? 'Hãy phân bổ thời gian hợp lý để hoàn thành các câu còn lại.'
          : 'Please pace yourself to complete the remaining questions.',
        durationMs: 4000,
      })
    }
  }, [deadline, attemptId, examResult, timeLeft, vi, isSubmitting, resumedGrading])

  const initialized = useRef<string | null>(null)
  useEffect(() => {
    if (!examId || !exam || !flatQuestions.length || initialized.current === examId) return
    initialized.current = examId
    let active = true
    const initSession = async () => {
      try {
        const existing = await examService.getActiveExamAttempt(examId).catch(() => null)
        const placement = Boolean(exam.is_system_placement || exam.placement_type || exam.exam_type === 'DIAGNOSTIC_TEST' || examId.includes('placement'))
        const opened = existing && !existing.is_expired && existing.status === 'IN_PROGRESS'
          ? existing : await examService.startExamAttempt(examId, { attempt_type: placement ? 'PLACEMENT' : 'FULL_TEST' })
        if (!active) return
        if (!opened.attempt_id || !opened.expires_at || !Number.isFinite(Date.parse(opened.expires_at))) {
          throw new Error(t('toeic.noValidSession'))
        }
        const restored: Record<number, string> = {}
        for (const answer of opened.interim_answers || []) {
          const number = answer.question_number || flatQuestions.find(q => q.id === answer.question_id)?.questionNumber
          if (number && answer.selected_option) restored[number] = answer.selected_option
        }
        const ownerKey = user?.user_id || user?.id
        const [local, persistedStageRaw] = await Promise.all([
          AsyncStorage.getItem(`exam-draft:${ownerKey}:${opened.attempt_id}`).catch(() => null),
          AsyncStorage.getItem(`exam-stage:${ownerKey}:${opened.attempt_id}`).catch(() => null),
        ])
        if (!active) return
        if (local) { try { Object.assign(restored, JSON.parse(local)) } catch { /* Use the valid server draft. */ } }
        latestAnswers.current = restored
        setAnswers(restored)
        const parsedPersistedStage = persistedStageRaw !== null ? Number.parseInt(persistedStageRaw, 10) : 0
        const persistedStageIndex =
          Number.isFinite(parsedPersistedStage) && parsedPersistedStage > 0 ? parsedPersistedStage : 0
        const hasRestoredAnswers = Object.values(restored).some(
          (value) => String(value || '').trim().length > 0,
        )
        if (stages.length > 0) {
          const inferredStageIndex = resolveInitialToeicStageIndex(stages, flatQuestions, restored)
          const resumedStageIndex = Math.min(
            stages.length - 1,
            Math.max(persistedStageIndex, inferredStageIndex),
          )
          const resumedStage = stages[resumedStageIndex]
          setActiveStageIndex(resumedStageIndex)
          if (resumedStage) {
            const firstUnansweredIndex =
              resumedStage.questionIndices.find((qIdx) => {
                const q = flatQuestions[qIdx]
                return q ? String(restored[q.questionNumber] || '').trim().length === 0 : false
              }) ?? resumedStage.firstIndex
            setCurrentIndex(firstUnansweredIndex)
            const hasUnansweredInStage = resumedStage.questionIndices.some((qIdx) => {
              const q = flatQuestions[qIdx]
              return q ? String(restored[q.questionNumber] || '').trim().length === 0 : false
            })
            const isResumingDirectlyIntoSpeaking =
              (resumedStageIndex > 0 || hasRestoredAnswers) &&
              resumedStage.key === 'SPEAKING' &&
              hasUnansweredInStage
            setShowStageIntro(isResumingDirectlyIntoSpeaking)
          }
        }
        startedAt.current = opened.started_at ? Date.parse(opened.started_at) : Date.now()
        setAttemptId(opened.attempt_id)
        setDeadline(opened.expires_at)
        if (opened.is_submitting) {
          serverGrading.current = true
          submissionPending.current = true
          setSubmittedAt(opened.submitted_at || opened.expires_at)
          setResumedGrading(true)
          setIsSubmitting(true)
        }
      } catch (error) {
        if (active) { initialized.current = null; setSyncError(error instanceof Error ? error.message : t('toeic.cannotInitAttempt')) }
      }
    }
    void initSession()
    return () => { active = false }
    // Start once per loaded exam, not on query refetches.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examId, Boolean(exam), flatQuestions.length, initVersion])

  useEffect(() => {
    if (!resumedGrading || !attemptId || !examId) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const poll = async () => {
      try {
        const active = await examService.getActiveExamAttempt(examId)
        if (cancelled) return
        if (!active || active.attempt_id !== attemptId || active.is_expired) {
          setIsLeavingAfterSubmit(true)
          router.replace(`/toeic/attempt/${attemptId}` as never)
          return
        }
        if (!active.is_submitting) {
          serverGrading.current = false
          submissionPending.current = false
          setSubmittedAt(null)
          setResumedGrading(false)
          setIsSubmitting(false)
          return
        }
      } catch { /* Status errors do not resume the exam clock or submit the answers again. */ }
      if (!cancelled) timer = setTimeout(poll, 3000)
    }
    void poll()
    return () => { cancelled = true; if (timer) clearTimeout(timer) }
  }, [resumedGrading, attemptId, examId, router])

  const totalQuestions = flatQuestions.length || (exam?.total_questions ?? 200)
  const is4SkillsExam = Boolean(
    String(examId || '').includes('4skills') ||
      exam?.skills_enabled === 'ALL' ||
      exam?.skills_enabled === 'LRSW' ||
      exam?.skills_enabled === '4SKILLS' ||
      exam?.placement_type === '4SKILLS' ||
      flatQuestions.some((q) => q.questionType === 'SPEAKING' || q.questionType === 'WRITING'),
  )
  useEffect(() => {
    if (!isSubmitting) {
      setShowBackgroundExitOption(false)
      return
    }
    const timer = setTimeout(
      () => setShowBackgroundExitOption(true),
      is4SkillsExam ? 6000 : 10000,
    )
    return () => {
      clearTimeout(timer)
      setShowBackgroundExitOption(false)
    }
  }, [isSubmitting, is4SkillsExam])

  const answeredCount = Object.values(answers).filter((v) => String(v || '').trim().length > 0).length
  const shouldPreventRemove = !examResult && !isLeavingAfterSubmit && !resumedGrading && flatQuestions.length > 0
  usePreventRemove(shouldPreventRemove, ({ repeat }) => {
    const hasAnswered = answeredCount > 0
    showConfirm({
      title: t('toeicExam.leaveExamTitle'),
      message: hasAnswered
        ? t('toeicExam.leaveAnsweredMsg', { answered: answeredCount, total: totalQuestions })
        : t('toeicExam.leaveExamMsg'),
      confirmText: hasAnswered ? t('toeicExam.leaveSubmitConfirm') : t('toeicExam.leaveExamConfirm'),
      cancelText: t('toeicExam.continueExam'),
      variant: hasAnswered ? 'primary' : 'destructive',
      onConfirm: async () => {
        if (hasAnswered) {
          if (is4SkillsExam) {
            setIsLeavingAfterSubmit(true)
            void submitExamRef.current({ silent: true, background: true })
            showToast({
              type: 'info',
              message: vi
                ? 'Đã gửi nộp bài và đang chấm AI ở chế độ nền. Bạn có thể xem kết quả tại Lịch sử bài kiểm tra hoặc mục Thông báo.'
                : 'Submitted for background AI grading. View your result in Exam History or Notifications.',
            })
            repeat()
            return
          }
          const saved = await submitExamRef.current({ silent: true })
          if (!saved) return
        }
        setIsLeavingAfterSubmit(true)
        repeat()
      },
    })
  })

  const flushDraft = () => {
    if (!attemptId || examResult || submissionPending.current) return Promise.resolve()
    const value = { ...latestAnswers.current }
    const id = attemptId
    const payload = buildDraftPayload(flatQuestions, value)
    syncQueue.current = syncQueue.current.catch(() => {}).then(async () => {
      if (submissionPending.current) return
      await AsyncStorage.setItem(`exam-draft:${user?.user_id || user?.id}:${id}`, JSON.stringify(withoutAudioAnswers(value)))
      const result = await examService.syncExamAnswers(id, payload, Math.max(0, Math.floor((Date.now() - startedAt.current) / 1000)))
      if (!result.success) throw new Error(result.message || t('toeic.submitFailed'))
      setSyncError('')
    }).catch(error => { setSyncError(error instanceof Error ? error.message : t('toeic.submitFailed')) })
    return syncQueue.current
  }
  const flushRef = useRef(flushDraft)
  useLayoutEffect(() => { flushRef.current = flushDraft })
  useEffect(() => {
    if (!attemptId || examResult) return
    // Local write happens immediately; network writes debounce only answer changes.
    void AsyncStorage.setItem(`exam-draft:${user?.user_id || user?.id}:${attemptId}`, JSON.stringify(withoutAudioAnswers(answers))).catch(error => setSyncError(String(error)))
    const timer = setTimeout(() => void flushRef.current(), 1500)
    return () => clearTimeout(timer)
  }, [answers, attemptId, examResult, user?.user_id, user?.id])
  useEffect(() => {
    const app = AppState.addEventListener('change', status => { if (status !== 'active') void flushRef.current() })
    return () => { app.remove(); void flushRef.current() }
  }, [])

  const toggleFlag = (qNum: number) => {
    setFlaggedQuestions((prev) => ({
      ...prev,
      [qNum]: !prev[qNum],
    }))
  }

  const toggleAudio = () => {
    if (!audioSource) return
    if (isToeicAudioPlaying) {
      setAudioPausedState({ source: audioSource, paused: true })
      player.pause()
    } else {
      setAudioPausedState({ source: audioSource, paused: false })
      const isAtEnd =
        playerStatus.didJustFinish ||
        (playerStatus.duration > 0 && playerStatus.currentTime >= playerStatus.duration - 0.25)
      void ensurePlaybackAudioMode().then(async () => {
        if (isAtEnd) {
          await player.seekTo(0).catch(() => undefined)
        }
        player.play()
      })
    }
  }

  const handleSelectOption = (optionKey: string) => {
    if (!currentQuestion || !attemptId || isSubmitting || examResult || (isTimerReady && timeLeft <= 0)) return
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.questionNumber]: optionKey,
    }))
  }

  const [navDirection, setNavDirection] = useState<'next' | 'prev'>('next')

  const stageAnsweredCounts = useMemo(() => {
    const counts: Record<ToeicExamStageKey, number> = {
      LISTENING: 0,
      READING: 0,
      SPEAKING: 0,
      WRITING: 0,
    }
    for (const stage of stages) {
      counts[stage.key] = stage.questionIndices.reduce((acc, qIdx) => {
        const q = flatQuestions[qIdx]
        if (!q) return acc
        return acc + (String(answers[q.questionNumber] || '').trim().length > 0 ? 1 : 0)
      }, 0)
    }
    return counts
  }, [stages, flatQuestions, answers])

  const activeStageIndices = activeStage?.questionIndices ?? []
  const activeStageTotal = activeStageIndices.length
  const activeStageAnswered = activeStage ? stageAnsweredCounts[activeStage.key] : 0
  const activeStageLocalIndex = activeStage
    ? Math.max(0, activeStageIndices.indexOf(currentIndex))
    : 0
  const isAtStageFirst = activeStage ? currentIndex <= activeStage.firstIndex : currentIndex <= 0
  const isAtStageLast = activeStage
    ? currentIndex >= activeStage.lastIndex
    : currentIndex >= flatQuestions.length - 1
  const activeStageLabel = activeStage ? (vi ? activeStage.labelVi : activeStage.labelEn) : ''
  const nextStageLabel = nextStage ? (vi ? nextStage.labelVi : nextStage.labelEn) : ''

  const pauseListeningAudio = () => {
    try {
      setAudioPausedState({ source: audioSource, paused: true })
      if (playerStatus.playing || isToeicAudioPlaying) {
        player.pause()
      }
    } catch {
      // Bỏ qua nếu audio player đã được giải phóng
    }
  }

  const requestAdvanceStage = () => {
    if (!activeStage || !nextStage) return
    const unansweredInStage = Math.max(0, activeStageTotal - activeStageAnswered)
    const currentLabel = vi ? activeStage.labelVi : activeStage.labelEn
    const nextLabel = vi ? nextStage.labelVi : nextStage.labelEn
    const progressSentence =
      unansweredInStage > 0
        ? vi
          ? `Bạn còn ${unansweredInStage}/${activeStageTotal} câu chưa trả lời trong phần ${currentLabel}.\n\n`
          : `You still have ${unansweredInStage}/${activeStageTotal} unanswered questions in ${currentLabel}.\n\n`
        : vi
          ? `Bạn đã hoàn thành toàn bộ ${activeStageTotal} câu trong phần ${currentLabel}.\n\n`
          : `You have completed all ${activeStageTotal} questions in ${currentLabel}.\n\n`
    const lockSentence = vi
      ? `Sau khi chuyển sang ${nextLabel}, bạn không thể quay lại ${currentLabel}.`
      : `Once you move to ${nextLabel}, you cannot return to ${currentLabel}.`

    showConfirm({
      title: vi ? `Chuyển sang phần ${nextLabel}?` : `Move to ${nextLabel}?`,
      message: `${progressSentence}${lockSentence}`,
      confirmText: vi ? `Sang ${nextLabel}` : `Go to ${nextLabel}`,
      cancelText: vi ? `Ở lại ${currentLabel}` : `Stay in ${currentLabel}`,
      variant: 'primary',
      onConfirm: () => {
        pauseListeningAudio()
        setIsPaletteVisible(false)
        setNavDirection('next')
        const nextStageIndex = Math.min(stages.length - 1, safeStageIndex + 1)
        setActiveStageIndex(nextStageIndex)
        if (attemptId) {
          void AsyncStorage.setItem(
            `exam-stage:${user?.user_id || user?.id}:${attemptId}`,
            String(nextStageIndex),
          ).catch(() => {})
        }
        setCurrentIndex(nextStage.firstIndex)
        setShowStageIntro(true)
      },
    })
  }

  const handleNext = () => {
    dismissKeyboard()
    if (!activeStage) {
      if (currentIndex < flatQuestions.length - 1) {
        setNavDirection('next')
        setCurrentIndex((prev) => prev + 1)
      }
      return
    }
    if (currentIndex < activeStage.lastIndex) {
      setNavDirection('next')
      setCurrentIndex((prev) => prev + 1)
      return
    }
    if (nextStage) {
      requestAdvanceStage()
    } else {
      confirmSubmit()
    }
  }

  const handlePrev = () => {
    dismissKeyboard()
    if (!activeStage) {
      if (currentIndex > 0) {
        setNavDirection('prev')
        setCurrentIndex((prev) => prev - 1)
      }
      return
    }
    if (currentIndex > activeStage.firstIndex) {
      setNavDirection('prev')
      setCurrentIndex((prev) => prev - 1)
    }
  }

  const handleJumpToStageLocalIndex = (localIndex: number) => {
    dismissKeyboard()
    if (!activeStage) return
    const targetIndex = activeStage.questionIndices[localIndex]
    if (targetIndex === undefined) return
    setNavDirection(targetIndex >= currentIndex ? 'next' : 'prev')
    setCurrentIndex(targetIndex)
    setIsPaletteVisible(false)
  }

  const confirmSubmit = () => {
    if (isSubmitting || resumedGrading || submissionPending.current) return
    const unanswered = Math.max(0, totalQuestions - answeredCount)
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
    const examRecord = exam as unknown as Record<string, unknown> | undefined
    const skillsEnabled = String(examRecord?.skills_enabled || '').toUpperCase()
    const is4Skills = Boolean(
      result.speaking_scaled_score != null ||
        result.writing_scaled_score != null ||
        examRecord?.placement_type === '4SKILLS' ||
        skillsEnabled === 'ALL' ||
        skillsEnabled === '4SKILLS' ||
        skillsEnabled === 'LRSW' ||
        flatQuestions.some((q) => q.questionType === 'SPEAKING' || q.questionType === 'WRITING'),
    )
    const next = buildScoreUpgradeData(result as Record<string, unknown>, is4Skills)
    const current = currentPlacementScores(user, is4Skills ? '4SKILLS' : '2SKILLS')
    // Bài test đầu vào phản ánh trình độ hiện tại nên luôn đề xuất cập nhật (kể cả khi thấp hơn)
    const shouldOffer = isPlacementView
      ? isDifferentPlacement(next, current)
      : isHigherPlacement(next, current)
    if (shouldOffer) {
      setUpgradeData(next)
      setShowUpgradeModal(true)
    }
  }

  const handleConfirmUpgrade = async () => {
    if (!upgradeData) return
    const payload: UpdateUserProfilePayload = placementProfilePayload(upgradeData, user)
    const updatedUser = await userService.updateProfile(payload)
    const currentUser = useAuthStore.getState().user
    if (currentUser) {
      useAuthStore.getState().setUser({ ...currentUser, ...payload, ...(updatedUser || {}) })
    }
  }
  const handleBackgroundExitWhileGrading = () => {
    backgroundedSubmitRef.current = true
    setIsSubmitting(false)
    setIsLeavingAfterSubmit(true)
    showToast({
      type: 'info',
      message: vi
        ? 'Bài thi đang được AI chấm ở chế độ nền. Bạn có thể tiếp tục học và xem kết quả tại Lịch sử bài kiểm tra hoặc mục Thông báo.'
        : 'Your exam is being graded by AI in the background. You can keep studying and view the result in Exam History or Notifications.',
    })
    router.back()
  }

  const submitExam = async (options?: { silent?: boolean; background?: boolean }): Promise<boolean> => {
    if (submissionPending.current || examResult) return false
    submissionPending.current = true
    backgroundedSubmitRef.current = Boolean(options?.background)
    const isForeground = () => mountedRef.current && !backgroundedSubmitRef.current
    if (isForeground()) setIsSubmitting(true)
    let resolvedAttemptId = attemptId
    try {
      const timeSpent = Math.max(0, Math.floor((Date.now() - startedAt.current) / 1000))
      const formattedAnswers = flatQuestions
        .filter((q) => String(latestAnswers.current[q.questionNumber] || '').trim().length > 0)
        .map((q) => ({
          question_id: q.id,
          selected_option: String(latestAnswers.current[q.questionNumber]).trim(),
        }))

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
          if (isForeground()) setAttemptId(startRes.attempt_id)
        }
      }

      if (!resolvedAttemptId) {
        showToast({ type: 'error', message: t('toeic.noValidSession') })
        return false
      }

      await syncQueue.current.catch(() => {})
      let res: ExamResult
      try {
        res = await examService.submitExamAttempt(resolvedAttemptId, formattedAnswers, Math.max(0, timeSpent))
      } catch (submitErr) {
        const active = examId ? await examService.getActiveExamAttempt(examId).catch(() => null) : null
        if (active?.attempt_id === resolvedAttemptId && active.is_submitting) {
          serverGrading.current = true
          setSubmittedAt(active.submitted_at || active.expires_at || new Date().toISOString())
          setResumedGrading(true)
          return true
        }
        // Nếu yêu cầu quá thời gian chờ hoặc bài đã kịp chốt ở máy chủ, thử lấy lại kết quả đã lưu thay vì báo lỗi.
        const recovered = await examService.getExamAttemptResult(resolvedAttemptId).catch(() => null)
        if (recovered && isSavedExamResultFinal(recovered)) {
          res = recovered
        } else {
          throw submitErr
        }
      }
      await Promise.all([
        AsyncStorage.removeItem(`exam-draft:${user?.user_id || user?.id}:${resolvedAttemptId}`).catch(() => {}),
        AsyncStorage.removeItem(`exam-stage:${user?.user_id || user?.id}:${resolvedAttemptId}`).catch(() => {}),
      ])
      refreshAfterActivity(queryClient)
      void queryClient.invalidateQueries({ queryKey: ['toeic-placement-exams'] })
      void queryClient.invalidateQueries({ queryKey: toeicKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['toeic-profile'] })
      void queryClient.invalidateQueries({ queryKey: progressKeys.testAttempts() })
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })

      if (!isForeground()) {
        showToast({
          type: 'info',
          message: vi
            ? 'Bài thi đã chấm xong! Bạn có thể xem kết quả trong Lịch sử bài kiểm tra hoặc mục Thông báo.'
            : 'Your exam has been graded! View the result in Exam History or Notifications.',
        })
        return true
      }

      if (options?.silent) {
        showToast({
          type: 'success',
          message: t('toeicExam.autoSubmittedMsg'),
        })
        return true
      }

      pauseListeningAudio()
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
      if (!serverGrading.current) {
        submissionPending.current = false
        if (mountedRef.current) setIsSubmitting(false)
      }
    }
  }

  useLayoutEffect(() => { submitExamRef.current = submitExam })

  const formatTimer = (secs: number) => {
    const safe = Math.max(0, Math.floor(secs))
    const hours = Math.floor(safe / 3600)
    const minutes = Math.floor((safe % 3600) / 60)
    const seconds = safe % 60
    const pad = (value: number) => String(value).padStart(2, '0')
    if (hours > 0) {
      return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    }
    return `${pad(minutes)}:${pad(seconds)}`
  }

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-14 h-14 rounded-2xl bg-surface items-center justify-center border border-border/80 shadow-sm mb-3">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
        <Text className="text-xs text-textSecondary font-semibold">{t('toeic.preparingExam')}</Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-16 h-16 rounded-3xl bg-errorSoft items-center justify-center mb-4 border border-error/20">
          <AlertCircle size={30} color={colors.error} />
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
          <HelpCircle size={30} color={colors.textTertiary} />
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
          <BookOpen size={30} color={colors.textTertiary} />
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

  const isExamLocked = Boolean(examResult) || isSubmitting || (isTimerReady && timeLeft <= 0)

  return (
    <View className="flex-1 bg-background">
      {syncError ? <View className="bg-errorSoft px-4 py-2"><Text accessibilityRole="alert" className="text-error text-xs">{syncError}</Text><TouchableOpacity onPress={() => { if (attemptId) void flushRef.current(); else { initialized.current = null; setInitVersion(value => value + 1) } }}><Text className="text-primary text-xs">{t('common.retry')}</Text></TouchableOpacity></View> : null}
      <ExamRoomHeader
        title={exam.title || 'TOEIC Exam'}
        timerText={isTimerReady ? formatTimer(timeLeft) : '--:--'}
        isUrgent={isTimerReady && !isSubmitting && timeLeft <= 300}
        isCritical={isTimerReady && !isSubmitting && timeLeft <= 60}
        answeredCount={answeredCount}
        totalQuestions={totalQuestions}
        submitLabel={t('toeic.submitExam')}
        isSubmitting={isSubmitting}
        timerPaused={isSubmitting || resumedGrading}
        submitDisabled={resumedGrading}
        onBack={() => router.back()}
        onSubmit={confirmSubmit}
      />

      {stages.length > 0 ? (
        <ToeicStageStepper
          stages={stages}
          activeStageIndex={safeStageIndex}
          stageAnsweredCounts={stageAnsweredCounts}
          nextStageLabel={nextStageLabel || undefined}
          canAdvanceStage={Boolean(nextStage) && !showStageIntro}
          onRequestAdvanceStage={requestAdvanceStage}
        />
      ) : null}

      {rawAudio && !showStageIntro ? (
        <ExamAudioBar
          label={`ETS Audio Listening · Part ${currentQuestion?.partNumber || 1}`}
          isPlaying={isToeicAudioPlaying}
          currentTime={playerStatus.currentTime}
          duration={playerStatus.duration}
          onToggle={toggleAudio}
        />
      ) : null}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: keyboardVisible ? 28 : 24 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        >
          {showStageIntro && activeStage ? (
            <ToeicStageIntroCard
              stage={activeStage}
              stageNumber={safeStageIndex + 1}
              totalStages={stages.length}
              questionCount={activeStageTotal}
              answeredCount={activeStageAnswered}
              isFinalStage={isFinalStage}
              nextStageLabel={nextStageLabel || undefined}
              onStartStage={() => setShowStageIntro(false)}
            />
          ) : currentQuestion ? (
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
              prepTimeSeconds={currentQuestion.prepTimeSeconds}
              responseTimeSeconds={currentQuestion.responseTimeSeconds}
              minWords={currentQuestion.minWords}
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
              locked={isExamLocked}
              keyboardVisible={keyboardVisible}
              navDirection={navDirection}
              onSelectOption={handleSelectOption}
              onToggleFlag={() => toggleFlag(currentQuestion.questionNumber)}
              onWritingFocus={() => scrollWritingIntoView(true)}
              onWritingContentSizeChange={() => {
                if (keyboardVisible) scrollWritingIntoView(false, 40)
              }}
            />
          ) : (
            <View className="p-8 items-center bg-surface rounded-3xl border border-border/80 shadow-sm">
              <Text className="text-xs text-textSecondary text-center leading-5">
                {t('toeicExam.questionNotReady')}
              </Text>
            </View>
          )}
        </ScrollView>

        {!showStageIntro ? (
          <ExamBottomDock
            currentIndex={activeStageLocalIndex}
            totalQuestions={activeStageTotal || flatQuestions.length}
            prevDisabled={isAtStageFirst}
            nextLabel={
              isAtStageLast
                ? nextStage
                  ? vi
                    ? `Sang ${nextStageLabel}`
                    : `Next: ${nextStageLabel}`
                  : vi
                    ? 'Nộp bài'
                    : 'Submit'
                : undefined
            }
            nextActionEnabled={isAtStageLast ? !isSubmitting : true}
            paletteLabel={
              vi
                ? `Câu ${activeStageLocalIndex + 1}/${activeStageTotal}`
                : `Q${activeStageLocalIndex + 1}/${activeStageTotal}`
            }
            optionKeys={currentQuestion?.options.map((opt) => opt.key) || ['A', 'B', 'C', 'D']}
            showQuickOptions={currentQuestion?.questionType === 'MULTIPLE_CHOICE'}
            selectedOption={currentQuestion ? answers[currentQuestion.questionNumber] : undefined}
            keyboardVisible={keyboardVisible}
            onPrev={handlePrev}
            onNext={handleNext}
            onOpenPalette={() => {
              dismissKeyboard()
              setIsPaletteVisible(true)
            }}
            onSelectOption={handleSelectOption}
            onDismissKeyboard={dismissKeyboard}
          />
        ) : null}
      </KeyboardAvoidingView>

      <ExamPaletteSheet
        visible={isPaletteVisible}
        onClose={() => setIsPaletteVisible(false)}
        title={
          activeStage
            ? `${t('toeicExam.answerPalette')} · ${activeStageLabel}`
            : t('toeicExam.answerPalette')
        }
        subtitle={
          activeStage
            ? vi
              ? `Phần ${activeStageLabel}: ${activeStageAnswered}/${activeStageTotal} câu · Tổng ${answeredCount}/${totalQuestions}`
              : `${activeStageLabel}: ${activeStageAnswered}/${activeStageTotal} answered · Total ${answeredCount}/${totalQuestions}`
            : t('toeicExam.answeredCountProgress', {
                answered: answeredCount,
                total: totalQuestions,
              })
        }
        items={activeStageIndices.map((qIdx) => {
          const q = flatQuestions[qIdx]
          return {
            id: q.id,
            questionNumber: q.questionNumber,
            isAnswered: String(answers[q.questionNumber] || '').trim().length > 0,
            isFlagged: Boolean(flaggedQuestions[q.questionNumber]),
          }
        })}
        currentIndex={activeStageLocalIndex}
        showFlagLegend
        labels={{
          answered: t('toeicExam.answered'),
          notAnswered: t('toeicExam.notAnswered'),
          currentViewing: t('toeicExam.currentViewing'),
          flagged: t('toeicExam.flagged', {
            count: activeStageIndices.filter((qIdx) => {
              const q = flatQuestions[qIdx]
              return q ? Boolean(flaggedQuestions[q.questionNumber]) : false
            }).length,
          }),
        }}
        onSelectIndex={handleJumpToStageLocalIndex}
      />

      {examResult && (() => {
        const resultRecord = examResult as unknown as Record<string, unknown>
        const scoreSummary = examScoreSummary(resultRecord)
        const resultStats = resolveExamResultStats(resultRecord)
        const partRows = partBreakdownRows(resultRecord)
        const is4SkillsResult = scoreSummary.is4Skills || hasSpeakingWriting

        return (
          <Modal visible={Boolean(examResult)} animationType="fade">
            <SafeAreaView className="flex-1 bg-background"><ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 36 }} showsVerticalScrollIndicator={false}>
              <View className="items-center mb-5">
                <View className="w-20 h-20 rounded-full bg-streakSoft items-center justify-center mb-2 border border-streak/20">
                  <Award size={44} color={colors.streak} />
                </View>
                <Text className="text-xl font-black text-textPrimary mt-1">{t('toeicExam.resultTitle')}</Text>
                <Text className="text-xs text-textSecondary mt-0.5 text-center">{exam.title}</Text>
              </View>

              {is4SkillsResult ? (
                <View className="flex-row gap-3 mb-4">
                  <View className="flex-1 bg-surface py-4 px-4 rounded-3xl items-center border-2 border-primary shadow-sm">
                    <Text className="text-4xl font-black text-primary">{scoreSummary.lrTotal ?? '—'}</Text>
                    <Text className="text-[10px] font-extrabold text-textTertiary mt-1 uppercase tracking-wider">
                      L&R / 990
                    </Text>
                  </View>
                  <View className="flex-1 bg-surface py-4 px-4 rounded-3xl items-center border-2 border-ai shadow-sm">
                    <Text className="text-4xl font-black text-ai">{scoreSummary.swTotal ?? '—'}</Text>
                    <Text className="text-[10px] font-extrabold text-textTertiary mt-1 uppercase tracking-wider">
                      S&W / 400
                    </Text>
                  </View>
                </View>
              ) : (
                <View className="items-center mb-4">
                  <View className="bg-surface py-4 px-8 rounded-3xl items-center border-2 border-primary shadow-sm">
                    <Text className="text-5xl font-black text-primary">{scoreSummary.lrTotal ?? '—'}</Text>
                    <Text className="text-[10px] font-extrabold text-textTertiary mt-1 uppercase tracking-wider">
                      {t('toeicExam.totalScoreOver990')}
                    </Text>
                  </View>
                </View>
              )}

              <View className="flex-row gap-3 mb-4">
                <View className="flex-1 bg-surface p-4 rounded-2xl items-center border border-border/80 shadow-sm">
                  <Text className="text-2xl font-black text-textPrimary">{examResult.listening_scaled_score ?? '—'}</Text>
                  <Text className="text-[10px] font-bold text-textTertiary mt-1 uppercase">Listening / 495</Text>
                </View>
                <View className="flex-1 bg-surface p-4 rounded-2xl items-center border border-border/80 shadow-sm">
                  <Text className="text-2xl font-black text-textPrimary">{examResult.reading_scaled_score ?? '—'}</Text>
                  <Text className="text-[10px] font-bold text-textTertiary mt-1 uppercase">Reading / 495</Text>
                </View>
              </View>
              {is4SkillsResult ? (
                <View className="flex-row gap-3 mb-4">
                  <View className="flex-1 bg-surface p-4 rounded-2xl items-center border border-border/80 shadow-sm">
                    <Text className="text-2xl font-black text-textPrimary">{examResult.speaking_scaled_score ?? '—'}</Text>
                    <Text className="text-[10px] font-bold text-textTertiary mt-1 uppercase">Speaking / 200</Text>
                  </View>
                  <View className="flex-1 bg-surface p-4 rounded-2xl items-center border border-border/80 shadow-sm">
                    <Text className="text-2xl font-black text-textPrimary">{examResult.writing_scaled_score ?? '—'}</Text>
                    <Text className="text-[10px] font-bold text-textTertiary mt-1 uppercase">Writing / 200</Text>
                  </View>
                </View>
              ) : null}

              <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm gap-2.5 mb-5">
                <View className="flex-row items-center gap-2.5">
                  <CheckCircle2 size={16} color={colors.success} />
                  <Text className="flex-1 text-xs text-textSecondary font-medium">{t('toeicExam.correctCount')}</Text>
                  <Text className="text-xs font-black text-textPrimary">{resultStats.correct} {t('toeicExam.correctCount')}</Text>
                </View>
                <View className="flex-row items-center gap-2.5">
                  <XCircle size={16} color={colors.error} />
                  <Text className="flex-1 text-xs text-textSecondary font-medium">{t('toeicExam.incorrectCount')}</Text>
                  <Text className="text-xs font-black text-textPrimary">{resultStats.incorrect} {t('toeicExam.incorrectCount')}</Text>
                </View>
                <View className="flex-row items-center gap-2.5">
                  <Award size={16} color={colors.primary} />
                  <Text className="flex-1 text-xs text-textSecondary font-medium">{t('toeicExam.accuracy')}</Text>
                  <Text className="text-xs font-black text-primary">{resultStats.accuracyPercent}%</Text>
                </View>
              </View>

              {Array.isArray(examResult.answers) ? (
                <View className="mb-4 gap-3">
                  <ExamPartBreakdown rows={partRows} />
                  <ExamCourseRecommendations
                    enabled={Boolean(scoreSummary.lrTotal)}
                    scores={{
                      total: scoreSummary.lrTotal || 0,
                      listening: examResult.listening_scaled_score ?? 0,
                      reading: examResult.reading_scaled_score ?? 0,
                      speaking: examResult.speaking_scaled_score ?? null,
                    }}
                    weakSkills={examWeakSkills(
                      partRows,
                      examResult.speaking_scaled_score ?? null,
                      examResult.writing_scaled_score ?? null,
                    )}
                  />
                  <ExamSkillReview answers={examResult.answers} />
                </View>
              ) : null}
              <View className="flex-row gap-2 mb-3">
                {!isPlacementView && resultStats.incorrect > 0 ? (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={t('toeicExam.mistakesToReview', { count: resultStats.incorrect })}
                    className="flex-1 bg-primary/10 border border-primary/25 py-3 px-2 rounded-2xl items-center"
                    onPress={() => {
                      setIsLeavingAfterSubmit(true)
                      router.replace('/practice/mistakes')
                    }}
                    activeOpacity={0.85}
                  >
                    <Text className="text-[11px] font-extrabold text-primary text-center">{t('toeicExam.reviewMistakesSrs')} ({resultStats.incorrect})</Text>
                  </TouchableOpacity>
                ) : null}
                {resultAttemptId ? (
                  <TouchableOpacity
                    accessibilityRole="button"
                    className="flex-1 bg-surface border border-border py-3 px-2 rounded-2xl items-center"
                    onPress={() => {
                      setIsLeavingAfterSubmit(true)
                      router.replace(`/toeic/attempt/${resultAttemptId}` as never)
                    }}
                    activeOpacity={0.85}
                  >
                    <Text className="text-[11px] font-extrabold text-textPrimary text-center">{t('toeicExam.viewResultDetails')}</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
              <TouchableOpacity
                className="bg-primary py-3.5 rounded-2xl items-center shadow-sm"
                onPress={() => {
                  setIsLeavingAfterSubmit(true)
                  router.back()
                }}
                activeOpacity={0.85}
              >
                <Text className="text-xs font-extrabold text-primaryForeground">{t('toeicExam.finishExam')}</Text>
              </TouchableOpacity>
            </ScrollView></SafeAreaView>
          </Modal>
        )
      })()}

      <Modal visible={isSubmitting && !examResult} transparent animationType="fade" statusBarTranslucent>
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 23, 42, 0.58)',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <View className="w-full max-w-[340px] rounded-3xl border border-border bg-surface p-6 items-center gap-4 shadow-lg">
            <View className="w-14 h-14 rounded-2xl bg-primarySoft border border-primary/25 items-center justify-center">
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
            <View className="items-center gap-1.5">
              <Text className="text-base font-black text-textPrimary text-center">
                {vi ? 'Đang nộp bài và chấm điểm AI' : 'Submitting & Grading with AI'}
              </Text>
              <Text className="text-xs text-textSecondary text-center leading-5">
                {vi
                  ? 'Hệ thống đang nộp bài và chấm điểm AI (Speaking/Writing có thể mất 15–45 giây). Kết quả sẽ tự hiển thị nếu bạn ở lại, hoặc bạn có thể quay về tiếp tục học khi chấm nền.'
                  : 'Submitting your exam and running AI evaluation (Speaking/Writing may take 15–45 seconds). Results will appear here if you wait, or you can return and keep studying while grading runs in the background.'}
              </Text>
            </View>
            {showBackgroundExitOption ? (
              <TouchableOpacity
                accessibilityRole="button"
                activeOpacity={0.85}
                onPress={handleBackgroundExitWhileGrading}
                className="w-full rounded-2xl border border-primary/35 bg-primarySoft px-4 py-3 items-center"
              >
                <Text className="text-xs font-extrabold text-primary text-center">
                  {vi
                    ? 'Quay về & tiếp tục học khi chấm nền'
                    : 'Back & continue while grading in background'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </Modal>

      {showUpgradeModal && upgradeData && (
        <UserScoreUpgradeModal
          visible={showUpgradeModal}
          onClose={() => setShowUpgradeModal(false)}
          variant={isPlacementView ? 'placement' : 'record'}
          examTitle={exam?.title || t('toeic.toeicTestTitle')}
          currentScores={currentPlacementScores(user, upgradeData.is4Skills ? '4SKILLS' : '2SKILLS')}
          newScores={{
            total: upgradeData.newLrTotal,
            listening: upgradeData.newListening,
            reading: upgradeData.newReading,
            speaking: upgradeData.is4Skills ? upgradeData.newSpeaking : undefined,
            writing: upgradeData.is4Skills ? upgradeData.newWriting : undefined,
            skillsType: upgradeData.is4Skills ? '4SKILLS' : '2SKILLS',
          }}
          currentTargetScore={Math.min(990, Number(user?.target_toeic_score) || 0) || undefined}
          onConfirm={handleConfirmUpgrade}
        />
      )}
    </View>
  )
}
