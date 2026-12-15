import AsyncStorage from '@react-native-async-storage/async-storage'
import { randomUUID } from 'expo-crypto'
import { useCourseAssessmentExit } from '@/features/courses/hooks/use.course.assessment.exit'
import { useAssessmentCountdown } from '@/features/courses/hooks/use.assessment.countdown'
import {
  areRequiredAssessmentSkillsGraded,
  assessmentQuestions,
  assessmentAnswers,
  countSkillTaskSubmissions,
  missingRequiredAssessmentSkills,
  requiredAssessmentSkills,
  sharedAssessmentAudio,
  skillLabel,
} from '@/features/courses/lib/assessment.lifecycle'
import { courseEffectivePrice } from '@/features/courses/lib/course.display'
import { courseKeys } from '@/features/courses/keys/course.keys'
import { resolveMediaUrl } from '@/lib/media.utils'
import { refreshAfterActivity } from '@/features/progress/utils/refresh.after.activity'
// Màn hình thi tốt nghiệp, kiểm tra vượt cấp và làm bài Post-mini Test cuối chương kèm trợ lý AI giải thích lỗi sai
import {
  CourseSkillAssessment,
  type CourseSkillSubmitHandle,
} from '@/features/courses/components/course.skill.assessment'
import {
  CourseStageIntroCard,
  CourseStageStepper,
  type CourseExamStageItem,
  type CourseExamStageKey,
} from '@/features/courses/components/course.stage.stepper'
import type { CourseSkillSubmission, CourseAssessmentSession, CourseSkillProfile } from '@/features/courses/services/course.service'
import { useState, useEffect, useLayoutEffect, useRef, type ComponentRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  AppState,
  KeyboardAvoidingView,
  Platform,
} from 'react-native'
import { useLocalSearchParams, useRouter, usePreventRemove } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Lock,
  Send,
  Clock,
} from 'lucide-react-native'
import {
  useCourseDetailQuery,
  useCourseEnrollmentStatusQuery,
  useUserEnrollments,
} from '@/features/courses/hooks/use.courses.query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { courseService } from '@/features/courses/services/course.service'
import { useTheme } from '@/contexts/theme.context'
import { ExamRoomHeader } from '@/components/exam/exam.room.header'
import { ExamAudioBar } from '@/components/exam/exam.audio.bar'
import { ExamQuestionCard } from '@/components/exam/exam.question.card'
import { ExamBottomDock } from '@/components/exam/exam.bottom.dock'
import { useExamKeyboard } from '@/components/exam/use.exam.keyboard'
import { ExamPaletteSheet } from '@/components/exam/exam.palette.sheet'
import { showToast, showConfirm } from '@/components/ui/feedback/feedback.service'
import { getListeningMaskMode } from '@/lib/listening.mask'
import { progressKeys } from '@/features/progress/keys/progress.keys'

interface QuestionItem {
  id: string
  questionNumber: number
  questionText: string
  options: Array<{ key: string; text: string }>
  correctAnswer?: string
  explanation?: string
  category?: string
  partNumber?: number | string
  skillType?: string
  imageUrl?: string
  audioUrl?: string
}

type CourseSkillProfileWithTimers = CourseSkillProfile & {
  prep_time_seconds?: number
  response_time_seconds?: number
}

