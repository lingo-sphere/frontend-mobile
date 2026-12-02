// Màn hình thi tốt nghiệp, kiểm tra vượt cấp và làm bài Post-mini Test cuối chương kèm trợ lý AI giải thích lỗi sai
import { CourseSkillAssessment } from '@/features/courses/components/CourseSkillAssessment'
import type { CourseSkillSubmission } from '@/features/courses/services/course.service'
import { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import i18n from '@/i18n/i18n.config'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import { Image as ExpoImage } from 'expo-image'
import { useLocalSearchParams, useRouter, usePreventRemove } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAudioPlayer } from 'expo-audio'
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Bot,
  BookOpen,
  LayoutGrid,
  Lock,
  Volume2,
} from 'lucide-react-native'
import {
  useCourseDetailQuery,
  useCourseEnrollmentStatusQuery,
  useUserEnrollments,
} from '@/features/courses/hooks/use.courses.query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { courseService } from '@/features/courses/services/course.service'
import { theme } from '@/styles/theme'
import { AppModal } from '@/components/ui/modal/app.modal'
import { AppBottomSheet } from '@/components/ui/modal/app.bottom.sheet'
import { showToast, showConfirm } from '@/components/ui/feedback/feedback.service'
import { resolveMediaUrl } from '@/lib/media.utils'

interface QuestionItem {
  id: string
  questionNumber: number
  questionText: string
  options: Array<{ key: string; text: string }>
  correctAnswer?: string
  explanation?: string
  category?: string
  imageUrl?: string
  audioUrl?: string
}

function parseOption(opt: unknown, optIdx: number): { key: string; text: string } {
  const fallbackKey = String.fromCharCode(65 + optIdx)
  if (typeof opt === 'string') {
    return { key: fallbackKey, text: opt }
  }
  if (opt && typeof opt === 'object') {
    const o = opt as Record<string, unknown>
    const key = typeof o.key === 'string' && o.key.trim() ? o.key.trim() : fallbackKey
    let text = ''
    if (typeof o.text === 'string') {
      text = o.text
    } else if (typeof o.text_en === 'string') {
      text = o.text_en
    } else if (typeof o.text_vi === 'string') {
      text = o.text_vi
    } else if (typeof o.content === 'string') {
      text = o.content
    } else if (typeof o.title === 'string') {
      text = o.title
    } else if (typeof o.label === 'string') {
      text = o.label
    } else if (typeof o.value === 'string') {
      text = o.value
    } else if (o.text && typeof o.text === 'object') {
      const sub = o.text as Record<string, unknown>
      text = String(sub.en || sub.vi || sub.text || '')
    } else {
      text = String(o.text ?? '')
    }
    return { key, text }
  }
  return { key: fallbackKey, text: String(opt ?? '') }
}

function parseQuestionText(raw: unknown, defaultIndex: number): string {
  if (typeof raw === 'string') return raw
  if (raw && typeof raw === 'object') {
    const o = raw as Record<string, unknown>
    return String(o.text || o.title || o.content || o.question_text || o.question || i18n.t('courseExam.questionFallback', { index: defaultIndex }))
  }
  return i18n.t('courseExam.questionFallback', { index: defaultIndex })
}

