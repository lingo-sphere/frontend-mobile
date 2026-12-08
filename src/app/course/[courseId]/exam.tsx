import AsyncStorage from '@react-native-async-storage/async-storage'
import { useAssessmentCountdown } from '@/features/courses/hooks/use.assessment.countdown'
import {
  areRequiredAssessmentSkillsGraded,
  assessmentQuestions,
  assessmentAnswers,
  missingRequiredAssessmentSkills,
  requiredAssessmentSkills,
  sharedAssessmentAudio,
  skillFloorRows,
  skillLabel,
} from '@/features/courses/lib/assessment.lifecycle'
import { courseEffectivePrice } from '@/features/courses/lib/course.display'
import { courseKeys } from '@/features/courses/keys/course.keys'
import { resolveMediaUrl } from '@/lib/media.utils'
import { CourseSkillFeedback } from '@/features/courses/components/course.skill.feedback'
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
import type { CourseSkillSubmission, CourseAssessmentSession, CourseSkillProfile, CourseWrongQuestion } from '@/features/courses/services/course.service'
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
  CheckCircle2,
  XCircle,
  Sparkles,
  Bot,
  BookOpen,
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
import { AppModal } from '@/components/ui/modal/app.modal'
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
  const [sessionQuestions, setSessionQuestions] = useState<QuestionItem[]>([])
  const [passingScore, setPassingScore] = useState<number | null>(null)
  const [minimumScores, setMinimumScores] = useState<Record<string, number>>({})
  const [skillProfiles, setSkillProfiles] = useState<{ speaking?: CourseSkillProfile; writing?: CourseSkillProfile }>({})
  const [wrongQuestions, setWrongQuestions] = useState<CourseWrongQuestion[]>([])
  const [gradedQuestions, setGradedQuestions] = useState<Array<Record<string, unknown>>>([])
  const [attemptHistory, setAttemptHistory] = useState<Array<Record<string, unknown>>>([])
  const [showHistoryModal, setShowHistoryModal] = useState(false)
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
  const [skillSubmissions, setSkillSubmissions] = useState<CourseSkillSubmission[]>([])
  const [skillPrompts, setSkillPrompts] = useState<{ speaking?: string; writing?: string }>({})
  const [skillScores, setSkillScores] = useState<Record<string, number>>({})
  const [missingSkills, setMissingSkills] = useState<string[]>([])
  const [activeStageIndex, setActiveStageIndex] = useState(0)
  const [showStageIntro, setShowStageIntro] = useState(false)
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView> | null>(null)
  const speakingSubmitRef = useRef<CourseSkillSubmitHandle | null>(null)
  const writingSubmitRef = useRef<CourseSkillSubmitHandle | null>(null)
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
    Boolean(sessionId) && !examResult && !awaitingGrading && !isExerciseMode,
    () => { void submitRef.current({ timeout: true }) },
  )
  const isTimerReady = Boolean(deadline && sessionId && !isExerciseMode)
  const owner = useAuthStore(state => state.user?.user_id || state.user?.id)

  useEffect(() => {
    scrollViewRef.current?.scrollTo({ y: 0, animated: false })
  }, [activeStageIndex, showStageIntro])

  // Real-exam 1-time countdown warnings at 5 minutes and 1 minute remaining.
  useEffect(() => {
    if (!isTimerReady || examResult || awaitingGrading) return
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
  }, [timeLeft, deadline, isTimerReady, examResult, awaitingGrading, isVi])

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
    const nextHasSpeaking = Boolean(nextPrompts.speaking?.trim())
    const nextHasWriting = Boolean(nextPrompts.writing?.trim())
    const nextStages: CourseExamStageKey[] = ['MCQ']
    if (nextHasSpeaking) nextStages.push('SPEAKING')
    if (nextHasWriting) nextStages.push('WRITING')

    const hasSubmittedSpeaking = nextSubs.some((item) => item.skill === 'SPEAKING')
    const hasSubmittedWriting = nextSubs.some((item) => item.skill === 'WRITING')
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
    setPassingScore(session.passing_score)
    setMinimumScores(session.minimum_scores || {})
    setSkillProfiles(session.skill_profiles || {})
    setAwaitingGrading(session.status !== 'IN_PROGRESS')
    setSkillSubmissions(nextSubs)
    setSkillPrompts(nextPrompts)
    setMissingSkills([])
    setActiveStageIndex(resumeStageIndex)
    setShowStageIntro(
      session.status === 'IN_PROGRESS' &&
        nextStages[resumeStageIndex] === 'SPEAKING' &&
        !hasSubmittedSpeaking,
    )
  }

  useEffect(() => {
    if (!isExerciseMode || isLoading || !hasAccess) return
    const modules = course?.modules || course?.chapters || course?.curriculum || []
    const targetModule = moduleId
      ? modules.find((m) => (m._id || m.id) === moduleId)
      : undefined
    const rawRows: Array<Record<string, unknown>> = []
    if (targetModule) {
      for (const lesson of targetModule.lessons || []) {
        if (Array.isArray(lesson.questions)) {
          for (const q of lesson.questions) {
            rawRows.push(q as unknown as Record<string, unknown>)
          }
        }
      }
      if (rawRows.length === 0 && Array.isArray(targetModule.post_mini_questions)) {
        rawRows.push(...targetModule.post_mini_questions)
      }
      if (rawRows.length === 0 && Array.isArray(targetModule.challenge_questions)) {
        rawRows.push(...targetModule.challenge_questions)
      }
    } else {
      for (const mod of modules) {
        for (const lesson of mod.lessons || []) {
          if (Array.isArray(lesson.questions)) {
            for (const q of lesson.questions) {
              rawRows.push(q as unknown as Record<string, unknown>)
            }
          }
        }
      }
      if (rawRows.length === 0 && Array.isArray(course?.final_test_questions)) {
        rawRows.push(...course.final_test_questions)
      }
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
    courseService.startCourseAssessment(courseId, moduleId, examType, isRetryParam).then(async session => {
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

  const [isLoadingAi, setIsLoadingAi] = useState(false)
  const [aiExplanations, setAiExplanations] = useState<{
    summary?: string
    overall_advice?: string
    explanations: Array<{
      question_number: number
      question_text: string
      user_selected: string
      correct_answer: string
      why_wrong: string
      why_correct: string
      recommended_topic: string
      study_focus?: string
      trap_identified?: string
    }>
  } | null>(null)
  const [isAiModalVisible, setIsAiModalVisible] = useState(false)

  const { playUrl, stop, status: audioStatus, isPlaying: isAudioPlaying } = useImperativeAudioPlayer()

  const handleToggleQuestionAudio = (url?: string) => {
    if (!url) return
    if (isAudioPlaying) {
      stop()
      return
    }
    void playUrl(url)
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
  const questionAudio = resolveMediaUrl(currentQuestion?.audioUrl || sharedAudio) || undefined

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
      setWrongQuestions([])
      setGradedQuestions([])
      setAiExplanations(null)
      setIsAiModalVisible(false)
      setAttemptHistory([])
      setShowHistoryModal(false)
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
      const session = await courseService.startCourseAssessment(courseId, moduleId, examType, true)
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
        const graded: Array<Record<string, unknown>> = []
        const wrongs: CourseWrongQuestion[] = []
        questions.forEach((q, idx) => {
          const picked = (answers[idx + 1] || '').toUpperCase()
          const expected = String(q.correctAnswer || 'A').toUpperCase()
          const ok = Boolean(picked && picked === expected)
          if (ok) correctCount += 1
          else {
            wrongs.push({
              question_number: idx + 1,
              question_text: q.questionText,
              user_selected_answer: picked,
              correct_answer: expected,
              explanation: q.explanation,
            })
          }
          graded.push({
            question_index: idx,
            question_text: q.questionText,
            selected_option: picked,
            correct_answer: expected,
            is_correct: ok,
            explanation: q.explanation,
          })
        })
        const score = Math.round((correctCount / Math.max(1, questions.length)) * 100)
        setGradedQuestions(graded)
        setWrongQuestions(wrongs)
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
    let effectiveSkillSubmissions = skillSubmissions
    if (!options?.silent && !options?.timeout && (!isTimerReady || timeLeft > 0) && !awaitingGrading) {
      // Nếu học viên đã thu âm Speaking hoặc viết Writing nhưng bấm thẳng nút "Nộp bài" trên header, tự động gửi bài kỹ năng đó trước.
      const pendingBeforeSubmit = missingRequiredAssessmentSkills(skillPrompts, effectiveSkillSubmissions)
      for (const skill of pendingBeforeSubmit) {
        const handle = skill === 'SPEAKING' ? speakingSubmitRef.current : writingSubmitRef.current
        if (handle?.hasDraft()) {
          const submittedSkill = await handle.submit()
          if (submittedSkill) {
            effectiveSkillSubmissions = [
              ...effectiveSkillSubmissions.filter((item) => item.skill !== skill),
              submittedSkill,
            ]
          }
        }
      }
    }
    const missingForSubmit = missingRequiredAssessmentSkills(skillPrompts, effectiveSkillSubmissions)
    if (!options?.silent && !options?.timeout && (!isTimerReady || timeLeft > 0) && !awaitingGrading && missingForSubmit.length > 0) {
      const missingNames = missingForSubmit.map((s) => skillLabel(s, isVi)).join(', ')
      showToast({
        type: 'info',
        message: isVi
          ? `Hãy hoàn thành và nộp phần ${missingNames} theo đúng thứ tự trước khi nộp kết quả tổng.`
          : `Please complete and submit ${missingNames} in sequence before submitting the exam.`,
      })
      return false
    }
    submittingRef.current = true
    setIsSubmitting(true)
    try {
      await syncQueue.current.catch(() => {})
      const payload = { session_id: sessionId, answers: assessmentAnswers(questions, answers) }
      const result = examType === 'challenge' && moduleId ? await courseService.submitModuleChallenge(courseId, moduleId, payload) : examType === 'post-mini' && moduleId ? await courseService.submitModulePostMini(courseId, moduleId, payload) : await courseService.submitCourseFinalTest(courseId, payload)
      void queryClient.invalidateQueries({ queryKey: progressKeys.testAttempts() })
      void queryClient.invalidateQueries({ queryKey: progressKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
      setSkillScores(result.skill_scores || {})
      setMissingSkills(Array.isArray(result.missing_skills) ? result.missing_skills : [])
      setWrongQuestions(result.wrong_questions || [])
      if (Array.isArray(result.graded_questions)) setGradedQuestions(result.graded_questions)
      const rawAtts = (result as unknown as Record<string, unknown>).attempts || (result as unknown as Record<string, unknown>).final_test_attempts
      if (Array.isArray(rawAtts)) setAttemptHistory(rawAtts as Array<Record<string, unknown>>)
      if (typeof result.passing_score === 'number') setPassingScore(result.passing_score)
      refreshAfterActivity(queryClient)
      if (result.assessment_status === 'AWAITING_GRADING') {
        setShowStageIntro(false)
        setAwaitingGrading(true)
        showToast({ type: 'info', message: result.message })
        return true
      }
      const score = 'final_test_score' in result ? result.final_test_score : 'score' in result ? result.score : undefined
      if (typeof score !== 'number') throw new Error(t('courseExam.invalidServerResult'))
      setAwaitingGrading(false)
      setMissingSkills([])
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

  useEffect(() => {
    if (!awaitingGrading || examResult || !sessionId) return
    if (areRequiredAssessmentSkillsGraded(skillPrompts, skillSubmissions)) {
      void submitRef.current({ timeout: true })
    }
  }, [awaitingGrading, examResult, sessionId, skillPrompts, skillSubmissions])

  const shouldPreventRemove = !examResult && !awaitingGrading && !isLeavingAfterSubmit
  usePreventRemove(shouldPreventRemove, ({ repeat }) => {
    const currentAnsweredCount = Object.keys(answers).length
    const canAutoSubmitOnExit = !isExerciseMode && currentAnsweredCount > 0 && Boolean(sessionId) && !awaitingGrading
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

  const handleExplainMistakes = async () => {
    const wrongList = wrongQuestions.map(item => ({ ...item, category: item.category || t('courseExam.grammarAndVocab') }))

    if (wrongList.length === 0) {
      showToast({ type: 'success', message: t('courseExam.perfectToast') })
      return
    }

    setIsLoadingAi(true)
    try {
      const title =
        examType === 'post-mini'
          ? t('courseExam.postMiniHeader')
          : examType === 'challenge'
            ? t('courseExam.challengeExamName')
            : t('courseExam.finalExamName')

      const data = await courseService.explainTestMistakes(courseId, {
        test_title: title,
        test_type: examType,
        wrong_questions: wrongList,
      })
      setAiExplanations(data)
      setIsAiModalVisible(true)
    } catch {
      showToast({ type: 'error', message: t('courseExam.aiTutorConnectError') })
    } finally {
      setIsLoadingAi(false)
    }
  }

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
    const wrongCount = examResult.totalQuestions - examResult.correctCount
    const sortedAttempts = [...attemptHistory].sort((a, b) => {
      const timeA = Date.parse(String(a.submitted_at || ''))
      const timeB = Date.parse(String(b.submitted_at || ''))
      return (Number.isFinite(timeB) ? timeB : 0) - (Number.isFinite(timeA) ? timeA : 0)
    })

    return (
      <SafeAreaView className="flex-1 bg-background">
        <ScrollView contentContainerClassName="p-5 flex-grow justify-center" showsVerticalScrollIndicator={false}>
          <View className="bg-surface rounded-3xl p-6 items-center border border-border/80 shadow-sm">
            <View
              className={`w-20 h-20 rounded-full items-center justify-center mb-4 ${
                examResult.passed ? 'bg-successSoft border border-success/30' : 'bg-errorSoft border border-error/30'
              }`}
            >
              {examResult.passed ? (
                <CheckCircle2 size={44} color={colors.success} />
              ) : (
                <XCircle size={44} color={colors.error} />
              )}
            </View>

            <Text className="text-xl font-black text-textPrimary mb-1 text-center">
              {examResult.passed ? t('courseExam.passedCongrat') : t('courseExam.notPassed')}
            </Text>
            <Text className="text-xs text-textSecondary mb-6 text-center">
              {examType === 'post-mini'
                ? t('courseExam.postMiniResultTitle')
                : examType === 'challenge'
                  ? t('courseExam.challengeResultTitle')
                  : isExerciseMode
                    ? activeModule?.title || (isVi ? 'Kết quả bài tập luyện tập' : 'Practice exercise result')
                    : t('courseExam.finalExamResultTitle')}
            </Text>

            <View className="flex-row w-full bg-surfaceSubtle rounded-2xl py-4 mb-6 border border-border/60">
              <View className="flex-1 items-center">
                <Text className="text-2xl font-black text-primary">{examResult.score}%</Text>
                <Text className="text-xs text-textSecondary">{t('courseExam.internalScore')}</Text>
                {Object.entries(skillScores).map(([skill, score]) => (
                  <Text key={skill} className="text-xs text-textSecondary">
                    {skillLabel(skill, isVi)}: {score}/100
                  </Text>
                ))}
                <Text className="text-[11px] font-semibold text-textSecondary mt-0.5">{t('courseExam.scoreLabel')}</Text>
              </View>
              <View className="w-[1px] bg-border" />
              <View className="flex-1 items-center">
                <Text className="text-2xl font-black text-textPrimary">
                  {examResult.correctCount}/{examResult.totalQuestions}
                </Text>
                <Text className="text-[11px] font-semibold text-textSecondary mt-0.5">{t('courseExam.correctAnswersCount')}</Text>
              </View>
            </View>

            {passingScore != null ? (
              <Text className="text-textSecondary mb-3">
                {t('courseExam.passingScore')}: {passingScore}/100
              </Text>
            ) : null}
            {sortedAttempts.length > 0 ? (
              <TouchableOpacity
                onPress={() => setShowHistoryModal((v) => !v)}
                className="w-full bg-surfaceSubtle border border-border rounded-2xl px-4 py-2.5 mb-3 flex-row items-center justify-between"
              >
                <Text className="text-xs font-bold text-textPrimary">
                  {isVi ? `Lịch sử các lần làm bài (${sortedAttempts.length})` : `Attempt history (${sortedAttempts.length})`}
                </Text>
                <Text className="text-xs font-black text-primary">
                  {showHistoryModal ? (isVi ? 'Ẩn' : 'Hide') : isVi ? 'Xem' : 'View'}
                </Text>
              </TouchableOpacity>
            ) : null}
            {showHistoryModal && sortedAttempts.length > 0 ? (
              <View className="w-full gap-2 mb-3">
                {sortedAttempts.map((att, idx) => {
                  const submittedAtRaw = typeof att.submitted_at === 'string' ? att.submitted_at : ''
                  const parsedDate = submittedAtRaw ? new Date(submittedAtRaw) : null
                  const formattedDate =
                    parsedDate && !Number.isNaN(parsedDate.getTime())
                      ? parsedDate.toLocaleString(isVi ? 'vi-VN' : 'en-US', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : ''
                  const attSkillScores =
                    att.skill_scores && typeof att.skill_scores === 'object' && !Array.isArray(att.skill_scores)
                      ? Object.entries(att.skill_scores as Record<string, unknown>).filter(
                          ([, val]) => typeof val === 'number' && Number.isFinite(val),
                        )
                      : []
                  const passedAttempt = Boolean(att.is_passed)

                  return (
                    <View
                      key={String(att.attempt_id || att._id || idx)}
                      className="bg-surfaceSubtle border border-border/70 rounded-xl p-3 gap-1.5"
                    >
                      <View className="flex-row justify-between items-center gap-2">
                        <Text className="text-xs font-bold text-textPrimary">
                          {isVi ? 'Lần' : 'Attempt'} {sortedAttempts.length - idx}: {String(att.score ?? 0)}%
                        </Text>
                        <View
                          className={`rounded-full border px-2 py-0.5 ${
                            passedAttempt
                              ? 'bg-successSoft border-success/30'
                              : 'bg-errorSoft border-error/30'
                          }`}
                        >
                          <Text
                            className={`text-[10px] font-bold ${
                              passedAttempt ? 'text-success' : 'text-error'
                            }`}
                          >
                            {passedAttempt ? (isVi ? 'Đạt' : 'Passed') : isVi ? 'Chưa đạt' : 'Not passed'}
                          </Text>
                        </View>
                      </View>
                      {formattedDate ? (
                        <Text className="text-[11px] text-textMuted">{formattedDate}</Text>
                      ) : null}
                      {attSkillScores.length > 0 ? (
                        <Text className="text-[11px] text-textSecondary">
                          {attSkillScores
                            .map(([k, v]) => `${skillLabel(k, isVi)}: ${String(v)}/100`)
                            .join(' · ')}
                        </Text>
                      ) : null}
                    </View>
                  )
                })}
              </View>
            ) : null}
            {gradedQuestions.length > 0 ? (
              <View className="w-full gap-2 mb-4">
                <Text className="text-xs font-black text-textPrimary uppercase">
                  {isVi ? `Xem lại từng câu (${gradedQuestions.length})` : `Review questions (${gradedQuestions.length})`}
                </Text>
                {gradedQuestions.map((gq, idx) => {
                  const ok = Boolean(gq.is_correct)
                  return (
                    <View
                      key={idx}
                      className={`p-3 rounded-2xl border ${ok ? 'bg-successSoft border-success/30' : 'bg-errorSoft border-error/30'}`}
                    >
                      <Text className="text-xs font-bold text-textPrimary">
                        {isVi ? 'Câu' : 'Q'} {Number(gq.question_index ?? idx) + 1}: {String(gq.question_text || questions[idx]?.questionText || '')}
                      </Text>
                      <Text className={`text-[11px] font-bold mt-1 ${ok ? 'text-success' : 'text-error'}`}>
                        {ok
                          ? isVi
                            ? '✓ Đúng'
                            : '✓ Correct'
                          : isVi
                            ? `✗ Chọn: ${String(gq.selected_option || '—')} · Đáp án: ${String(gq.correct_answer || '—')}`
                            : `✗ Picked: ${String(gq.selected_option || '—')} · Answer: ${String(gq.correct_answer || '—')}`}
                      </Text>
                      {gq.explanation ? (
                        <Text className="text-[11px] text-textSecondary mt-1">{String(gq.explanation)}</Text>
                      ) : null}
                    </View>
                  )
                })}
              </View>
            ) : null}
            {skillFloorRows(skillScores, minimumScores).map((row) => (
              <Text
                key={row.skill}
                className={`text-xs mb-1 ${row.met === false ? 'text-error font-bold' : row.met ? 'text-success' : 'text-textSecondary'}`}
              >
                {skillLabel(row.skill, isVi)}: {row.score ?? '—'} / {t('courseExam.minimumShort')} {row.floor}/100{' '}
                {row.met === null ? '' : row.met ? '✓' : '✗'}
              </Text>
            ))}
            {skillSubmissions.length > 0 ? (
              <View className="w-full gap-3 my-3">
                {skillSubmissions.map((item) => (
                  <CourseSkillFeedback key={item._id || item.skill} submission={item} />
                ))}
              </View>
            ) : null}
            {wrongCount > 0 && (
              <>
                <TouchableOpacity
                  className="flex-row items-center justify-center bg-primary px-5 py-3.5 rounded-2xl w-full mb-3 gap-2 shadow-sm"
                  onPress={handleExplainMistakes}
                  disabled={isLoadingAi}
                  activeOpacity={0.85}
                >
                  {isLoadingAi ? (
                    <ActivityIndicator size="small" color={colors.primaryForeground} />
                  ) : (
                    <>
                      <Sparkles size={17} color={colors.primaryForeground} />
                      <Text className="text-primaryForeground text-xs font-bold">
                        {t('courseExam.aiTutorExplainMistakes', { count: wrongCount })}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  className="flex-row items-center justify-center bg-warningSoft border border-warning/30 px-5 py-3.5 rounded-2xl w-full mb-3 gap-2"
                  onPress={() => router.push('/practice/mistakes')}
                  activeOpacity={0.85}
                >
                  <Text className="text-warning text-xs font-bold">
                    {t('courseExam.openMistakeVault')}
                  </Text>
                </TouchableOpacity>
              </>
            )}

            <TouchableOpacity
              accessibilityRole="button"
              className="bg-surfaceSubtle border border-border px-6 py-3.5 rounded-2xl w-full items-center mb-3"
              onPress={() =>
                showConfirm({
                  title: t('courseExam.startConfirmTitle'),
                  message: t('courseExam.retryConfirmMsg'),
                  confirmText: t('courseExam.startConfirmBtn'),
                  cancelText: t('courseExam.startCancelBtn'),
                  variant: 'primary',
                  onConfirm: restartAssessment,
                })
              }
              activeOpacity={0.85}
              disabled={isSubmitting}
            >
              <Text className="text-textPrimary text-xs font-bold">{t('courseExam.retryTest')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="bg-primary px-6 py-3.5 rounded-2xl w-full items-center shadow-sm"
              onPress={() => router.back()}
              activeOpacity={0.85}
            >
              <Text className="text-primaryForeground text-xs font-bold">{t('courseExam.backToLesson')}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {aiExplanations && (
          <AppModal
            visible={isAiModalVisible}
            onClose={() => setIsAiModalVisible(false)}
            title={t('courseExam.aiTutorModalTitle')}
            subtitle={t('courseExam.aiTutorModalSubtitle')}
            icon={<Bot size={18} color={colors.ai} />}
          >
            <View className="gap-3.5 pb-2">
              {aiExplanations.overall_advice && (
                <View className="bg-aiSoft border border-ai/30 rounded-2xl p-4">
                  <Text className="text-xs font-extrabold text-ai mb-1">{t('courseExam.adviceHeader')}</Text>
                  <Text className="text-xs text-textPrimary leading-5">
                    {aiExplanations.overall_advice}
                  </Text>
                </View>
              )}

              {aiExplanations.explanations?.map((item, idx) => (
                <View key={idx} className="bg-surfaceSubtle rounded-2xl p-4 border border-border gap-2">
                  <Text className="text-xs font-extrabold text-primary leading-5">
                    {t('toeicExam.question')} {item.question_number}: {item.question_text}
                  </Text>
                  <View className="flex-row gap-3 py-1">
                    <Text className="text-xs text-error font-bold">
                      {t('courseExam.yourChoice')}{item.user_selected}
                    </Text>
                    <Text className="text-xs text-success font-bold">
                      {t('courseExam.correctChoice')}{item.correct_answer}
                    </Text>
                  </View>
                  <View className="bg-errorSoft p-3 rounded-xl border border-error/25">
                    <Text className="text-[11px] text-textPrimary leading-4">
                      <Text className="font-extrabold text-error">{t('courseExam.whyWrong')}</Text>
                      {item.why_wrong}
                    </Text>
                  </View>
                  <View className="bg-successSoft p-3 rounded-xl border border-success/25">
                    <Text className="text-[11px] text-textPrimary leading-4">
                      <Text className="font-extrabold text-success">{t('courseExam.correctExplanation')}</Text>
                      {item.why_correct}
                    </Text>
                  </View>
                  {item.recommended_topic ? (
                    <Text className="text-[11px] text-textTertiary italic">
                      {t('courseExam.recommendedTopic')}{item.recommended_topic}
                    </Text>
                  ) : null}
                </View>
              ))}
            </View>
          </AppModal>
        )}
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

  const speakingSub = skillSubmissions.find((item) => item.skill === 'SPEAKING')
  const writingSub = skillSubmissions.find((item) => item.skill === 'WRITING')
  const speakingProfileWithTimers = skillProfiles.speaking as
    | CourseSkillProfileWithTimers
    | undefined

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
        progressText: speakingSub
          ? isVi
            ? 'Đã nộp'
            : 'Submitted'
          : isVi
            ? 'Đang làm'
            : 'In progress',
      }
    }
    return {
      key,
      label: 'Writing',
      progressText: writingSub
        ? isVi
          ? 'Đã nộp'
          : 'Submitted'
        : isVi
          ? 'Đang làm'
          : 'In progress',
    }
  })

  const ungradedRequiredSkills = requiredAssessmentSkills(skillPrompts).filter(
    (skill) =>
      !skillSubmissions.some(
        (item) =>
          item.skill === skill &&
          (item.status === 'AI_GRADED' || item.status === 'TEACHER_REVIEWED'),
      ),
  )
  const displayMissingSkills =
    missingSkills.length > 0 ? missingSkills : ungradedRequiredSkills
  const hasTeacherHandoff = skillSubmissions.some((item) =>
    ['REVIEW_REQUIRED', 'WAITING_TEACHER', 'TEACHER_GRADING'].includes(item.status),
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
    if (!hasWriting || !speakingSub || awaitingGrading) return
    showConfirm({
      title: isVi ? 'Chuyển sang phần Writing?' : 'Proceed to Writing?',
      message: isVi
        ? 'Bài Speaking đã được ghi nhận và hệ thống vẫn tiếp tục chấm tự động. Sau khi chuyển sang Writing, bạn sẽ không thể quay lại phần Speaking.'
        : 'Your Speaking submission is recorded and continues grading in the background. Once you move to Writing, you cannot return to Speaking.',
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
    if (questions.length === 0 || !hasAccess || isSubmitting || (!isExerciseMode && !sessionId)) return
    const missing = missingRequiredAssessmentSkills(skillPrompts, skillSubmissions).filter((skill) => {
      const handle = skill === 'SPEAKING' ? speakingSubmitRef.current : writingSubmitRef.current
      return !handle?.hasDraft()
    })
    if (!isExerciseMode && (!isTimerReady || timeLeft > 0) && !awaitingGrading && missing.length > 0) {
      const missingNames = missing.map((s) => skillLabel(s, isVi)).join(', ')
      let guidanceMsg = isVi
        ? `Hãy hoàn thành và nộp bài ${missingNames} trước khi nộp kết quả tổng.`
        : `Please complete and submit ${missingNames} before submitting the exam.`
      if (activeStageKey === 'MCQ' && nextStageDisplayName) {
        guidanceMsg = isVi
          ? `Hãy hoàn thành Trắc nghiệm và bấm "Hoàn thành Trắc nghiệm & sang ${nextStageDisplayName}" để làm tiếp phần ${missingNames}.`
          : `Finish MCQ and tap "Complete Quiz & Go to ${nextStageDisplayName}" to complete ${missingNames} first.`
      } else if (activeStageKey === 'SPEAKING' && speakingSub && hasWriting && !writingSub) {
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
        isUrgent={isTimerReady && timeLeft <= 300}
        isCritical={isTimerReady && timeLeft <= 60}
        answeredCount={answeredCount}
        totalQuestions={questions.length}
        submitLabel={t('courseExam.submitExamBtn')}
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
          isPlaying={isAudioPlaying}
          currentTime={audioStatus.currentTime}
          duration={audioStatus.duration}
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
                    ? 'Bài thi được giữ ở trạng thái chờ cho đến khi các kỹ năng bắt buộc có điểm hợp lệ. Kết quả tổng sẽ tự cập nhật khi đủ điểm.'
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
                      ? 'Một phần bài nộp đã chuyển sang giảng viên chấm. Bạn có thể rời trang và sẽ nhận thông báo khi có đủ điểm.'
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
            minWords={skillProfiles.writing?.min_words}
            maxWords={skillProfiles.writing?.max_words}
            isVi={isVi}
            onStart={() => setShowStageIntro(false)}
          />
        ) : null}

        {hasSkillSection && sessionId ? (
          <>
            {hasSpeaking && skillPrompts.speaking ? (
              <View style={{ display: showSpeakingStage ? 'flex' : 'none' }}>
                <CourseSkillAssessment
                  key={`${sessionId}:SPEAKING`}
                  courseId={courseId}
                  sessionId={sessionId}
                  skill="SPEAKING"
                  prompt={skillPrompts.speaking}
                  profile={speakingProfileWithTimers}
                  initial={speakingSub}
                  locked={awaitingGrading || (isTimerReady && timeLeft <= 0)}
                  isActive={!awaitingGrading && activeStageKey === 'SPEAKING' && !showStageIntro}
                  submitHandleRef={speakingSubmitRef}
                  onResult={(result) =>
                    setSkillSubmissions((previous) => [
                      ...previous.filter((item) => item.skill !== 'SPEAKING'),
                      result,
                    ])
                  }
                />

                {!awaitingGrading &&
                !showStageIntro &&
                activeStageKey === 'SPEAKING' &&
                speakingSub != null ? (
                  hasWriting ? (
                    <View className="mt-2 rounded-2xl border border-success/35 bg-successSoft p-4 gap-3">
                      <Text className="text-xs font-bold text-success leading-5">
                        {isVi
                          ? 'Đã ghi nhận bài nộp Speaking. Bạn có thể chuyển sang phần Writing ngay bây giờ trong lúc hệ thống xử lý điểm.'
                          : 'Speaking submission recorded. You can advance to Writing now while grading continues.'}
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
                          ? 'Bạn đã hoàn tất tất cả các phần thi. Nhấn nút bên dưới để nộp bài kiểm tra.'
                          : 'All sections are complete. Tap below to submit your exam.'}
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
                <CourseSkillAssessment
                  key={`${sessionId}:WRITING`}
                  courseId={courseId}
                  sessionId={sessionId}
                  skill="WRITING"
                  prompt={skillPrompts.writing}
                  profile={skillProfiles.writing}
                  initial={writingSub}
                  locked={awaitingGrading || (isTimerReady && timeLeft <= 0)}
                  isActive={!awaitingGrading && activeStageKey === 'WRITING' && !showStageIntro}
                  submitHandleRef={writingSubmitRef}
                  keyboardVisible={keyboardVisible}
                  onWritingFocus={() => scrollWritingIntoView(true)}
                  onWritingContentSizeChange={() => {
                    if (keyboardVisible) scrollWritingIntoView(false, 40)
                  }}
                  onDismissKeyboard={dismissKeyboard}
                  onResult={(result) =>
                    setSkillSubmissions((previous) => [
                      ...previous.filter((item) => item.skill !== 'WRITING'),
                      result,
                    ])
                  }
                />

                {!awaitingGrading &&
                !showStageIntro &&
                activeStageKey === 'WRITING' &&
                writingSub != null ? (
                  <View className="mt-2 rounded-2xl border border-success/35 bg-successSoft p-4 gap-3">
                    <Text className="text-xs font-bold text-success leading-5">
                      {isVi
                        ? 'Bạn đã hoàn tất tất cả các phần thi. Nhấn nút bên dưới để nộp bài kiểm tra.'
                        : 'All sections are complete. Tap below to submit your exam.'}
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
              imageUrl={currentQuestion.imageUrl}
              options={currentQuestion.options}
              selectedOption={answers[currentQuestion.questionNumber]}
              isFlagged={Boolean(flaggedQuestions[currentQuestion.questionNumber])}
              listeningMaskMode={getListeningMaskMode({
                partNumber: currentQuestion.partNumber,
                skillType: currentQuestion.skillType,
                hasAudio: Boolean(questionAudio),
                hasImage: Boolean(currentQuestion.imageUrl),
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