export default function CourseExamScreen() {
  const { t, i18n } = useTranslation()
  const { colors } = useTheme()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const router = useRouter()
  const queryClient = useQueryClient()
  const [isLeavingAfterSubmit, setIsLeavingAfterSubmit] = useState(false)
  const params = useLocalSearchParams<{ courseId: string; moduleId?: string; type?: string; retry?: string }>()
  const courseId = params.courseId || ''
  const moduleId = params.moduleId || ''
  const examType = params.type || 'final-test'
  const isRetryParam = params.retry === 'true'
  const isExerciseMode = examType === 'exercise'

  const { data: course, isLoading } = useCourseDetailQuery(courseId)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const { isEnrolled: checkIsEnrolledByList } = useUserEnrollments(isAuthenticated)
  const isEnrolledInList = checkIsEnrolledByList(courseId) || (course?.slug ? checkIsEnrolledByList(course.slug) : false)
  const { data: enrollmentStatusRes, isLoading: isEnrollmentLoading } = useCourseEnrollmentStatusQuery(
    courseId,
    isAuthenticated && !isEnrolledInList
  )
  const isEnrolled = isEnrolledInList || Boolean(enrollmentStatusRes?.is_enrolled)
  const isFree = courseEffectivePrice(course || {}).isFree
  const hasAccess = isEnrolled
  const [isEnrollingFree, setIsEnrollingFree] = useState(false)

  const [currentIndex, setCurrentIndex] = useState(0)
  const [navDirection, setNavDirection] = useState<'next' | 'prev'>('next')
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<number, boolean>>({})
  const [deadline, setDeadline] = useState<string | null>(null)
  const [serverClockOffsetMs, setServerClockOffsetMs] = useState(0)
  const clientAttemptKeyRef = useRef<string | null>(null)
  const [sessionQuestions, setSessionQuestions] = useState<QuestionItem[]>([])
  const [passingScore, setPassingScore] = useState<number | null>(null)
  const [skillProfiles, setSkillProfiles] = useState<{ speaking?: CourseSkillProfile; writing?: CourseSkillProfile }>({})
  const [syncError, setSyncError] = useState('')
  const [sessionError, setSessionError] = useState('')
  const [initVersion, setInitVersion] = useState(0)
  const submittingRef = useRef(false)
  const submitRef = useRef<(options?: { silent?: boolean; timeout?: boolean }) => Promise<boolean>>(async () => false)
  const syncQueue = useRef<Promise<unknown>>(Promise.resolve())
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isPaletteVisible, setIsPaletteVisible] = useState(false)
  const [examResult, setExamResult] = useState<{
    score: number
    passed: boolean
    correctCount: number
    totalQuestions: number
  } | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [exerciseReady, setExerciseReady] = useState(false)
  const [awaitingGrading, setAwaitingGrading] = useState(false)
  const [submittedAt, setSubmittedAt] = useState<string | null>(null)
  const [skillSubmissions, setSkillSubmissions] = useState<CourseSkillSubmission[]>([])
  const [skillPrompts, setSkillPrompts] = useState<{ speaking?: string; writing?: string }>({})
  const [skillScores, setSkillScores] = useState<Record<string, number>>({})
  const [missingSkills, setMissingSkills] = useState<string[]>([])
  const [activeStageIndex, setActiveStageIndex] = useState(0)
  const [showStageIntro, setShowStageIntro] = useState(false)
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView> | null>(null)
  const [skillTasks, setSkillTasks] = useState<{ speaking: CourseSkillProfile[]; writing: CourseSkillProfile[] }>({
    speaking: [],
    writing: [],
  })
  const [activeSkillTask, setActiveSkillTask] = useState<{ SPEAKING: number; WRITING: number }>({ SPEAKING: 0, WRITING: 0 })
  const [skillDraftReadyState, setSkillDraftReadyState] = useState<{
    sessionId: string | null
    SPEAKING: Record<number, boolean>
    WRITING: Record<number, boolean>
  }>({ sessionId: null, SPEAKING: {}, WRITING: {} })
  const skillDraftReady =
    skillDraftReadyState.sessionId === sessionId
      ? skillDraftReadyState
      : { SPEAKING: {} as Record<number, boolean>, WRITING: {} as Record<number, boolean> }
  const setTaskDraftReady = (skill: 'SPEAKING' | 'WRITING', taskIndex: number, ready: boolean) => {
    setSkillDraftReadyState((prev) => {
      const base = prev.sessionId === sessionId ? prev : { sessionId, SPEAKING: {}, WRITING: {} }
      if (Boolean(base[skill][taskIndex]) === ready) return base
      return { ...base, [skill]: { ...base[skill], [taskIndex]: ready } }
    })
  }
  const skillTaskCounts = {
    speaking: Math.max(1, skillTasks.speaking.length),
    writing: Math.max(1, skillTasks.writing.length),
  }
  const getTaskIndexAt = (skill: 'SPEAKING' | 'WRITING', index: number) => {
    const list = skill === 'SPEAKING' ? skillTasks.speaking : skillTasks.writing
    return Number(list[index]?.task_index ?? index)
  }
  const isTaskReady = (skill: 'SPEAKING' | 'WRITING', index: number) => {
    const taskIndex = getTaskIndexAt(skill, index)
    return Boolean(findTaskSubmission(skillSubmissions, skill, taskIndex) || skillDraftReady[skill][taskIndex])
  }
  const skillHandleRefs = useRef<Record<string, { current: CourseSkillSubmitHandle | null }>>({})
  const skillHandleRef = (skill: 'SPEAKING' | 'WRITING', index: number) => {
    const refKey = `${skill}:${index}`
    if (!skillHandleRefs.current[refKey]) skillHandleRefs.current[refKey] = { current: null }
    return skillHandleRefs.current[refKey]
  }
  const findTaskSubmission = (list: CourseSkillSubmission[], skill: string, index: number) =>
    list.find((item) => item.skill === skill && Number(item.task_index || 0) === index)
  const upsertSkillSubmission = (result: CourseSkillSubmission) =>
    setSkillSubmissions((previous) => [
      ...previous.filter(
        (item) =>
          !(item.skill === result.skill && Number(item.task_index || 0) === Number(result.task_index || 0)),
      ),
      result,
    ])
  const writingStageKeys: CourseExamStageKey[] = ['MCQ']
  if (!isExerciseMode && sessionId && skillPrompts.speaking?.trim()) writingStageKeys.push('SPEAKING')
  if (!isExerciseMode && sessionId && skillPrompts.writing?.trim()) writingStageKeys.push('WRITING')
  const isWritingStageActive = Boolean(
    !isExerciseMode &&
      sessionId &&
      skillPrompts.writing?.trim() &&
      !awaitingGrading &&
      !showStageIntro &&
      writingStageKeys[Math.min(activeStageIndex, writingStageKeys.length - 1)] === 'WRITING',
  )
  const { keyboardVisible, scrollWritingIntoView, dismissKeyboard } = useExamKeyboard({
    scrollRef: scrollViewRef,
    isWritingActive: isWritingStageActive,
  })
  const timerWarnedRef = useRef<{ deadline: string | null; fiveMin: boolean; oneMin: boolean }>({
    deadline: null,
    fiveMin: false,
    oneMin: false,
  })
  const timeLeft = useAssessmentCountdown(
    deadline,
    Boolean(sessionId) && !examResult && !awaitingGrading && !isSubmitting && !isExerciseMode,
    () => { void submitRef.current({ timeout: true }) },
    submittedAt,
    serverClockOffsetMs,
  )
  const isTimerReady = Boolean(deadline && sessionId && !isExerciseMode)
  const owner = useAuthStore(state => state.user?.user_id || state.user?.id)

  useEffect(() => {
    scrollViewRef.current?.scrollTo({ y: 0, animated: false })
  }, [activeStageIndex, showStageIntro])

  // Real-exam 1-time countdown warnings at 5 minutes and 1 minute remaining.
  useEffect(() => {
    if (!isTimerReady || examResult || awaitingGrading || isSubmitting) return
    if (timerWarnedRef.current.deadline !== deadline) {
      timerWarnedRef.current = { deadline, fiveMin: false, oneMin: false }
    }
    if (timeLeft <= 0) return
    if (timeLeft <= 60 && !timerWarnedRef.current.oneMin) {
      timerWarnedRef.current.oneMin = true
      timerWarnedRef.current.fiveMin = true
      showToast({
        type: 'error',
        title: isVi ? 'Còn 1 phút!' : '1 minute left!',
        message: isVi
          ? 'Chỉ còn dưới 1 phút. Hệ thống sẽ tự động nộp bài khi hết giờ.'
          : 'Less than 1 minute remaining. The exam will auto-submit when time expires.',
        durationMs: 4500,
      })
    } else if (timeLeft <= 300 && !timerWarnedRef.current.fiveMin) {
      timerWarnedRef.current.fiveMin = true
      showToast({
        type: 'warning',
        title: isVi ? 'Còn 5 phút!' : '5 minutes left!',
        message: isVi
          ? 'Bạn còn 5 phút làm bài. Hãy rà soát và hoàn tất các phần thi còn lại.'
          : '5 minutes remaining. Please review and complete remaining sections.',
        durationMs: 4000,
      })
    }
  }, [timeLeft, deadline, isTimerReady, examResult, awaitingGrading, isSubmitting, isVi])

  const applySession = (session: CourseAssessmentSession, persistedStageIndex = 0) => {
    if (!session.questions?.length) throw new Error(t('courseExam.openSessionError'))
    if (
      !isExerciseMode &&
      (!session.session_id || !session.expires_at || !Number.isFinite(Date.parse(session.expires_at)))
    ) {
      throw new Error(t('courseExam.openSessionError'))
    }
    const nextPrompts = {
      speaking: session.skill_profiles?.speaking?.task_prompt,
      writing: session.skill_profiles?.writing?.task_prompt,
    }
    const nextSubs = session.skill_submissions || []
    const nextTasks = {
      speaking: session.skill_tasks?.speaking?.length
        ? session.skill_tasks.speaking
        : session.skill_profiles?.speaking
          ? [session.skill_profiles.speaking]
          : [],
      writing: session.skill_tasks?.writing?.length
        ? session.skill_tasks.writing
        : session.skill_profiles?.writing
          ? [session.skill_profiles.writing]
          : [],
    }
    const firstOpenTask = (skill: 'SPEAKING' | 'WRITING', tasks: CourseSkillProfile[]) => {
      const index = tasks.findIndex((_, i) => !findTaskSubmission(nextSubs, skill, i))
      return index < 0 ? 0 : index
    }
    const nextHasSpeaking = Boolean(nextPrompts.speaking?.trim())
    const nextHasWriting = Boolean(nextPrompts.writing?.trim())
    const nextStages: CourseExamStageKey[] = ['MCQ']
    if (nextHasSpeaking) nextStages.push('SPEAKING')
    if (nextHasWriting) nextStages.push('WRITING')

    const hasSubmittedSpeaking =
      countSkillTaskSubmissions(nextSubs, 'SPEAKING') >= Math.max(1, nextTasks.speaking.length)
    const hasSubmittedWriting =
      countSkillTaskSubmissions(nextSubs, 'WRITING') >= Math.max(1, nextTasks.writing.length)
    const allPresentSkillsSubmitted =
      (nextHasSpeaking || nextHasWriting) &&
      (!nextHasSpeaking || hasSubmittedSpeaking) &&
      (!nextHasWriting || hasSubmittedWriting)

    let inferredStageIndex = 0
    if (session.status !== 'IN_PROGRESS') {
      inferredStageIndex = nextStages.length - 1
    } else if (nextHasSpeaking && hasSubmittedSpeaking && nextHasWriting && !hasSubmittedWriting) {
      inferredStageIndex = nextStages.indexOf('WRITING')
    } else if (allPresentSkillsSubmitted) {
      inferredStageIndex = nextStages.length - 1
    } else {
      inferredStageIndex = 0
    }

    const safePersistedIndex =
      Number.isFinite(persistedStageIndex) && persistedStageIndex > 0 ? persistedStageIndex : 0
    const resumeStageIndex = Math.max(
      0,
      Math.min(nextStages.length - 1, Math.max(safePersistedIndex, inferredStageIndex)),
    )

    setSessionId(session.session_id)
    setSessionQuestions(assessmentQuestions(session.questions))
    setDeadline(session.expires_at)
    if (session.server_now && Number.isFinite(Date.parse(session.server_now))) {
      setServerClockOffsetMs(Date.parse(session.server_now) - Date.now())
    }
    setSubmittedAt(session.status === 'IN_PROGRESS' ? null : session.submitted_at || session.expires_at)
    setPassingScore(session.passing_score)
    setSkillProfiles(session.skill_profiles || {})
    setAwaitingGrading(session.status !== 'IN_PROGRESS')
    setSkillSubmissions(nextSubs)
    setSkillPrompts(nextPrompts)
    setSkillTasks(nextTasks)
    setActiveSkillTask({
      SPEAKING: firstOpenTask('SPEAKING', nextTasks.speaking),
      WRITING: firstOpenTask('WRITING', nextTasks.writing),
    })
    setMissingSkills([])
    setActiveStageIndex(resumeStageIndex)
    setShowStageIntro(
      session.status === 'IN_PROGRESS' &&
        nextStages[resumeStageIndex] === 'SPEAKING' &&
        !hasSubmittedSpeaking,
    )
    if (session.status !== 'IN_PROGRESS' && session.session_id) {
      setIsLeavingAfterSubmit(true)
      router.replace({
        pathname: '/exam-history/[attemptId]',
        params: {
          attemptId: session.session_id,
          sourceType: 'COURSE',
          testType: examType,
          courseId,
          moduleId: examType === 'final-test' ? '' : moduleId,
          score: t('examHistory.pendingGrading'),
          total: String(session.questions.length),
          submittedAt: session.submitted_at || new Date().toISOString(),
        },
      })
    }
  }

  useEffect(() => {
    if (!isExerciseMode || isLoading || !hasAccess) return
    const modules = course?.modules || course?.chapters || course?.curriculum || []
    const targetModule = moduleId
      ? modules.find((m) => (m._id || m.id) === moduleId)
      : undefined
    const rawRows: Array<Record<string, unknown>> = []
    if (targetModule) {
      if (Array.isArray(targetModule.post_mini_questions)) {
        rawRows.push(...targetModule.post_mini_questions)
      }
      if (rawRows.length === 0 && Array.isArray(targetModule.challenge_questions)) {
        rawRows.push(...targetModule.challenge_questions)
      }
    } else if (Array.isArray(course?.final_test_questions)) {
      rawRows.push(...course.final_test_questions)
    }
    setSessionQuestions(assessmentQuestions(rawRows))
    setPassingScore(
      targetModule?.post_mini_passing_score ??
        targetModule?.challenge_passing_score ??
        course?.final_test_passing_score ??
        70,
    )
    setExerciseReady(true)
  }, [isExerciseMode, isLoading, hasAccess, course, moduleId])

  const isKickedOut = useAuthStore((s) => s.isKickedOut)
  const kickedOutSubmittedRef = useRef(false)
  useEffect(() => {
    if (isKickedOut && !kickedOutSubmittedRef.current && !examResult && !submittingRef.current) {
      kickedOutSubmittedRef.current = true
      void submitRef.current({ silent: true })
    }
  }, [isKickedOut, examResult])

  useEffect(() => {
    if (isLoading || !hasAccess || !isAuthenticated || isExerciseMode) return
    let active = true
    if (!clientAttemptKeyRef.current) clientAttemptKeyRef.current = randomUUID()
    courseService.startCourseAssessment(courseId, moduleId, examType, isRetryParam, clientAttemptKeyRef.current).then(async session => {
      if (!active) return
      const restored: Record<number, string> = {}
      for (const answer of session.interim_answers || []) if (typeof answer.question_index === 'number' && typeof answer.selected_index === 'number' && answer.selected_index >= 0) restored[answer.question_index + 1] = assessmentQuestions(session.questions)[answer.question_index]?.options[answer.selected_index]?.key || ''
      const [local, persistedStageRaw] = await Promise.all([
        AsyncStorage.getItem(`course-draft:${owner}:${session.session_id}`).catch(() => null),
        AsyncStorage.getItem(`course-stage:${owner}:${session.session_id}`).catch(() => null),
      ])
      if (!active) return
      if (local && session.status === 'IN_PROGRESS') { try { Object.assign(restored, JSON.parse(local)) } catch { /* Keep server answers. */ } }
      const parsedStage = persistedStageRaw !== null ? Number.parseInt(persistedStageRaw, 10) : 0
      const persistedStageIndex = Number.isFinite(parsedStage) && parsedStage > 0 ? parsedStage : 0
      applySession(session, persistedStageIndex)
      setAnswers(restored)
    }).catch(error => { if (active) setSessionError(error instanceof Error ? error.message : t('courseExam.openSessionError')) })
    return () => { active = false }
  }, [courseId, moduleId, examType, hasAccess, isLoading, isAuthenticated, initVersion])

  // Mã lượt thi vừa nộp (trùng session_id) để mở trang xem lại bài làm
  const [reviewAttemptId, setReviewAttemptId] = useState<string | null>(null)
  // Bài luyện tập không lưu lượt thi: nộp xong báo điểm rồi quay lại khóa học
  const [leaveAfterResult, setLeaveAfterResult] = useState(false)

  const {
    playUrl,
    pause: pauseAudio,
    stop,
    activeUrl: activeAudioUrl,
    status: audioStatus,
    isPlaying: isAudioPlaying,
  } = useImperativeAudioPlayer()

  const handleToggleQuestionAudio = (url?: string) => {
    if (!url) return
    if (isAudioPlaying && activeAudioUrl === url) {
      pauseAudio()
      return
    }
    void playUrl(url, undefined, undefined, { resumeIfLoaded: true })
  }

  const handleToggleFlag = (qNum: number) => {
    setFlaggedQuestions((prev) => ({
      ...prev,
      [qNum]: !prev[qNum],
    }))
  }

  const handlePrevQuestion = () => {
    if (currentIndex > 0) {
      setNavDirection('prev')
      setCurrentIndex((prev) => prev - 1)
    }
  }

  const handleNextQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setNavDirection('next')
      setCurrentIndex((prev) => prev + 1)
    }
  }

  const handleJumpToQuestion = (index: number) => {
    setNavDirection(index >= currentIndex ? 'next' : 'prev')
    setCurrentIndex(index)
    setIsPaletteVisible(false)
  }

  const questions = sessionQuestions

  const currentQuestion = questions[currentIndex]
  const activeModule = (course?.modules || course?.chapters || course?.curriculum || []).find((m) => (m._id || m.id) === moduleId)
  const sharedAudio = sharedAssessmentAudio(
    examType,
    course as unknown as Record<string, unknown> | undefined,
    activeModule as unknown as Record<string, unknown> | undefined,
  )
  const isReadingQuestion = currentQuestion?.skillType?.toUpperCase() === 'READING'
  const questionAudio =
    resolveMediaUrl(currentQuestion?.audioUrl || (isReadingQuestion ? undefined : sharedAudio)) || undefined
  const questionImage = resolveMediaUrl(currentQuestion?.imageUrl) || undefined
  const isAudioForCurrentQuestion = Boolean(questionAudio && activeAudioUrl === questionAudio)

  const prevQuestionAudioRef = useRef<string | undefined>(undefined)
  useEffect(() => {
    if (prevQuestionAudioRef.current && prevQuestionAudioRef.current !== questionAudio) {
      stop()
    }
    prevQuestionAudioRef.current = questionAudio
  }, [questionAudio, stop])

  const handleSelectAnswer = (key: string) => {
    if (!currentQuestion || awaitingGrading || isSubmitting || (isTimerReady && timeLeft <= 0)) return
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.questionNumber]: key,
    }))
  }

  const flushDraft = () => {
    if (!sessionId || awaitingGrading || examResult) return Promise.resolve()
    const payload = assessmentAnswers(questions, answers)
    syncQueue.current = syncQueue.current.catch(() => {}).then(async () => {
      await AsyncStorage.setItem(`course-draft:${owner}:${sessionId}`, JSON.stringify(answers))
      await courseService.syncCourseAssessment(sessionId, payload)
      setSyncError('')
    }).catch(error => { setSyncError(error instanceof Error ? error.message : String(error)) })
    return syncQueue.current
  }
  const flushRef = useRef(flushDraft)
  useLayoutEffect(() => { flushRef.current = flushDraft })
  useEffect(() => {
    if (!sessionId || awaitingGrading || examResult) return
    void AsyncStorage.setItem(`course-draft:${owner}:${sessionId}`, JSON.stringify(answers)).catch(error => setSyncError(String(error)))
    const timer = setTimeout(() => void flushRef.current(), 400)
    return () => clearTimeout(timer)
  }, [answers, sessionId, awaitingGrading, examResult, owner])
  useEffect(() => {
    const app = AppState.addEventListener('change', status => { if (status !== 'active') void flushRef.current() })
    return () => { app.remove(); void flushRef.current() }
  }, [])

  const restartAssessment = async () => {
    const resetLocalUiState = () => {
      setExamResult(null)
      setAnswers({})
      setCurrentIndex(0)
      setFlaggedQuestions({})
      setSkillScores({})
      setMissingSkills([])
      setReviewAttemptId(null)
      setLeaveAfterResult(false)
      setActiveStageIndex(0)
      setShowStageIntro(false)
    }
    if (isExerciseMode) {
      resetLocalUiState()
      return
    }
    const previousSessionId = sessionId
    setIsSubmitting(true)
    try {
      clientAttemptKeyRef.current = randomUUID()
      const session = await courseService.startCourseAssessment(courseId, moduleId, examType, true, clientAttemptKeyRef.current)
      if (previousSessionId) {
        await Promise.all([
          AsyncStorage.removeItem(`course-draft:${owner}:${previousSessionId}`).catch(() => {}),
          AsyncStorage.removeItem(`course-stage:${owner}:${previousSessionId}`).catch(() => {}),
        ])
      }
      await AsyncStorage.removeItem(`course-stage:${owner}:${session.session_id}`).catch(() => {})
      applySession(session, 0)
      resetLocalUiState()
    } catch (error) { showToast({ type: 'error', message: error instanceof Error ? error.message : t('courseExam.openNewAttemptError') }) }
    finally { setIsSubmitting(false) }
  }

  const handleSubmit = async (options?: { silent?: boolean; timeout?: boolean }): Promise<boolean> => {
    if (questions.length === 0 || !hasAccess || submittingRef.current) return false
    if (isExerciseMode) {
      submittingRef.current = true
      setIsSubmitting(true)
      try {
        let correctCount = 0
        questions.forEach((q, idx) => {
          const picked = (answers[idx + 1] || '').toUpperCase()
          const expected = String(q.correctAnswer || 'A').toUpperCase()
          if (picked && picked === expected) correctCount += 1
        })
        const score = Math.round((correctCount / Math.max(1, questions.length)) * 100)
        if (!options?.silent) setLeaveAfterResult(true)
        setExamResult({
          score,
          passed: score >= (passingScore ?? 70),
          correctCount,
          totalQuestions: questions.length,
        })
        return true
      } finally {
        submittingRef.current = false
        setIsSubmitting(false)
      }
    }
    if (!sessionId) return false
    submittingRef.current = true
    setIsSubmitting(true)
    try {
      let effectiveSkillSubmissions = skillSubmissions
      if (!awaitingGrading) {
        // Nộp 1 lần toàn bộ đáp án Speaking & Writing đã chuẩn bị trước khi nộp kết quả tổng (cả nộp tay, hết giờ và thoát màn hình).
        const pendingBeforeSubmit = missingRequiredAssessmentSkills(skillPrompts, effectiveSkillSubmissions, skillTaskCounts)
        const batchTasks: Array<{ skill: 'SPEAKING' | 'WRITING'; taskIndex: number; handle: CourseSkillSubmitHandle }> = []
        for (const skill of pendingBeforeSubmit) {
          const count = skill === 'SPEAKING' ? skillTaskCounts.speaking : skillTaskCounts.writing
          for (let index = 0; index < count; index += 1) {
            const taskIndex = getTaskIndexAt(skill, index)
            if (findTaskSubmission(effectiveSkillSubmissions, skill, taskIndex)) continue
            const handle = skillHandleRef(skill, taskIndex).current
            if (!handle?.hasDraft()) continue
            batchTasks.push({ skill, taskIndex, handle })
          }
        }
        if (batchTasks.length > 0) {
          const results = await Promise.all(
            batchTasks.map(async ({ skill, taskIndex, handle }) => ({
              skill,
              taskIndex,
              submittedSkill: await handle.submit({ silent: true }),
            })),
          )
          let anyFailed = false
          let firstError: string | null = null
          for (const { skill, taskIndex, submittedSkill } of results) {
            if (submittedSkill) {
              effectiveSkillSubmissions = [
                ...effectiveSkillSubmissions.filter(
                  (item) => !(item.skill === skill && Number(item.task_index || 0) === taskIndex),
                ),
                { ...submittedSkill, task_index: submittedSkill.task_index ?? taskIndex },
              ]
            } else {
              anyFailed = true
              if (!firstError) {
                firstError = skillHandleRef(skill, taskIndex).current?.getLastError?.() || null
              }
            }
          }
          if (anyFailed && !options?.silent && !options?.timeout) {
            showToast({
              type: 'error',
              message:
                firstError ||
                (isVi
                  ? 'Không thể gửi một số bài Speaking/Writing. Vui lòng kiểm tra kết nối và bấm Nộp bài lại.'
                  : 'Failed to submit some Speaking/Writing answers. Please check your connection and try again.'),
            })
            return false
          }
        }
      }
      const missingForSubmit = missingRequiredAssessmentSkills(skillPrompts, effectiveSkillSubmissions, skillTaskCounts)
      if (!options?.silent && !options?.timeout && (!isTimerReady || timeLeft > 0) && !awaitingGrading && missingForSubmit.length > 0) {
        const missingNames = missingForSubmit.map((s) => skillLabel(s, isVi)).join(', ')
        showToast({
          type: 'info',
          message: isVi
            ? `Hãy hoàn thành phần ${missingNames} theo đúng thứ tự trước khi nộp bài kiểm tra.`
            : `Please complete ${missingNames} in sequence before submitting the exam.`,
        })
        return false
      }
      await syncQueue.current.catch(() => {})
      const payload = { session_id: sessionId, answers: assessmentAnswers(questions, answers) }
      const result = examType === 'challenge' && moduleId ? await courseService.submitModuleChallenge(courseId, moduleId, payload) : examType === 'post-mini' && moduleId ? await courseService.submitModulePostMini(courseId, moduleId, payload) : await courseService.submitCourseFinalTest(courseId, payload)
      void queryClient.invalidateQueries({ queryKey: progressKeys.testAttempts() })
      void queryClient.invalidateQueries({ queryKey: progressKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
      setSkillScores(result.skill_scores || {})
      setMissingSkills(Array.isArray(result.missing_skills) ? result.missing_skills : [])
      if (typeof result.passing_score === 'number') setPassingScore(result.passing_score)
      refreshAfterActivity(queryClient)
      if (result.assessment_status === 'AWAITING_GRADING') {
        const submittedTimestamp = result.submitted_at || new Date().toISOString()
        setSubmittedAt(submittedTimestamp)
        setShowStageIntro(false)
        setAwaitingGrading(true)
        await Promise.all([
          AsyncStorage.removeItem(`course-draft:${owner}:${sessionId}`).catch(() => {}),
          AsyncStorage.removeItem(`course-stage:${owner}:${sessionId}`).catch(() => {}),
        ])
        showToast({ type: 'info', message: result.message })
        if (!options?.silent && sessionId) {
          setIsLeavingAfterSubmit(true)
          router.replace({
            pathname: '/exam-history/[attemptId]',
            params: {
              attemptId: sessionId,
              sourceType: 'COURSE',
              testType: examType,
              courseId,
              moduleId: examType === 'final-test' ? '' : moduleId,
              score: t('examHistory.pendingGrading'),
              total: String(questions.length),
              submittedAt: submittedTimestamp,
            },
          })
        }
        return true
      }
      const score = 'final_test_score' in result ? result.final_test_score : 'score' in result ? result.score : undefined
      if (typeof score !== 'number') throw new Error(t('courseExam.invalidServerResult'))
      setAwaitingGrading(false)
      setMissingSkills([])
      if (!options?.silent) setReviewAttemptId(sessionId)
      setExamResult({ score, passed: !!result.is_passed, correctCount: result.correct_count || 0, totalQuestions: result.total_questions ?? questions.length })
      await Promise.all([
        AsyncStorage.removeItem(`course-draft:${owner}:${sessionId}`).catch(() => {}),
        AsyncStorage.removeItem(`course-stage:${owner}:${sessionId}`).catch(() => {}),
      ])
      return true
    } catch (error) {
      showToast({ type: 'error', message: error instanceof Error ? error.message : t('courseExam.saveResultError') })
      return false
    } finally { submittingRef.current = false; setIsSubmitting(false) }
  }
  useLayoutEffect(() => { submitRef.current = handleSubmit })

  useCourseAssessmentExit({
    sessionId,
    active: Boolean(sessionId) && !isExerciseMode && !examResult && !awaitingGrading && !isSubmitting,
    answers: assessmentAnswers(questions, answers),
    submitInBackground: () => submitRef.current({ silent: true }),
  })

  useEffect(() => {
    if (!awaitingGrading || examResult || !sessionId) return
    if (areRequiredAssessmentSkillsGraded(skillPrompts, skillSubmissions, skillTaskCounts)) {
      void submitRef.current({ timeout: true })
    }
  }, [awaitingGrading, examResult, sessionId, skillPrompts, skillSubmissions, skillTaskCounts.speaking, skillTaskCounts.writing])

  // Nộp bài xong: mở trang xem lại bài làm (có nút Giải thích AI từng câu); bài luyện tập không lưu lượt thi nên báo điểm rồi quay lại
  useEffect(() => {
    if (!examResult) return
    if (reviewAttemptId) {
      router.replace({
        pathname: '/exam-history/[attemptId]',
        params: {
          attemptId: reviewAttemptId,
          sourceType: 'COURSE',
          testType: examType,
          courseId,
          moduleId: examType === 'final-test' ? '' : moduleId,
          score: `${examResult.score}%`,
          scoreVal: String(examResult.score),
          correct: String(examResult.correctCount),
          total: String(examResult.totalQuestions),
          isPassed: String(examResult.passed),
          submittedAt: new Date().toISOString(),
        },
      })
      return
    }
    if (!leaveAfterResult) return
    showToast({
      type: examResult.passed ? 'success' : 'info',
      message: isVi
        ? `Đã nộp bài: ${examResult.correctCount}/${examResult.totalQuestions} câu đúng (${examResult.score}%).`
        : `Submitted: ${examResult.correctCount}/${examResult.totalQuestions} correct (${examResult.score}%).`,
    })
    router.back()
  }, [examResult, reviewAttemptId, leaveAfterResult, examType, courseId, moduleId, isVi, router])

  const shouldPreventRemove = !examResult && !awaitingGrading && !isLeavingAfterSubmit
  usePreventRemove(shouldPreventRemove, ({ repeat }) => {
    const currentAnsweredCount = Object.keys(answers).length
    const canAutoSubmitOnExit = !isExerciseMode && Boolean(sessionId) && !awaitingGrading
    showConfirm({
      title: t('toeicExam.leaveExamTitle'),
      message: canAutoSubmitOnExit
        ? isVi
          ? `Bạn đã trả lời ${currentAnsweredCount}/${questions.length} câu. Nếu thoát ngay bây giờ, hệ thống sẽ tự động nộp bài và lưu kết quả vào Lịch sử bài kiểm tra.`
          : `You have answered ${currentAnsweredCount}/${questions.length} questions. Leaving now will automatically submit and save your result to Exam History.`
        : t('toeicExam.leaveExamMsg'),
      confirmText: canAutoSubmitOnExit
        ? isVi
          ? 'Nộp bài & Thoát'
          : 'Submit & Leave'
        : t('toeicExam.leaveExamConfirm'),
      cancelText: t('toeicExam.continueExam'),
      variant: canAutoSubmitOnExit ? 'primary' : 'destructive',
      onConfirm: async () => {
        if (canAutoSubmitOnExit) {
          const saved = await submitRef.current({ silent: true })
          if (!saved) return
        }
        setIsLeavingAfterSubmit(true)
        repeat()
      },
    })
  })

  const formatTimer = (secs: number) => {
    const safe = Number.isFinite(secs) && secs > 0 ? Math.floor(secs) : 0
    const h = Math.floor(safe / 3600)
    const m = Math.floor((safe % 3600) / 60)
    const s = safe % 60
    if (h > 0) {
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  if (
    isLoading ||
    isEnrollmentLoading ||
    (isExerciseMode
      ? hasAccess && !exerciseReady
      : !sessionId && !sessionError && hasAccess)
  ) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center">
        <View className="w-14 h-14 rounded-2xl bg-surface items-center justify-center border border-border/80 shadow-sm mb-3">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
        <Text className="text-xs text-textSecondary font-semibold">{t('courseExam.preparingExam')}</Text>
      </SafeAreaView>
    )
  }

  if (course && !hasAccess) {
    const handleEnrollFreeAndStart = async () => {
      if (!isAuthenticated) {
        router.push('/(auth)/login')
        return
      }
      if (!courseId || isEnrollingFree) return
      setIsEnrollingFree(true)
      try {
        await courseService.enrollCourse(courseId)
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: courseKeys.enrollments() }),
          queryClient.invalidateQueries({ queryKey: courseKeys.enrollmentStatus(courseId) }),
        ])
        setInitVersion((v) => v + 1)
      } catch (error) {
        showToast({
          type: 'error',
          message: error instanceof Error && error.message ? error.message : t('courseDetail.enrollFailed'),
        })
      } finally {
        setIsEnrollingFree(false)
      }
    }

    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-row items-center px-4 py-3 border-b border-border/70 bg-surface">
          <TouchableOpacity onPress={() => router.back()} className="p-1.5 rounded-xl bg-surfaceSubtle">
            <ArrowLeft size={18} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text className="text-sm font-extrabold text-textPrimary ml-3">{t('courseExam.courseExamTitle')}</Text>
        </View>
        <View className="flex-1 items-center justify-center p-8">
          <View className="w-16 h-16 rounded-3xl bg-warningSoft items-center justify-center mb-4 border border-warning/20">
            <Lock size={30} color={colors.warning} />
          </View>
          <Text className="text-base font-extrabold text-textPrimary text-center">
            {isFree ? t('courseDetail.enrollFree') : t('courseExam.courseNotUnlocked')}
          </Text>
          <Text className="text-xs text-textSecondary text-center mt-2 max-w-[280px] leading-5">
            {isFree
              ? t('courseDetail.freeExamNeedEnrollMsg', { defaultValue: 'Bạn cần ghi danh khóa học miễn phí trước khi làm bài kiểm tra.' })
              : t('courseExam.courseNotUnlockedDesc')}
          </Text>
          <TouchableOpacity
            className="mt-6 bg-primary px-6 py-3 rounded-2xl shadow-sm w-full max-w-[280px] items-center"
            onPress={() => {
              if (isFree) {
                void handleEnrollFreeAndStart()
              } else {
                router.push('/cart')
              }
            }}
            disabled={isEnrollingFree}
            activeOpacity={0.85}
          >
            {isEnrollingFree ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text className="text-primaryForeground text-xs font-bold">
                {isFree
                  ? t('courseDetail.enrollFreeConfirm', { defaultValue: 'Ghi danh miễn phí' })
                  : t('courseExam.buyCourseNow')}
              </Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            className="mt-3 py-2 px-6 items-center"
            onPress={() => router.back()}
            activeOpacity={0.85}
          >
            <Text className="text-textSecondary text-xs font-semibold">{t('courseExam.backToCourse')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  if (sessionError) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center p-5">
        <View className="rounded-2xl border border-border bg-surface p-5 gap-3 items-center">
          <Text accessibilityRole="alert" className="text-sm font-semibold text-error text-center">
            {sessionError}
          </Text>
          <View className="flex-row gap-3 mt-1">
            <TouchableOpacity
              onPress={() => router.back()}
              className="rounded-xl border border-border bg-surfaceSubtle px-4 py-2.5"
            >
              <Text className="text-xs font-bold text-textSecondary">{t('courseExam.backToCourse')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setSessionError('')
                setInitVersion((v) => v + 1)
              }}
              className="rounded-xl bg-primary px-4 py-2.5"
            >
              <Text className="text-xs font-bold text-primaryForeground">{t('common.retry')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    )
  }
  if (questions.length === 0) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-row items-center px-4 py-3 border-b border-border/70 bg-surface">
          <TouchableOpacity onPress={() => router.back()} className="p-1.5 rounded-xl bg-surfaceSubtle">
            <ArrowLeft size={18} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text className="text-sm font-extrabold text-textPrimary ml-3">{t('courseExam.courseExamTitle')}</Text>
        </View>
        <View className="flex-1 items-center justify-center p-8">
          <View className="w-16 h-16 rounded-3xl bg-surfaceSubtle items-center justify-center mb-4 border border-border">
            <BookOpen size={30} color={colors.textTertiary} />
          </View>
          <Text className="text-base font-extrabold text-textPrimary">{t('courseExam.noQuestionsTitle')}</Text>
          <Text className="text-xs text-textSecondary text-center mt-2 max-w-[280px] leading-5">
            {t('courseExam.noQuestionsDesc')}
          </Text>
          <TouchableOpacity
            className="mt-6 bg-primary px-6 py-3 rounded-2xl shadow-sm"
            onPress={() => router.back()}
            activeOpacity={0.85}
          >
            <Text className="text-primaryForeground text-xs font-bold">{t('courseExam.backToCourse')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  if (examResult) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center">
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    )
  }

  const examTitle = isExerciseMode
    ? activeModule?.title || (isVi ? 'Bài tập luyện tập' : 'Practice Exercise')
    : examType === 'post-mini'
      ? 'Post-mini Test'
      : examType === 'challenge'
        ? t('courseExam.challengeHeader')
        : t('courseExam.finalExamHeader')

  const answeredCount = Object.keys(answers).length
  const hasSpeaking = Boolean(skillPrompts.speaking?.trim())
  const hasWriting = Boolean(skillPrompts.writing?.trim())
  const hasSkillSection = Boolean(!isExerciseMode && sessionId && (hasSpeaking || hasWriting))

  const speakingReadyCount = Array.from({ length: skillTaskCounts.speaking }, (_, i) => i).filter((i) =>
    isTaskReady('SPEAKING', i),
  ).length
  const writingReadyCount = Array.from({ length: skillTaskCounts.writing }, (_, i) => i).filter((i) =>
    isTaskReady('WRITING', i),
  ).length
  const speakingDone = speakingReadyCount >= skillTaskCounts.speaking
  const writingDone = writingReadyCount >= skillTaskCounts.writing
  const speakingProfileWithTimers = (skillTasks.speaking[activeSkillTask.SPEAKING] || skillProfiles.speaking) as
    | CourseSkillProfileWithTimers
    | undefined
  const writingProfileForIntro = skillTasks.writing[activeSkillTask.WRITING] || skillProfiles.writing
  const skillProgressText = (done: boolean, readyCount: number, total: number) =>
    total > 1
      ? isVi
        ? `${awaitingGrading ? 'Đã nộp' : 'Đã xong'} ${readyCount}/${total} câu`
        : `${awaitingGrading ? 'Submitted' : 'Done'} ${readyCount}/${total}`
      : done
        ? isVi
          ? awaitingGrading ? 'Đã nộp' : 'Đã xong'
          : awaitingGrading ? 'Submitted' : 'Done'
        : isVi
          ? 'Đang làm'
          : 'In progress'

  const stageKeys: CourseExamStageKey[] = ['MCQ']
  if (hasSpeaking) stageKeys.push('SPEAKING')
  if (hasWriting) stageKeys.push('WRITING')
  const safeStageIndex = Math.max(0, Math.min(activeStageIndex, stageKeys.length - 1))
  const activeStageKey: CourseExamStageKey = hasSkillSection ? stageKeys[safeStageIndex] : 'MCQ'
  const nextStageKey: CourseExamStageKey | null =
    hasSkillSection && safeStageIndex < stageKeys.length - 1
      ? stageKeys[safeStageIndex + 1]
      : null
  const nextStageDisplayName =
    nextStageKey === 'SPEAKING' ? 'Speaking' : nextStageKey === 'WRITING' ? 'Writing' : ''

  const stageItems: CourseExamStageItem[] = stageKeys.map((key) => {
    if (key === 'MCQ') {
      return {
        key,
        label: isVi ? 'Trắc nghiệm' : 'Quiz',
        progressText: `${answeredCount}/${questions.length}`,
      }
    }
    if (key === 'SPEAKING') {
      return {
        key,
        label: 'Speaking',
        progressText: skillProgressText(speakingDone, speakingReadyCount, skillTaskCounts.speaking),
      }
    }
    return {
      key,
      label: 'Writing',
      progressText: skillProgressText(writingDone, writingReadyCount, skillTaskCounts.writing),
    }
  })

  const ungradedRequiredSkills = requiredAssessmentSkills(skillPrompts).filter(
    (skill) =>
      countSkillTaskSubmissions(skillSubmissions, skill, ['AI_GRADED', 'TEACHER_REVIEWED']) <
      (skill === 'SPEAKING' ? skillTaskCounts.speaking : skillTaskCounts.writing),
  )
  const displayMissingSkills =
    missingSkills.length > 0 ? missingSkills : ungradedRequiredSkills
  const hasTeacherHandoff = skillSubmissions.some((item) =>
    item.status === 'TEACHER_GRADING',
  )

  const handleAdvanceFromMcq = () => {
    if (!nextStageKey || awaitingGrading) return
    const unansweredCount = Math.max(0, questions.length - answeredCount)
    const targetName = nextStageKey === 'SPEAKING' ? 'Speaking' : 'Writing'
    const warningLead =
      unansweredCount > 0
        ? isVi
          ? `Bạn còn ${unansweredCount}/${questions.length} câu Trắc nghiệm chưa trả lời. `
          : `You still have ${unansweredCount}/${questions.length} unanswered quiz questions. `
        : isVi
          ? `Bạn đã trả lời đủ ${questions.length}/${questions.length} câu Trắc nghiệm. `
          : `You have answered all ${questions.length}/${questions.length} quiz questions. `
    const lockNote = isVi
      ? `Sau khi chuyển sang ${targetName}, bạn sẽ không thể quay lại sửa phần Trắc nghiệm.`
      : `Once you move to ${targetName}, you cannot return to edit the MCQ section.`
    showConfirm({
      title: isVi
        ? `Chuyển sang phần ${targetName}?`
        : `Proceed to ${targetName}?`,
      message: `${warningLead}${lockNote}`,
      confirmText: isVi ? `Sang phần ${targetName}` : `Go to ${targetName}`,
      cancelText: isVi ? 'Ở lại kiểm tra' : 'Stay & Review',
      variant: 'primary',
      onConfirm: async () => {
        if (isAudioPlaying) {
          stop()
        }
        await flushRef.current()
        const nextIndex = Math.min(safeStageIndex + 1, stageKeys.length - 1)
        setActiveStageIndex(nextIndex)
        if (sessionId) {
          void AsyncStorage.setItem(`course-stage:${owner}:${sessionId}`, String(nextIndex)).catch(() => {})
        }
        setShowStageIntro(true)
      },
    })
  }

  const handleAdvanceFromSpeaking = () => {
    if (!hasWriting || !speakingDone || awaitingGrading) return
    showConfirm({
      title: isVi ? 'Chuyển sang phần Writing?' : 'Proceed to Writing?',
      message: isVi
        ? 'Các bản thu âm Speaking đã được lưu và sẽ được gửi chấm cùng toàn bộ bài thi khi bạn bấm Nộp bài. Sau khi chuyển sang Writing, bạn sẽ không thể quay lại phần Speaking.'
        : 'Your Speaking recordings are saved and will be submitted together with the entire exam. Once you move to Writing, you cannot return to Speaking.',
      confirmText: isVi ? 'Sang phần Writing' : 'Go to Writing',
      cancelText: isVi ? 'Ở lại' : 'Stay',
      variant: 'primary',
      onConfirm: () => {
        const nextIndex = Math.min(safeStageIndex + 1, stageKeys.length - 1)
        setActiveStageIndex(nextIndex)
        if (sessionId) {
          void AsyncStorage.setItem(`course-stage:${owner}:${sessionId}`, String(nextIndex)).catch(() => {})
        }
        setShowStageIntro(true)
      },
    })
  }

  const handleConfirmSubmit = () => {
    if (awaitingGrading || isSubmitting) return
    if (questions.length === 0 || !hasAccess || isSubmitting || (!isExerciseMode && !sessionId)) return
    if (!isExerciseMode && (!isTimerReady || timeLeft > 0) && !awaitingGrading) {
      for (let index = 0; index < skillTaskCounts.writing; index += 1) {
        const taskIndex = getTaskIndexAt('WRITING', index)
        if (skillHandleRef('WRITING', taskIndex).current?.isOverHardWordLimit?.()) {
          showToast({
            type: 'error',
            message: isVi
              ? `Câu Viết ${index + 1} vượt quá giới hạn tối đa 1.000 từ. Vui lòng rút gọn trước khi nộp.`
              : `Writing task ${index + 1} exceeds the 1,000-word limit. Please shorten it before submitting.`,
          })
          return
        }
      }
    }
    const missing = missingRequiredAssessmentSkills(skillPrompts, skillSubmissions, skillTaskCounts).filter((skill) => {
      const count = skill === 'SPEAKING' ? skillTaskCounts.speaking : skillTaskCounts.writing
      for (let index = 0; index < count; index += 1) {
        const taskIndex = getTaskIndexAt(skill, index)
        if (findTaskSubmission(skillSubmissions, skill, taskIndex)) continue
        if (!skillHandleRef(skill, taskIndex).current?.hasDraft()) return true
      }
      return false
    })
    if (!isExerciseMode && (!isTimerReady || timeLeft > 0) && !awaitingGrading && missing.length > 0) {
      const missingNames = missing.map((s) => skillLabel(s, isVi)).join(', ')
      let guidanceMsg = isVi
        ? `Hãy hoàn thành phần ${missingNames} trước khi nộp bài kiểm tra.`
        : `Please complete ${missingNames} before submitting the exam.`
      if (activeStageKey === 'MCQ' && nextStageDisplayName) {
        guidanceMsg = isVi
          ? `Hãy hoàn thành Trắc nghiệm và bấm "Hoàn thành Trắc nghiệm & sang ${nextStageDisplayName}" để làm tiếp phần ${missingNames}.`
          : `Finish MCQ and tap "Complete Quiz & Go to ${nextStageDisplayName}" to complete ${missingNames} first.`
      } else if (activeStageKey === 'SPEAKING' && speakingDone && hasWriting && !writingDone) {
        guidanceMsg = isVi
          ? 'Hãy bấm "Hoàn thành Speaking & sang Writing" để hoàn tất phần Writing trước khi nộp bài.'
          : 'Tap "Complete Speaking & Go to Writing" to finish Writing before submitting.'
      }
      showToast({
        type: 'info',
        message: guidanceMsg,
      })
      return
    }
    showConfirm({
      title: isExerciseMode ? t('courseExam.submitQuizTitle') : t('toeicExam.submitExamTitle'),
      message: isExerciseMode
        ? t('courseExam.submitQuizMsg', {
            answered: answeredCount,
            total: questions.length,
          })
        : t('toeicExam.submitExamMsg', {
            answered: answeredCount,
            total: questions.length,
            time: formatTimer(timeLeft),
          }),
      confirmText: t('toeicExam.submitExamConfirm'),
      cancelText: t('toeicExam.continueExam'),
      variant: 'primary',
      onConfirm: async () => {
        await handleSubmit()
      },
    })
  }

  const handleConfirmRestart = () => {
    showConfirm({
      title: t('courseExam.restartConfirmTitle'),
      message: t('courseExam.restartConfirmMsg'),
      confirmText: t('courseExam.restartAttempt'),
      cancelText: t('courseExam.startCancelBtn'),
      variant: 'primary',
      onConfirm: restartAssessment,
    })
  }

  const showMcqContent = !hasSkillSection || (!awaitingGrading && activeStageKey === 'MCQ')
  const isLastMcqQuestion = questions.length > 0 && currentIndex === questions.length - 1
  const showSpeakingStage =
    hasSkillSection &&
    hasSpeaking &&
    (awaitingGrading || (activeStageKey === 'SPEAKING' && !showStageIntro))
  const showWritingStage =
    hasSkillSection &&
    hasWriting &&
    (awaitingGrading || (activeStageKey === 'WRITING' && !showStageIntro))

  return (
    <View className="flex-1 bg-background">
      {syncError ? (
        <View className="px-4 py-2 bg-errorSoft flex-row items-center justify-between gap-2">
          <Text accessibilityRole="alert" className="text-error text-xs flex-1">
            {syncError}
          </Text>
          <TouchableOpacity onPress={() => void flushRef.current()}>
            <Text className="text-primary text-xs font-bold">{t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      ) : null}
      <ExamRoomHeader
        title={examTitle}
        timerText={isTimerReady ? formatTimer(timeLeft) : '--:--'}
        isUrgent={isTimerReady && !awaitingGrading && !isSubmitting && timeLeft <= 300}
        isCritical={isTimerReady && !awaitingGrading && !isSubmitting && timeLeft <= 60}
        answeredCount={answeredCount}
        totalQuestions={questions.length}
        submitLabel={awaitingGrading ? (isVi ? 'Đã nộp bài' : 'Submitted') : t('courseExam.submitExamBtn')}
        submitDisabled={awaitingGrading}
        timerPaused={awaitingGrading || isSubmitting}
        isSubmitting={isSubmitting}
        onBack={() => router.back()}
        onSubmit={handleConfirmSubmit}
      />

      {hasSkillSection ? (
        <CourseStageStepper
          stages={stageItems}
          activeStageIndex={awaitingGrading ? stageKeys.length : safeStageIndex}
          isVi={isVi}
        />
      ) : null}

      {showMcqContent && questionAudio ? (
        <ExamAudioBar
          label={t('toeicExam.listenQuestionAudio')}
          isPlaying={isAudioPlaying && isAudioForCurrentQuestion}
          currentTime={isAudioForCurrentQuestion ? audioStatus.currentTime : 0}
          duration={isAudioForCurrentQuestion ? audioStatus.duration : 0}
          onToggle={() => handleToggleQuestionAudio(questionAudio)}
        />
      ) : null}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
      <ScrollView
        ref={scrollViewRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: keyboardVisible ? 36 : 28, gap: 12 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      >
        {awaitingGrading || Object.keys(skillScores).length > 0 ? (
          <View className="rounded-2xl border border-warning/40 bg-surface p-4 gap-2">
            {awaitingGrading ? (
              <>
                <View className="flex-row items-center gap-2">
                  <Clock size={15} color={colors.warning} />
                  <Text className="text-sm font-extrabold text-textPrimary flex-1">
                    {t('courseExam.submittedAwaitingGrading')}
                  </Text>
                </View>
                <Text className="text-xs text-textSecondary leading-5">
                  {isVi
                    ? 'AI đang chấm các kỹ năng đã nộp. Kết quả tổng và tiến độ khóa học tự cập nhật khi đủ điểm; giáo viên có thể xem lại và điều chỉnh sau.'
                    : 'Your exam is pending until required skills have valid scores. Your overall result will update automatically.'}
                </Text>
                {displayMissingSkills.length > 0 ? (
                  <View className="rounded-xl border border-warning/30 bg-warningSoft px-3 py-2">
                    <Text className="text-xs font-bold text-warning">
                      {isVi ? 'Phần chưa có kết quả: ' : 'Pending skills: '}
                      {displayMissingSkills.map((s) => skillLabel(s, isVi)).join(', ')}
                    </Text>
                  </View>
                ) : null}
                {hasTeacherHandoff ? (
                  <Text className="text-xs text-textSecondary leading-5">
                    {isVi
                      ? 'Giáo viên đang xem lại bài. Bạn có thể rời trang và sẽ nhận thông báo khi có đủ điểm.'
                      : 'A skill submission has been handed off to a teacher for grading. You can leave this screen and will be notified once graded.'}
                  </Text>
                ) : null}
              </>
            ) : null}

            {Object.keys(skillScores).length > 0 ? (
              <View className="flex-row flex-wrap gap-2 mt-0.5">
                {Object.entries(skillScores).map(([skill, score]) => (
                  <View
                    key={skill}
                    className="rounded-xl border border-border bg-surfaceSubtle px-2.5 py-1.5"
                  >
                    <Text className="text-xs text-textPrimary">
                      {skillLabel(skill, isVi)}:{' '}
                      <Text className="font-extrabold text-primary">{score}/100</Text>
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            <Text className="text-[11px] text-textMuted">
              {t('courseExam.internalScore')}
            </Text>

            {awaitingGrading ? (
              <View className="mt-1 flex-row flex-wrap gap-2">
                <TouchableOpacity
                  accessibilityRole="button"
                  activeOpacity={0.85}
                  onPress={() => {
                    setIsLeavingAfterSubmit(true)
                    showToast({
                      type: 'info',
                      message: isVi
                        ? 'Bài kiểm tra đang được chấm ở chế độ nền. Bạn sẽ nhận thông báo khi có kết quả tổng.'
                        : 'Your test is being graded in the background. You will be notified once the final score is ready.',
                    })
                    router.back()
                  }}
                  className="rounded-xl bg-primary px-3.5 py-2"
                >
                  <Text className="font-bold text-primaryForeground text-xs">
                    {isVi ? 'Quay về khóa học (chấm nền)' : 'Back to course (grade in background)'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  disabled={isSubmitting}
                  onPress={handleConfirmRestart}
                  className="rounded-xl border border-primary/30 bg-primarySoft px-3 py-2"
                >
                  <Text className="font-bold text-primary text-xs">
                    {t('courseExam.restartAttempt')}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>
        ) : null}

        {hasSkillSection &&
        !awaitingGrading &&
        showStageIntro &&
        (activeStageKey === 'SPEAKING' || activeStageKey === 'WRITING') ? (
          <CourseStageIntroCard
            stage={activeStageKey}
            stageNumber={safeStageIndex + 1}
            totalStages={stageKeys.length}
            prepTimeSeconds={speakingProfileWithTimers?.prep_time_seconds}
            responseTimeSeconds={speakingProfileWithTimers?.response_time_seconds}
            minWords={writingProfileForIntro?.min_words}
            maxWords={writingProfileForIntro?.max_words}
            isVi={isVi}
            onStart={() => setShowStageIntro(false)}
          />
        ) : null}

        {hasSkillSection && sessionId ? (
          <>
            {hasSpeaking && skillPrompts.speaking ? (
              <View style={{ display: showSpeakingStage ? 'flex' : 'none' }}>
                <SkillTaskTabs
                  skill="SPEAKING"
                  total={skillTaskCounts.speaking}
                  active={activeSkillTask.SPEAKING}
                  isVi={isVi}
                  isSubmitted={(index) => isTaskReady('SPEAKING', index)}
                  onSelect={(index) => setActiveSkillTask((prev) => ({ ...prev, SPEAKING: index }))}
                />
                {(skillTasks.speaking.length ? skillTasks.speaking : [skillProfiles.speaking]).map((task, index) => {
                  const taskIndex = Number(task?.task_index ?? index)
                  const visible = awaitingGrading || index === activeSkillTask.SPEAKING
                  return (
                    <View key={`${sessionId}:SPEAKING:${taskIndex}`} style={{ display: visible ? 'flex' : 'none' }}>
                      <CourseSkillAssessment
                        courseId={courseId}
                        sessionId={sessionId}
                        skill="SPEAKING"
                        taskIndex={taskIndex}
                        prompt={task?.task_prompt || skillPrompts.speaking || ''}
                        profile={task as CourseSkillProfileWithTimers | undefined}
                        initial={findTaskSubmission(skillSubmissions, 'SPEAKING', taskIndex)}
                        locked={awaitingGrading || (isTimerReady && timeLeft <= 0)}
                        deferredSubmit
                        isActive={
                          !awaitingGrading &&
                          activeStageKey === 'SPEAKING' &&
                          !showStageIntro &&
                          index === activeSkillTask.SPEAKING
                        }
                        submitHandleRef={skillHandleRef('SPEAKING', taskIndex)}
                        onDraftReadyChange={(ready) => setTaskDraftReady('SPEAKING', taskIndex, ready)}
                        onResult={(result) => upsertSkillSubmission({ ...result, task_index: result.task_index ?? taskIndex })}
                      />
                    </View>
                  )
                })}
                {!awaitingGrading &&
                !showStageIntro &&
                activeStageKey === 'SPEAKING' &&
                !speakingDone &&
                isTaskReady('SPEAKING', activeSkillTask.SPEAKING) ? (
                  <NextSkillTaskButton
                    isVi={isVi}
                    onPress={() =>
                      setActiveSkillTask((prev) => ({
                        ...prev,
                        SPEAKING: nextOpenTask((idx) => isTaskReady('SPEAKING', idx), skillTaskCounts.speaking, prev.SPEAKING),
                      }))
                    }
                  />
                ) : null}

                {!awaitingGrading &&
                !showStageIntro &&
                activeStageKey === 'SPEAKING' &&
                speakingDone ? (
                  hasWriting ? (
                    <View className="mt-2 rounded-2xl border border-success/35 bg-successSoft p-4 gap-3">
                      <Text className="text-xs font-bold text-success leading-5">
                        {isVi
                          ? 'Đã hoàn tất tất cả câu Speaking (sẽ nộp cùng toàn bộ bài thi). Bạn có thể chuyển sang phần Writing ngay bây giờ.'
                          : 'All Speaking tasks are ready (will be submitted with the full exam). You can advance to Writing now.'}
                      </Text>
                      <TouchableOpacity
                        accessibilityRole="button"
                        activeOpacity={0.85}
                        onPress={handleAdvanceFromSpeaking}
                        className="flex-row items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3.5"
                      >
                        <Text className="text-xs font-extrabold text-primaryForeground">
                          {isVi
                            ? 'Hoàn thành Speaking & sang Writing'
                            : 'Complete Speaking & Go to Writing'}
                        </Text>
                        <ArrowRight size={15} color={colors.primaryForeground} />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View className="mt-2 rounded-2xl border border-success/35 bg-successSoft p-4 gap-3">
                      <Text className="text-xs font-bold text-success leading-5">
                        {isVi
                          ? 'Bạn đã hoàn tất tất cả các phần thi. Nhấn nút bên dưới để nộp toàn bộ bài kiểm tra.'
                          : 'All sections are complete. Tap below to submit your entire exam.'}
                      </Text>
                      <TouchableOpacity
                        accessibilityRole="button"
                        activeOpacity={0.85}
                        disabled={isSubmitting}
                        onPress={handleConfirmSubmit}
                        className={`flex-row items-center justify-center gap-2 rounded-xl bg-success px-4 py-3.5 ${
                          isSubmitting ? 'opacity-50' : ''
                        }`}
                      >
                        {isSubmitting ? (
                          <ActivityIndicator size="small" color={colors.primaryForeground} />
                        ) : (
                          <Send size={15} color={colors.primaryForeground} />
                        )}
                        <Text className="text-xs font-extrabold text-primaryForeground">
                          {isVi
                            ? 'Hoàn tất & Nộp bài kiểm tra'
                            : 'Complete & Submit Exam'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )
                ) : null}
              </View>
            ) : null}

            {hasWriting && skillPrompts.writing ? (
              <View style={{ display: showWritingStage ? 'flex' : 'none' }}>
                <SkillTaskTabs
                  skill="WRITING"
                  total={skillTaskCounts.writing}
                  active={activeSkillTask.WRITING}
                  isVi={isVi}
                  isSubmitted={(index) => isTaskReady('WRITING', index)}
                  onSelect={(index) => setActiveSkillTask((prev) => ({ ...prev, WRITING: index }))}
                />
                {(skillTasks.writing.length ? skillTasks.writing : [skillProfiles.writing]).map((task, index) => {
                  const taskIndex = Number(task?.task_index ?? index)
                  const visible = awaitingGrading || index === activeSkillTask.WRITING
                  const taskActive =
                    !awaitingGrading &&
                    activeStageKey === 'WRITING' &&
                    !showStageIntro &&
                    index === activeSkillTask.WRITING
                  return (
                    <View key={`${sessionId}:WRITING:${taskIndex}`} style={{ display: visible ? 'flex' : 'none' }}>
                      <CourseSkillAssessment
                        courseId={courseId}
                        sessionId={sessionId}
                        skill="WRITING"
                        taskIndex={taskIndex}
                        prompt={task?.task_prompt || skillPrompts.writing || ''}
                        profile={task}
                        initial={findTaskSubmission(skillSubmissions, 'WRITING', taskIndex)}
                        locked={awaitingGrading || (isTimerReady && timeLeft <= 0)}
                        deferredSubmit
                        isActive={taskActive}
                        submitHandleRef={skillHandleRef('WRITING', taskIndex)}
                        onDraftReadyChange={(ready) => setTaskDraftReady('WRITING', taskIndex, ready)}
                        keyboardVisible={taskActive && keyboardVisible}
                        onWritingFocus={() => scrollWritingIntoView(true)}
                        onWritingContentSizeChange={() => {
                          if (keyboardVisible) scrollWritingIntoView(false, 40)
                        }}
                        onDismissKeyboard={dismissKeyboard}
                        onResult={(result) => upsertSkillSubmission({ ...result, task_index: result.task_index ?? taskIndex })}
                      />
                    </View>
                  )
                })}
                {!awaitingGrading &&
                !showStageIntro &&
                activeStageKey === 'WRITING' &&
                !writingDone &&
                isTaskReady('WRITING', activeSkillTask.WRITING) ? (
                  <NextSkillTaskButton
                    isVi={isVi}
                    onPress={() =>
                      setActiveSkillTask((prev) => ({
                        ...prev,
                        WRITING: nextOpenTask((idx) => isTaskReady('WRITING', idx), skillTaskCounts.writing, prev.WRITING),
                      }))
                    }
                  />
                ) : null}

                {!awaitingGrading &&
                !showStageIntro &&
                activeStageKey === 'WRITING' &&
                writingDone ? (
                  <View className="mt-2 rounded-2xl border border-success/35 bg-successSoft p-4 gap-3">
                    <Text className="text-xs font-bold text-success leading-5">
                      {isVi
                        ? 'Bạn đã hoàn tất tất cả các phần thi. Nhấn nút bên dưới để nộp toàn bộ bài kiểm tra.'
                        : 'All sections are complete. Tap below to submit your entire exam.'}
                    </Text>
                    <TouchableOpacity
                      accessibilityRole="button"
                      activeOpacity={0.85}
                      disabled={isSubmitting}
                      onPress={handleConfirmSubmit}
                      className={`flex-row items-center justify-center gap-2 rounded-xl bg-success px-4 py-3.5 ${
                        isSubmitting ? 'opacity-50' : ''
                      }`}
                    >
                      {isSubmitting ? (
                        <ActivityIndicator size="small" color={colors.primaryForeground} />
                      ) : (
                        <Send size={15} color={colors.primaryForeground} />
                      )}
                      <Text className="text-xs font-extrabold text-primaryForeground">
                        {isVi
                          ? 'Hoàn tất & Nộp bài kiểm tra'
                          : 'Complete & Submit Exam'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            ) : null}
          </>
        ) : null}

        {showMcqContent && currentQuestion ? (
          <>
            <ExamQuestionCard
              questionKey={`course-exam-q-${currentQuestion.questionNumber}`}
              badgeLabel={currentQuestion.category || examTitle}
              counterLabel={t('courseExam.questionCounter', {
                current: currentIndex + 1,
                total: questions.length,
              })}
              questionText={currentQuestion.questionText}
              imageUrl={questionImage}
              options={currentQuestion.options}
              selectedOption={answers[currentQuestion.questionNumber]}
              isFlagged={Boolean(flaggedQuestions[currentQuestion.questionNumber])}
              listeningMaskMode={getListeningMaskMode({
                partNumber: currentQuestion.partNumber,
                skillType: currentQuestion.skillType,
                hasAudio: Boolean(questionAudio),
                hasImage: Boolean(questionImage),
                questionText: currentQuestion.questionText,
              })}
              flagLabel={
                flaggedQuestions[currentQuestion.questionNumber]
                  ? t('toeicExam.questionFlagged')
                  : t('toeic.markQuestion')
              }
              locked={awaitingGrading || isSubmitting || (isTimerReady && timeLeft <= 0)}
              navDirection={navDirection}
              onSelectOption={handleSelectAnswer}
              onToggleFlag={() => handleToggleFlag(currentQuestion.questionNumber)}
            />

            {hasSkillSection && !awaitingGrading && nextStageKey ? (
              <View
                className={`rounded-2xl border p-4 gap-2.5 ${
                  isLastMcqQuestion
                    ? 'border-primary/35 bg-primarySoft'
                    : 'border-border bg-surface'
                }`}
              >
                {isLastMcqQuestion ? (
                  <Text className="text-xs font-bold text-primary leading-5">
                    {isVi
                      ? `Bạn đã đến câu cuối của phần Trắc nghiệm (${answeredCount}/${questions.length} câu đã chọn).`
                      : `You reached the final MCQ question (${answeredCount}/${questions.length} answered).`}
                  </Text>
                ) : null}
                <TouchableOpacity
                  accessibilityRole="button"
                  activeOpacity={0.85}
                  onPress={handleAdvanceFromMcq}
                  className="flex-row items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3.5"
                >
                  <Text className="text-xs font-extrabold text-primaryForeground">
                    {isVi
                      ? `Hoàn thành Trắc nghiệm & sang ${nextStageDisplayName}`
                      : `Complete Quiz & Go to ${nextStageDisplayName}`}
                  </Text>
                  <ArrowRight size={15} color={colors.primaryForeground} />
                </TouchableOpacity>
                <Text className="text-[11px] text-textMuted text-center">
                  {isVi
                    ? `Chế độ thi 1 chiều: Không thể quay lại phần Trắc nghiệm sau khi sang ${nextStageDisplayName}.`
                    : `One-way mode: You cannot return to MCQ after advancing to ${nextStageDisplayName}.`}
                </Text>
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>

      {showMcqContent ? (
        <ExamBottomDock
          currentIndex={currentIndex}
          totalQuestions={questions.length}
          paletteLabel={`${t('toeicExam.question', { number: currentIndex + 1 })} (${answeredCount}/${questions.length})`}
          optionKeys={currentQuestion?.options.map((opt) => opt.key) || ['A', 'B', 'C', 'D']}
          selectedOption={currentQuestion ? answers[currentQuestion.questionNumber] : undefined}
          keyboardVisible={keyboardVisible}
          onPrev={handlePrevQuestion}
          onNext={handleNextQuestion}
          onOpenPalette={() => setIsPaletteVisible(true)}
          onSelectOption={handleSelectAnswer}
          onDismissKeyboard={dismissKeyboard}
        />
      ) : null}
      </KeyboardAvoidingView>

      <ExamPaletteSheet
        visible={isPaletteVisible}
        onClose={() => setIsPaletteVisible(false)}
        title={t('toeicExam.answerPalette')}
        subtitle={t('courseExam.questionPaletteSubtitle', {
          answered: answeredCount,
          total: questions.length,
        })}
        items={questions.map((q) => ({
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
    </View>
  )
}

function nextOpenTask(
  isReady: (index: number) => boolean,
  total: number,
  current: number,
): number {
  for (let step = 1; step <= total; step += 1) {
    const index = (current + step) % total
    if (!isReady(index)) return index
  }
  return current
}

function SkillTaskTabs({
  skill,
  total,
  active,
  isVi,
  isSubmitted,
  onSelect,
}: {
  skill: 'SPEAKING' | 'WRITING'
  total: number
  active: number
  isVi: boolean
  isSubmitted: (index: number) => boolean
  onSelect: (index: number) => void
}) {
  const { colors } = useTheme()
  if (total <= 1) return null
  const label = skill === 'SPEAKING' ? (isVi ? 'Câu Nói' : 'Speaking') : isVi ? 'Câu Viết' : 'Writing'
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 10 }}>
      {Array.from({ length: total }, (_, index) => {
        const selected = index === active
        const done = isSubmitted(index)
        return (
          <TouchableOpacity
            key={index}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            activeOpacity={0.85}
            onPress={() => onSelect(index)}
            className={`flex-row items-center gap-1.5 rounded-full border px-3.5 py-2 ${
              selected ? 'border-primary bg-primary' : done ? 'border-success/40 bg-successSoft' : 'border-border bg-card'
            }`}
          >
            {done ? <CheckCircle2 size={13} color={selected ? colors.primaryForeground : colors.success} /> : null}
            <Text
              className={`text-xs font-bold ${
                selected ? 'text-primaryForeground' : done ? 'text-success' : 'text-foreground'
              }`}
            >
              {label} {index + 1}
            </Text>
          </TouchableOpacity>
        )
      })}
    </ScrollView>
  )
}

function NextSkillTaskButton({ isVi, onPress }: { isVi: boolean; onPress: () => void }) {
  const { colors } = useTheme()
  return (
    <View className="mt-2 rounded-2xl border border-primary/30 bg-card p-4 gap-3">
      <Text className="text-xs font-bold text-foreground leading-5">
        {isVi
          ? 'Đã ghi nhận câu này. Hãy làm tiếp các câu còn lại của phần thi.'
          : 'This task is recorded. Continue with the remaining tasks.'}
      </Text>
      <TouchableOpacity
        accessibilityRole="button"
        activeOpacity={0.85}
        onPress={onPress}
        className="flex-row items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3.5"
      >
        <Text className="text-xs font-extrabold text-primaryForeground">
          {isVi ? 'Sang câu tiếp theo' : 'Next task'}
        </Text>
        <ArrowRight size={15} color={colors.primaryForeground} />
      </TouchableOpacity>
    </View>
  )
}