export default function CourseExamScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const params = useLocalSearchParams<{ courseId: string; moduleId?: string; type?: string }>()
  const courseId = params.courseId || ''
  const moduleId = params.moduleId || ''
  const examType = params.type || 'final-test'

  const { data: course, isLoading } = useCourseDetailQuery(courseId)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const { isEnrolled: checkIsEnrolledByList } = useUserEnrollments(isAuthenticated)
  const isEnrolledInList = checkIsEnrolledByList(courseId) || (course?.slug ? checkIsEnrolledByList(course.slug) : false)
  const { data: enrollmentStatusRes, isLoading: isEnrollmentLoading } = useCourseEnrollmentStatusQuery(
    courseId,
    isAuthenticated && !isEnrolledInList
  )
  const isEnrolled = isEnrolledInList || Boolean(enrollmentStatusRes?.is_enrolled)
  const isFree = !course?.price || course.price === 0
  const hasAccess = isEnrolled || isFree

  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [timeLeft, setTimeLeft] = useState(45 * 60)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isPaletteVisible, setIsPaletteVisible] = useState(false)
  const [examResult, setExamResult] = useState<{
    score: number
    passed: boolean
    correctCount: number
    totalQuestions: number
  } | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [awaitingGrading, setAwaitingGrading] = useState(false)
  const [skillSubmissions, setSkillSubmissions] = useState<CourseSkillSubmission[]>([])
  const [skillPrompts, setSkillPrompts] = useState<{ speaking?: string; writing?: string }>({})
  const [skillScores, setSkillScores] = useState<Record<string, number>>({})
  useEffect(() => {
    if (isLoading || !hasAccess || !isAuthenticated) return
    let active = true
    courseService.startCourseAssessment(courseId, moduleId, examType).then(session => {
      if (!active) return
      setSessionId(session.session_id)
      setTimeLeft(Math.max(0, Math.floor((new Date(session.expires_at).getTime() - Date.now()) / 1000)))
      setAwaitingGrading(session.status !== 'IN_PROGRESS')
      setSkillSubmissions(session.skill_submissions || [])
      setSkillPrompts({ speaking: session.skill_profiles?.speaking?.task_prompt, writing: session.skill_profiles?.writing?.task_prompt })
      const restored: Record<number, string> = {}
      for (const answer of session.interim_answers || []) if (typeof answer.question_index === 'number' && typeof answer.selected_index === 'number' && answer.selected_index >= 0) restored[answer.question_index + 1] = String.fromCharCode(65 + answer.selected_index)
      setAnswers(restored)
    }).catch(error => showToast({ type: 'error', message: error instanceof Error ? error.message : t('courseExam.openSessionError') }))
    return () => { active = false }
  }, [courseId, moduleId, examType, hasAccess, isLoading, isAuthenticated])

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

  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const player = useAudioPlayer(audioUrl)

  const handlePlayAudio = (url?: string) => {
    if (!url) return
    setAudioUrl(url)
    player.replace(url)
    player.play()
  }

  const questions: QuestionItem[] = useMemo(() => {
    if (!course) return []
    const rawList: QuestionItem[] = []
    let qCount = 1

    if (
      examType === 'final-test' &&
      Array.isArray(course.final_test_questions) &&
      course.final_test_questions.length > 0
    ) {
      const finalQuestions = course.final_test_questions
      finalQuestions.forEach((q) => {
        const qText = parseQuestionText(q.question_text || (q as Record<string, unknown>).text, qCount)
        const rawOpts = q.options
        const opts = Array.isArray(rawOpts)
          ? rawOpts.map((opt, optIdx) => parseOption(opt, optIdx))
          : [
              { key: 'A', text: t('courseExam.optionDefaultText', { key: 'A' }) },
              { key: 'B', text: t('courseExam.optionDefaultText', { key: 'B' }) },
              { key: 'C', text: t('courseExam.optionDefaultText', { key: 'C' }) },
              { key: 'D', text: t('courseExam.optionDefaultText', { key: 'D' }) },
            ]

        const rawQ = q as Record<string, unknown>
        const img = rawQ.image_url || rawQ.media_url
        const aud = rawQ.audio_url

        rawList.push({
          id: String(q._id || q.id || qCount),
          questionNumber: qCount,
          questionText: qText,
          options: opts,
          correctAnswer: q.correct_answer ? String(q.correct_answer) : 'A',
          explanation: q.explanation ? String(q.explanation) : undefined,
          category: q.category ? String(q.category) : undefined,
          imageUrl: img ? resolveMediaUrl(String(img)) : undefined,
          audioUrl: aud ? resolveMediaUrl(String(aud)) : undefined,
        })
        qCount++
      })
      if (rawList.length > 0) return rawList
    }

    const allModules = course.curriculum || course.modules || []
    const targetModules = moduleId
      ? allModules.filter((m) => m._id === moduleId)
      : allModules

    targetModules.forEach((m) => {
      const specificQuestions =
        examType === 'post-mini'
          ? m.post_mini_questions
          : examType === 'challenge'
            ? m.challenge_questions
            : undefined

      if (Array.isArray(specificQuestions) && specificQuestions.length > 0) {
        specificQuestions.forEach((q) => {
          const qText = parseQuestionText(q.question_text || q.text, qCount)
          const rawOpts = q.options
          const opts = Array.isArray(rawOpts)
            ? rawOpts.map((opt, optIdx) => parseOption(opt, optIdx))
            : [
                { key: 'A', text: t('courseExam.optionDefaultText', { key: 'A' }) },
                { key: 'B', text: t('courseExam.optionDefaultText', { key: 'B' }) },
                { key: 'C', text: t('courseExam.optionDefaultText', { key: 'C' }) },
                { key: 'D', text: t('courseExam.optionDefaultText', { key: 'D' }) },
              ]

          const rawQ = q as Record<string, unknown>
          const img = rawQ.image_url || rawQ.media_url
          const aud = rawQ.audio_url

          rawList.push({
            id: String(q._id || q.id || qCount),
            questionNumber: qCount,
            questionText: qText,
            options: opts,
            correctAnswer: q.correct_answer ? String(q.correct_answer) : 'A',
            explanation: q.explanation ? String(q.explanation) : undefined,
            category: q.category ? String(q.category) : undefined,
            imageUrl: img ? resolveMediaUrl(String(img)) : undefined,
            audioUrl: aud ? resolveMediaUrl(String(aud)) : undefined,
          })
          qCount++
        })
      } else {
        (m.lessons || []).forEach((l) => {
          if (l.questions && l.questions.length > 0) {
            l.questions.forEach((q) => {
              const qText = parseQuestionText(q.question_text, qCount)
              const rawOpts = q.options
              const opts = Array.isArray(rawOpts)
                ? rawOpts.map((opt, optIdx) => parseOption(opt, optIdx))
                : [
                    { key: 'A', text: t('courseExam.optionDefaultText', { key: 'A' }) },
                    { key: 'B', text: t('courseExam.optionDefaultText', { key: 'B' }) },
                    { key: 'C', text: t('courseExam.optionDefaultText', { key: 'C' }) },
                    { key: 'D', text: t('courseExam.optionDefaultText', { key: 'D' }) },
                  ]

              const rawQ = q as unknown as Record<string, unknown>
              const img = rawQ.image_url || rawQ.media_url
              const aud = rawQ.audio_url

              rawList.push({
                id: `${qCount}`,
                questionNumber: qCount,
                questionText: qText,
                options: opts,
                correctAnswer: q.correct_answer ? String(q.correct_answer) : 'A',
                explanation: q.explanation || undefined,
                imageUrl: img ? resolveMediaUrl(String(img)) : undefined,
                audioUrl: aud ? resolveMediaUrl(String(aud)) : undefined,
              })
              qCount++
            })
          }
        })
      }
    })

    return rawList
  }, [course, moduleId, examType])

  const currentQuestion = questions[currentIndex]

  const handleSelectAnswer = (key: string) => {
    if (!currentQuestion || awaitingGrading || timeLeft <= 0) return
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.questionNumber]: key,
    }))
  }

  useEffect(() => {
    if (!sessionId || awaitingGrading || examResult) return
    const timer = setTimeout(() => {
      const payload = questions.map((q, index) => ({ question_index: index, question_id: q.id, selected_index: answers[q.questionNumber] ? answers[q.questionNumber].charCodeAt(0) - 65 : -1 }))
      courseService.syncCourseAssessment(sessionId, payload).catch(() => {})
    }, 400)
    return () => clearTimeout(timer)
  }, [answers, sessionId, questions, awaitingGrading, examResult])

  const restartAssessment = async () => {
    setIsSubmitting(true)
    try {
      const session = await courseService.startCourseAssessment(courseId, moduleId, examType, true)
      setSessionId(session.session_id)
      setAwaitingGrading(false)
      setExamResult(null)
      setAnswers({})
      setSkillSubmissions([])
      setSkillScores({})
      setSkillPrompts({ speaking: session.skill_profiles?.speaking?.task_prompt, writing: session.skill_profiles?.writing?.task_prompt })
      setTimeLeft(Math.max(0, Math.floor((new Date(session.expires_at).getTime() - Date.now()) / 1000)))
    } catch (error) { showToast({ type: 'error', message: error instanceof Error ? error.message : t('courseExam.openNewAttemptError') }) }
    finally { setIsSubmitting(false) }
  }

  const handleSubmit = async () => {
    if (questions.length === 0 || !hasAccess || isSubmitting || !sessionId) return
    if (timeLeft > 0 && !awaitingGrading && (skillPrompts.speaking || skillPrompts.writing) && ['SPEAKING', 'WRITING'].some(skill => !skillSubmissions.some(item => item.skill === skill))) {
      showToast({ type: 'info', message: t('courseExam.submitSpeakingWritingFirst') }); return
    }
    setIsSubmitting(true)
    try {
      const payload = { session_id: sessionId, answers: questions.map((q, index) => ({ question_index: index, question_id: q.id, selected_index: answers[q.questionNumber] ? answers[q.questionNumber].charCodeAt(0) - 65 : -1 })) }
      const result = examType === 'challenge' && moduleId ? await courseService.submitModuleChallenge(courseId, moduleId, payload) : examType === 'post-mini' && moduleId ? await courseService.submitModulePostMini(courseId, moduleId, payload) : await courseService.submitCourseFinalTest(courseId, payload)
      setSkillScores(result.skill_scores || {})
      if (result.assessment_status === 'AWAITING_GRADING') {
        setAwaitingGrading(true); showToast({ type: 'info', message: result.message }); return
      }
      const score = 'final_test_score' in result ? result.final_test_score : 'score' in result ? result.score : undefined
      if (typeof score !== 'number') throw new Error(t('courseExam.invalidServerResult'))
      setExamResult({ score, passed: !!result.is_passed, correctCount: result.correct_count || 0, totalQuestions: result.total_questions ?? questions.length })
    } catch (error) {
      showToast({ type: 'error', message: error instanceof Error ? error.message : t('courseExam.saveResultError') })
    } finally { setIsSubmitting(false) }
  }

  useEffect(() => {
    if (examResult || awaitingGrading || !sessionId || questions.length === 0 || !hasAccess) return
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          handleSubmit()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [examResult, questions.length, awaitingGrading, sessionId])

  const shouldPreventRemove = !examResult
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

  const handleExplainMistakes = async () => {
    const wrongList = questions
      .filter((q) => answers[q.questionNumber] !== (q.correctAnswer || 'A'))
      .map((q) => ({
        question_number: q.questionNumber,
        question_text: q.questionText,
        user_selected_answer: answers[q.questionNumber] || t('courseExam.notSelected'),
        correct_answer: q.correctAnswer || 'A',
        category: q.category || t('courseExam.grammarAndVocab'),
      }))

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
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m}:${s < 10 ? '0' : ''}${s}`
  }

  if (isLoading || isEnrollmentLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center">
        <View className="w-14 h-14 rounded-2xl bg-surface items-center justify-center border border-border/80 shadow-sm mb-3">
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
        <Text className="text-xs text-textSecondary font-semibold">{t('courseExam.preparingExam')}</Text>
      </SafeAreaView>
    )
  }

  if (course && !hasAccess) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-row items-center px-4 py-3 border-b border-border/70 bg-surface">
          <TouchableOpacity onPress={() => router.back()} className="p-1.5 rounded-xl bg-surfaceSubtle">
            <ArrowLeft size={18} color={theme.colors.textPrimary} />
          </TouchableOpacity>
          <Text className="text-sm font-extrabold text-textPrimary ml-3">{t('courseExam.courseExamTitle')}</Text>
        </View>
        <View className="flex-1 items-center justify-center p-8">
          <View className="w-16 h-16 rounded-3xl bg-warningSoft items-center justify-center mb-4 border border-warning/20">
            <Lock size={30} color={theme.colors.warning} />
          </View>
          <Text className="text-base font-extrabold text-textPrimary text-center">{t('courseExam.courseNotUnlocked')}</Text>
          <Text className="text-xs text-textSecondary text-center mt-2 max-w-[280px] leading-5">
            {t('courseExam.courseNotUnlockedDesc')}
          </Text>
          <TouchableOpacity
            className="mt-6 bg-primary px-6 py-3 rounded-2xl shadow-sm w-full max-w-[280px] items-center"
            onPress={() => router.push('/cart')}
            activeOpacity={0.85}
          >
            <Text className="text-primaryForeground text-xs font-bold">{t('courseExam.buyCourseNow')}</Text>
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

  if (questions.length === 0) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-row items-center px-4 py-3 border-b border-border/70 bg-surface">
          <TouchableOpacity onPress={() => router.back()} className="p-1.5 rounded-xl bg-surfaceSubtle">
            <ArrowLeft size={18} color={theme.colors.textPrimary} />
          </TouchableOpacity>
          <Text className="text-sm font-extrabold text-textPrimary ml-3">{t('courseExam.courseExamTitle')}</Text>
        </View>
        <View className="flex-1 items-center justify-center p-8">
          <View className="w-16 h-16 rounded-3xl bg-surfaceSubtle items-center justify-center mb-4 border border-border">
            <BookOpen size={30} color={theme.colors.textTertiary} />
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
                <CheckCircle2 size={44} color={theme.colors.success} />
              ) : (
                <XCircle size={44} color={theme.colors.error} />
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
                  : t('courseExam.finalExamResultTitle')}
            </Text>

            <View className="flex-row w-full bg-surfaceSubtle rounded-2xl py-4 mb-6 border border-border/60">
              <View className="flex-1 items-center">
                <Text className="text-2xl font-black text-primary">{examResult.score}%</Text>
                <Text className="text-xs text-textSecondary">{t('courseExam.internalScore')}</Text>
                {Object.entries(skillScores).map(([skill, score]) => <Text key={skill} className="text-xs text-textSecondary">{skill}: {score}/100</Text>)}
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

            {wrongCount > 0 && (
              <>
                <TouchableOpacity
                  className="flex-row items-center justify-center bg-indigo-600 px-5 py-3.5 rounded-2xl w-full mb-3 gap-2 shadow-sm"
                  onPress={handleExplainMistakes}
                  disabled={isLoadingAi}
                  activeOpacity={0.85}
                >
                  {isLoadingAi ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Sparkles size={17} color="#ffffff" />
                      <Text className="text-white text-xs font-bold">
                        {t('courseExam.aiTutorExplainMistakes', { count: wrongCount })}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  className="flex-row items-center justify-center bg-amber-500/15 border border-amber-500/30 px-5 py-3.5 rounded-2xl w-full mb-3 gap-2"
                  onPress={() => router.push('/practice/mistakes')}
                  activeOpacity={0.85}
                >
                  <Text className="text-amber-700 text-xs font-bold">
                    {t('courseExam.openMistakeVault', { defaultValue: 'Ôn câu sai trong Sổ tay (SRS)' })}
                  </Text>
                </TouchableOpacity>
              </>
            )}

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
            title={t("courseExam.aiTutorModalTitle")}
            subtitle={t("courseExam.aiTutorModalSubtitle")}
            icon={<Bot size={18} color={theme.colors.ai} />}
          >
            <View className="gap-3.5 pb-2">
              {aiExplanations.overall_advice && (
                <View className="bg-aiSoft border border-purple-200/80 rounded-2xl p-4">
                  <Text className="text-xs font-extrabold text-purple-900 mb-1">{t('courseExam.adviceHeader')}</Text>
                  <Text className="text-xs text-purple-800 leading-5">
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
                    <Text className="text-xs text-rose-600 font-bold">
                      {t('courseExam.yourChoice')}{item.user_selected}
                    </Text>
                    <Text className="text-xs text-emerald-600 font-bold">
                      {t('courseExam.correctChoice')}{item.correct_answer}
                    </Text>
                  </View>
                  <View className="bg-rose-500/10 p-3 rounded-xl border border-rose-500/20">
                    <Text className="text-[11px] text-rose-900 leading-4">
                      <Text className="font-extrabold">{t('courseExam.whyWrong')}</Text>
                      {item.why_wrong}
                    </Text>
                  </View>
                  <View className="bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20">
                    <Text className="text-[11px] text-emerald-900 leading-4">
                      <Text className="font-extrabold">{t('courseExam.correctExplanation')}</Text>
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

  const examTitle =
    examType === 'post-mini'
      ? 'Post-mini Test'
      : examType === 'challenge'
        ? t('courseExam.challengeHeader')
        : t('courseExam.finalExamHeader')

  const answeredCount = Object.keys(answers).length
  const progressPercent = Math.round((answeredCount / questions.length) * 100)

  const handleConfirmSubmit = () => {
    if (questions.length === 0 || !hasAccess || isSubmitting || !sessionId) return
    if (
      timeLeft > 0 &&
      !awaitingGrading &&
      (skillPrompts.speaking || skillPrompts.writing) &&
      ['SPEAKING', 'WRITING'].some((skill) => !skillSubmissions.some((item) => item.skill === skill))
    ) {
      showToast({ type: 'info', message: t('courseExam.submitSpeakingWritingFirst') })
      return
    }
    showConfirm({
      title: t('toeicExam.submitExamTitle'),
      message: t('toeicExam.submitExamMsg', {
        answered: answeredCount,
        total: questions.length,
        time: formatTimer(timeLeft),
      }),
      confirmText: t('toeicExam.submitExamConfirm'),
      cancelText: t('toeicExam.continueExam'),
      variant: 'primary',
      onConfirm: handleSubmit,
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

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity onPress={() => router.back()} className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60">
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <View className="items-center">
          <Text className="text-xs font-extrabold text-textPrimary" numberOfLines={1}>
            {examTitle}
          </Text>
          <View className="flex-row items-center mt-0.5 gap-1 bg-warningSoft/80 px-2.5 py-0.5 rounded-full border border-warning/30">
            <Clock size={11} color={theme.colors.warning} />
            <Text className="text-[11px] font-extrabold text-warning">{formatTimer(timeLeft)}</Text>
          </View>
        </View>

        <TouchableOpacity
          className="bg-primary px-3 py-1.5 rounded-xl shadow-sm"
          onPress={handleConfirmSubmit}
          disabled={isSubmitting}
          activeOpacity={0.85}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text className="text-primaryForeground text-xs font-extrabold">{t('courseExam.submitExamBtn')}</Text>
          )}
        </TouchableOpacity>
      </View>

      <View className="h-1 bg-surfaceSubtle">
        <View className="h-full bg-primary" style={{ width: `${progressPercent}%` }} />
      </View>

      <ScrollView contentContainerClassName="p-4" showsVerticalScrollIndicator={false}>
        {awaitingGrading && (
          <View className="mb-3 rounded-xl border border-warning p-3">
            <Text className="font-bold text-textPrimary">{t('courseExam.submittedAwaitingGrading')}</Text>
            <Text className="text-textSecondary">{t('courseExam.submittedAwaitingGradingDesc')}</Text>
            <TouchableOpacity disabled={isSubmitting} onPress={handleConfirmRestart} className="mt-2 p-2">
              <Text className="font-bold text-primary">{t('courseExam.restartAttempt')}</Text>
            </TouchableOpacity>
          </View>
        )}
        {sessionId && (['SPEAKING', 'WRITING'] as const).map(skill => {
          const prompt = skill === 'SPEAKING' ? skillPrompts.speaking : skillPrompts.writing
          return prompt ? <CourseSkillAssessment key={`${sessionId}:${skill}`} courseId={courseId} sessionId={sessionId} skill={skill} prompt={prompt} initial={skillSubmissions.find(item => item.skill === skill)} locked={awaitingGrading || timeLeft <= 0} onResult={result => setSkillSubmissions(previous => [...previous.filter(item => item.skill !== skill), result])} /> : null
        })}

        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center gap-1.5">
            <View className="bg-primarySoft px-2.5 py-0.5 rounded-md">
              <Text className="text-xs font-extrabold text-primary">
                {t('courseExam.questionCounter', { current: currentIndex + 1, total: questions.length })}
              </Text>
            </View>
            {currentQuestion?.category ? (
              <View className="bg-surfaceSubtle px-2 py-0.5 rounded-md">
                <Text className="text-[10px] font-semibold text-textTertiary">
                  {currentQuestion.category}
                </Text>
              </View>
            ) : null}
          </View>

          <TouchableOpacity
            className="flex-row items-center gap-1 bg-surfaceSubtle px-2.5 py-1 rounded-xl border border-border/60"
            onPress={() => setIsPaletteVisible(true)}
          >
            <LayoutGrid size={13} color={theme.colors.textSecondary} />
            <Text className="text-[11px] font-bold text-textSecondary">
              {t('courseExam.answeredCounter', { answered: answeredCount, total: questions.length })}
            </Text>
          </TouchableOpacity>
        </View>

        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
          <Text className="text-sm font-bold text-textPrimary leading-6 mb-5">
            {currentQuestion?.questionText}
          </Text>

          {currentQuestion?.imageUrl ? (
            <View className="w-full h-44 rounded-2xl mb-4 overflow-hidden bg-surfaceSubtle border border-border/60 items-center justify-center">
              <ExpoImage
                source={{ uri: currentQuestion.imageUrl }}
                style={{ width: '100%', height: '100%' }}
                contentFit="contain"
                transition={200}
                cachePolicy="memory-disk"
              />
            </View>
          ) : null}

          {currentQuestion?.audioUrl ? (
            <TouchableOpacity
              className="flex-row items-center bg-primarySoft px-3 py-1.5 rounded-xl border border-primary/20 gap-1.5 self-start mb-4"
              onPress={() => handlePlayAudio(currentQuestion.audioUrl)}
              activeOpacity={0.7}
            >
              <Volume2 size={15} color={theme.colors.primary} />
              <Text className="text-xs font-bold text-primary">{t('toeicExam.listenQuestionAudio')}</Text>
            </TouchableOpacity>
          ) : null}

          <View className="gap-2.5">
            {currentQuestion?.options.map((opt) => {
              const isSelected = answers[currentQuestion.questionNumber] === opt.key
              return (
                <TouchableOpacity
                  key={opt.key}
                  className={`flex-row items-center p-3.5 rounded-2xl border ${
                    isSelected ? 'border-primary bg-primarySoft/80' : 'border-border/70 bg-surfaceSubtle'
                  }`}
                  onPress={() => handleSelectAnswer(opt.key)}
                  activeOpacity={0.8}
                >
                  <View
                    className={`w-6 h-6 rounded-full items-center justify-center mr-3 border ${
                      isSelected ? 'border-primary bg-primary' : 'border-border bg-surface'
                    }`}
                  >
                    <Text
                      className={`text-xs font-extrabold ${
                        isSelected ? 'text-primaryForeground' : 'text-textSecondary'
                      }`}
                    >
                      {opt.key}
                    </Text>
                  </View>
                  <Text
                    className={`text-xs flex-1 leading-5 ${
                      isSelected ? 'font-bold text-primary' : 'text-textPrimary font-medium'
                    }`}
                  >
                    {typeof opt.text === 'string' ? opt.text : String(opt.text ?? '')}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>
        </View>
      </ScrollView>

      <View className="flex-row items-center justify-between p-3.5 bg-surface border-t border-border/70 gap-3">
        <TouchableOpacity
          className={`flex-row items-center px-4 py-2.5 rounded-xl bg-surfaceSubtle border border-border/70 ${
            currentIndex === 0 ? 'opacity-40' : ''
          }`}
          onPress={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
          disabled={currentIndex === 0}
          activeOpacity={0.7}
        >
          <ChevronLeft size={16} color={theme.colors.textPrimary} />
          <Text className="text-xs font-bold text-textPrimary ml-1">{t('courseExam.prevQuestion')}</Text>
        </TouchableOpacity>

        {currentIndex === questions.length - 1 ? (
          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center py-2.5 px-4 rounded-xl bg-primary shadow-sm"
            onPress={handleConfirmSubmit}
            disabled={isSubmitting}
            activeOpacity={0.85}
          >
            <Text className="text-xs font-extrabold text-primaryForeground">{t('courseExam.submitExamCard')}</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center py-2.5 px-4 rounded-xl bg-primary shadow-sm gap-1"
            onPress={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))}
            activeOpacity={0.85}
          >
            <Text className="text-xs font-extrabold text-primaryForeground">{t('courseExam.nextQuestion')}</Text>
            <ChevronRight size={16} color="#ffffff" />
          </TouchableOpacity>
        )}
      </View>

      <AppBottomSheet
        visible={isPaletteVisible}
        onClose={() => setIsPaletteVisible(false)}
        title={t("toeicExam.answerPalette")}
        subtitle={t("courseExam.questionPaletteSubtitle", { answered: answeredCount, total: questions.length })}
      >
        <View className="flex-row flex-wrap gap-2 pb-4">
          {questions.map((q, idx) => {
            const isAnswered = Boolean(answers[q.questionNumber])
            const isCurrent = idx === currentIndex
            return (
              <TouchableOpacity
                key={q.id}
                className={`w-[17%] aspect-square rounded-xl items-center justify-center border ${
                  isCurrent
                    ? 'border-2 border-primary bg-primarySoft'
                    : isAnswered
                      ? 'bg-primary border-primary'
                      : 'bg-surfaceSubtle border-border'
                }`}
                onPress={() => {
                  setCurrentIndex(idx)
                  setIsPaletteVisible(false)
                }}
                activeOpacity={0.75}
              >
                <Text
                  className={`text-xs font-extrabold ${
                    isCurrent
                      ? 'text-primary'
                      : isAnswered
                        ? 'text-white'
                        : 'text-textPrimary'
                  }`}
                >
                  {q.questionNumber}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>
      </AppBottomSheet>


    </SafeAreaView>
  )
}
