import { ExamSkillReview } from '@/components/exam/exam.skill.review'
import { ToeicEstimateCard } from '@/components/exam/toeic.estimate'
import { examScoreSummary, extractQuestionMediaUrls, formatExamDuration, isExamSkillAnswer } from '@/features/toeic/lib/exam.review'
import { CourseSkillFeedback } from '@/features/courses/components/course.skill.feedback'
import type { CourseSkillSubmission } from '@/features/courses/services/course.service'
// Màn hình xem lại chi tiết kết quả bài kiểm tra khóa học và bài thi TOEIC chuẩn ETS cho ứng dụng di động
import { useState, useMemo, useRef, useCallback, useEffect, type ComponentRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native'
import { Image as ExpoImage } from 'expo-image'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, router } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  HelpCircle,
  RotateCcw,
  Lightbulb,
  Award,
  FileQuestion,
  Check,
  X,
  Volume2,
  Square,
  Headphones,
  BookOpen,
  Mic,
  PenLine,
  MessageCircle,
  Clock,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { showConfirm } from '@/components/ui/feedback/feedback.service'
import { courseService } from '@/features/courses/services/course.service'
import { useExamAttemptResultQuery } from '@/features/toeic/hooks/use.toeic.query'
import { getErrorStatus } from '@/services/api.client'
import { AttemptQuestionNavigator } from '@/components/exam/attempt.question.navigator'
import { CourseQuestionAiExplain } from '@/features/courses/components/course.question.ai.explain'
import { CourseAttemptExtras } from '@/features/courses/components/course.attempt.extras'

interface NormalizedQuestion {
  questionNumber: number
  questionText: string
  options: Array<{ key: string; text: string }>
  selectedKey?: string
  correctKey: string
  isCorrect: boolean
  isSkipped?: boolean
  explanation?: string
  imageUrl?: string
  audioUrl?: string
}

// Quy đổi đáp án (chỉ số, chữ cái hoặc nội dung) về key của phương án tương ứng
function resolveOptionKey(
  options: Array<{ key: string; text: string }>,
  index: unknown,
  value: unknown,
): string | undefined {
  if (typeof index === 'number' && index >= 0 && options[index]) return options[index].key
  if (value === undefined || value === null) return undefined
  const raw = String(value).trim()
  if (!raw) return undefined
  const upper = raw.toUpperCase()
  const byKey = options.find((o) => o.key.toUpperCase() === upper)
  if (byKey) return byKey.key
  const lower = raw.toLowerCase()
  const byText = options.find((o) => o.text.trim().toLowerCase() === lower)
  if (byText) return byText.key
  if (/^\d+$/.test(raw) && options[Number(raw)]) return options[Number(raw)].key
  return upper.length === 1 ? upper : undefined
}

export default function ExamAttemptDetailScreen() {
  const { t } = useTranslation()
  const { colors, isDark } = useTheme()
  const params = useLocalSearchParams<{
    attemptId: string
    sourceType?: string
    testType?: string
    courseId?: string
    moduleId?: string
    title?: string
    score?: string
    scoreVal?: string
    correct?: string
    total?: string
    isPassed?: string
    submittedAt?: string
    duration?: string
  }>()

  const attemptId = params.attemptId || ''
  const explicitSource = params.sourceType?.toUpperCase()
  const isExplicitCourse = explicitSource === 'COURSE' || attemptId.startsWith('att')
  const isExplicitToeic = explicitSource === 'TOEIC'
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'CORRECT' | 'INCORRECT' | 'SKIPPED'>('ALL')
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView> | null>(null)
  const questionsContainerYRef = useRef(0)
  const questionOffsetsRef = useRef<Record<number, number>>({})

  const { playUrl, stop: stopAudio, isPlaying: isAudioPlaying, status: audioStatus } = useImperativeAudioPlayer()
  // Câu đang phát audio; null khi không phát
  const [playingQuestion, setPlayingQuestion] = useState<number | null>(null)
  const audioStartedRef = useRef(false)

  useEffect(() => {
    if (playingQuestion === null) return
    if (isAudioPlaying) {
      audioStartedRef.current = true
      return
    }
    // Đã từng phát mà giờ dừng (hết bài / lỗi) thì trả nút về trạng thái nghe
    if (audioStartedRef.current || audioStatus.didJustFinish) {
      audioStartedRef.current = false
      setPlayingQuestion(null)
    }
  }, [isAudioPlaying, audioStatus.didJustFinish, playingQuestion])

  const handleToggleAudio = (questionNumber: number, url?: string) => {
    if (!url) return
    if (playingQuestion === questionNumber) {
      stopAudio()
      audioStartedRef.current = false
      setPlayingQuestion(null)
      return
    }
    stopAudio()
    audioStartedRef.current = false
    setPlayingQuestion(questionNumber)
    void playUrl(url)
  }

  const toeicQuery = useExamAttemptResultQuery(attemptId, Boolean(!isExplicitCourse && attemptId))
  const toeicErrorStatus = toeicQuery.error ? getErrorStatus(toeicQuery.error) : undefined
  // Nếu không có sourceType và ID dạng 24-hex không tìm thấy ở TOEIC (404), tự động fallback sang chi tiết bài kiểm tra khóa học.
  const shouldFallbackToCourse = Boolean(
    !isExplicitCourse &&
      !isExplicitToeic &&
      attemptId &&
      toeicQuery.isError &&
      (toeicErrorStatus === 404 || toeicErrorStatus === 400 || !toeicQuery.data),
  )

  const courseQuery = useQuery({
    queryKey: ['course-attempt-detail', attemptId],
    queryFn: () => courseService.getCourseAttemptDetail(attemptId),
    enabled: Boolean(attemptId && (isExplicitCourse || shouldFallbackToCourse)),
    staleTime: 5 * 60 * 1000,
    refetchOnMount: 'always',
    refetchInterval: (query) => {
      const data = query.state.data
      if (!data) return false
      if (['AWAITING_GRADING', 'FINALIZING'].includes(String(data.assessment_status || ''))) {
        return 5000
      }
      const hasPendingSubmission =
        Array.isArray(data.skill_submissions) &&
        data.skill_submissions.some((item) =>
          ['PENDING', 'PROCESSING'].includes(String(item.status || '').toUpperCase()),
        )
      return hasPendingSubmission ? 5000 : false
    },
  })

  const isCourseTest = isExplicitCourse || (shouldFallbackToCourse && !toeicQuery.data)
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = useCallback(async () => {
    if (!attemptId) return
    setRefreshing(true)
    try {
      if (isCourseTest) {
        await courseQuery.refetch()
      } else {
        await toeicQuery.refetch()
      }
    } finally {
      setRefreshing(false)
    }
  }, [attemptId, isCourseTest, courseQuery, toeicQuery])
  const isLoading = isExplicitCourse
    ? courseQuery.isLoading
    : toeicQuery.isLoading || (shouldFallbackToCourse && courseQuery.isLoading)
  const activeError = isCourseTest ? courseQuery.error : toeicQuery.error

  const normalizedQuestions = useMemo<NormalizedQuestion[]>(() => {
    if (isCourseTest) {
      const data = courseQuery.data
      const rawQuestions = Array.isArray(data?.questions) ? data.questions : []
      const letters = ['A', 'B', 'C', 'D', 'E', 'F']
      return rawQuestions.map((q, idx) => {
        const qRecord = q as Record<string, unknown>
        const rawOptions = qRecord.options
        const formattedOptions: Array<{ key: string; text: string }> = []
        if (Array.isArray(rawOptions)) {
          rawOptions.forEach((opt, optIdx) => {
            const letter = letters[optIdx] || String(optIdx + 1)
            if (typeof opt === 'string') {
              formattedOptions.push({ key: letter, text: opt })
            } else if (opt && typeof opt === 'object') {
              const oRecord = opt as Record<string, unknown>
              formattedOptions.push({
                key: String(oRecord.key || letter),
                text: String(oRecord.text || oRecord.label || ''),
              })
            }
          })
        }

        // Backend lưu selected_option là NỘI DUNG đáp án (không phải chữ cái) nên phải quy đổi về key A/B/C/D
        const userAns = resolveOptionKey(formattedOptions, qRecord.selected_index, qRecord.selected_option)
        const correctAns =
          resolveOptionKey(formattedOptions, qRecord.correct_index, qRecord.correct_answer) || 'A'

        const isCorrect = typeof qRecord.is_correct === 'boolean'
          ? qRecord.is_correct
          : Boolean(userAns && userAns === correctAns)

        const media = extractQuestionMediaUrls(qRecord)
        const explanation = String(
          qRecord.explanation_vi || qRecord.explanation_en || qRecord.explanation || '',
        ).trim()

        return {
          questionNumber: typeof qRecord.question_number === 'number' ? qRecord.question_number : idx + 1,
          questionText: String(qRecord.prompt || qRecord.question_text || t('courseExam.questionFallback', { index: idx + 1 })),
          options: formattedOptions,
          selectedKey: userAns,
          correctKey: correctAns,
          isCorrect,
          isSkipped: !userAns,
          explanation: explanation || undefined,
          imageUrl: media.imageUrl,
          audioUrl: media.audioUrl,
        }
      })
    }

    const toeicData = toeicQuery.data as Record<string, unknown> | undefined
    const answers = Array.isArray(toeicData?.answers) ? toeicData.answers : []
    return answers
      .filter((raw: unknown) => raw && typeof raw === 'object' && !isExamSkillAnswer(raw as Record<string, unknown>))
      .map((ansRaw: unknown, idx: number) => {
        const ans = (ansRaw as Record<string, unknown>) || {}
        const qObj =
          ans.question_id && typeof ans.question_id === 'object'
            ? (ans.question_id as Record<string, unknown>)
            : {}
        const rawOpts = (ans.options || qObj.options || []) as Array<Record<string, unknown>>
        const options = Array.isArray(rawOpts)
          ? rawOpts.map((o: Record<string, unknown>, optIdx: number) => ({
              key: String(o.key || String.fromCharCode(65 + optIdx)),
              text: String(o.text_en || o.text || ''),
            }))
          : []
        const correctAns =
          resolveOptionKey(options, undefined, ans.correct_option ?? qObj.correct_option) || 'A'
        const userAns = resolveOptionKey(options, undefined, ans.selected_option)
        const isSkipped = !userAns
        const isCorrect =
          typeof ans.is_correct === 'boolean' ? ans.is_correct : Boolean(userAns && userAns === correctAns)
        const media = extractQuestionMediaUrls(qObj, ans)
        const explanation = String(
          qObj.explanation_vi ||
            qObj.explanation_en ||
            qObj.explanation ||
            ans.explanation_vi ||
            ans.explanation_en ||
            ans.explanation ||
            '',
        ).trim()

        return {
          questionNumber: (ans.question_number as number) || idx + 1,
          questionText: String(
            ans.question_text ||
              qObj.question_text_en ||
              qObj.question_text ||
              t('courseExam.questionFallback', { index: idx + 1 }),
          ),
          options,
          selectedKey: userAns,
          correctKey: correctAns,
          isCorrect,
          isSkipped,
          explanation: explanation || undefined,
          imageUrl: media.imageUrl,
          audioUrl: media.audioUrl,
        }
      })
  }, [isCourseTest, courseQuery.data, toeicQuery.data, t])

  const filteredQuestions = useMemo(() => {
    if (filterStatus === 'CORRECT') return normalizedQuestions.filter((q) => q.isCorrect)
    if (filterStatus === 'SKIPPED') return normalizedQuestions.filter((q) => q.isSkipped)
    if (filterStatus === 'INCORRECT') return normalizedQuestions.filter((q) => !q.isCorrect && !q.isSkipped)
    return normalizedQuestions
  }, [normalizedQuestions, filterStatus])

  const counts = useMemo(() => ({
    all: normalizedQuestions.length,
    correct: normalizedQuestions.filter((q) => q.isCorrect).length,
    incorrect: normalizedQuestions.filter((q) => !q.isCorrect && !q.isSkipped).length,
    skipped: normalizedQuestions.filter((q) => q.isSkipped).length,
  }), [normalizedQuestions])

  const courseData = courseQuery.data
  const aiCourseId = params.courseId || String((courseData as Record<string, unknown> | undefined)?.course_id || '')
  const toeicRecord = (toeicQuery.data as Record<string, unknown> | undefined) || {}
  const toeicAttempt = toeicRecord.attempt as Record<string, unknown> | undefined
  const toeicMerged = useMemo(
    () => ({ ...toeicRecord, ...(toeicAttempt || {}) }),
    [toeicRecord, toeicAttempt],
  )
  const toeicSummary = useMemo(() => examScoreSummary(toeicMerged), [toeicMerged])
  const toeicListening = Number(toeicMerged.listening_scaled_score ?? toeicMerged.listening_score ?? 0)
  const toeicReading = Number(toeicMerged.reading_scaled_score ?? toeicMerged.reading_score ?? 0)
  const teacherFeedback = String(toeicMerged.teacher_feedback || '').trim()
  const duration = (isCourseTest ? courseData?.total_time_seconds : toeicMerged.total_time_seconds)
    ?? (params.duration !== undefined ? Number(params.duration) : undefined)
  const durationLabel = formatExamDuration(duration) ?? t('examHistory.durationUnavailable')
  const isScoreManuallyEdited = Boolean(toeicMerged.is_score_manually_edited)

  const title = isCourseTest
    ? params.title || (courseData?.test_type === 'final-test' ? t('examHistory.finalTest') : t('examHistory.chapterTest'))
    : params.title || (toeicAttempt?.exam_title as string) || t('examHistory.toeic')

  const isPending = Boolean(
    isCourseTest &&
      (['AWAITING_GRADING', 'FINALIZING'].includes(String(courseData?.assessment_status || '')) ||
        (!courseData && /chờ chấm|pending|awaiting/i.test(String(params.score || '')))),
  )
  const scoreDisplay = isPending ? t('examHistory.pendingGrading') : isCourseTest
    ? (typeof courseData?.score === 'number' ? `${courseData.score}%` : params.score || '—')
    : toeicSummary.label

  const isPassed = isCourseTest
    ? (typeof courseData?.is_passed === 'boolean' ? courseData.is_passed : (params.isPassed === 'true' || (counts.all > 0 && counts.correct / counts.all >= 0.7)))
    : (typeof toeicAttempt?.is_passed === 'boolean'
        ? toeicAttempt.is_passed
        : params.isPassed === 'true' || (toeicSummary.lrTotal ?? 0) >= 450 || (counts.all > 0 && counts.correct / counts.all >= 0.5))

  const handleJumpToQuestion = (qNum: number) => {
    setFilterStatus('ALL')
    setTimeout(() => {
      const cardOffset = questionOffsetsRef.current[qNum]
      if (typeof cardOffset === 'number') {
        scrollViewRef.current?.scrollTo({
          y: Math.max(0, questionsContainerYRef.current + cardOffset - 12),
          animated: true,
        })
      }
    }, 60)
  }

  const handleRetake = () => {
    showConfirm({
      title: t('examHistory.retakeConfirmTitle'),
      message: t('examHistory.retakeConfirmMessage', { title }),
      confirmText: t('examHistory.retakeConfirmButton'),
      cancelText: t('examHistory.retakeCancelButton'),
      onConfirm: () => {
        const resolvedCourseId = params.courseId || (courseData as Record<string, unknown> | undefined)?.course_id
        if (isCourseTest && resolvedCourseId) {
          router.push({
            pathname: '/course/[courseId]/exam',
            params: {
              courseId: String(resolvedCourseId),
              moduleId: params.moduleId || String((courseData as Record<string, unknown> | undefined)?.module_id || ''),
              type:
                params.testType ||
                (typeof courseData?.test_type === 'string' ? courseData.test_type : '') ||
                'challenge',
              retry: 'true',
            },
          })
        } else {
          const toeicExamId = (toeicRecord.exam_id || toeicAttempt?.exam_id) as string | undefined
          if (toeicExamId) {
            router.push({
              pathname: '/toeic/[examId]',
              params: { examId: toeicExamId },
            })
          } else {
            router.push('/toeic')
          }
        }
      },
    })
  }

  return (
    <SafeAreaView className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'} edges={['top']}>
      <View className="flex-row items-center justify-between px-4 py-3 bg-surface border-b border-border/70">
        <View className="flex-row items-center flex-1 mr-2">
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-9 h-9 rounded-2xl bg-surfaceSubtle items-center justify-center border border-border/70 mr-3"
            activeOpacity={0.7}
          >
            <ArrowLeft size={18} color={colors.textPrimary} />
          </TouchableOpacity>
          <View className="flex-1">
            <Text className="text-[10px] font-black text-primary uppercase tracking-wider">
              {t('examHistory.details')}
            </Text>
            <Text className="text-base font-black text-textPrimary" numberOfLines={1}>
              {title}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          className="flex-row items-center gap-1 px-3 py-1.5 rounded-xl bg-primarySoft border border-primary/20 active:scale-95"
          onPress={handleRetake}
          activeOpacity={0.8}
        >
          <RotateCcw size={13} color={colors.primary} />
          <Text className="text-xs font-black text-primary">{t('examHistory.retake')}</Text>
        </TouchableOpacity>
      </View>

      <View className="flex-1 bg-background">
      <ScrollView
        ref={scrollViewRef}
        className="flex-1"
        contentContainerClassName="p-4 pb-12"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {isCourseTest && isPending ? (
          <View className="bg-amber-500/10 rounded-3xl p-4 border border-amber-500/30 mb-4 flex-row items-start gap-3">
            <ActivityIndicator size="small" color={colors.warning} style={{ marginTop: 2 }} />
            <View className="flex-1 gap-0.5">
              <Text className="text-xs font-black text-amber-700 dark:text-amber-300">
                {t('examHistory.pendingGradingTitle')}
              </Text>
              <Text className="text-[11px] font-medium text-textSecondary leading-4">
                {t('examHistory.pendingGradingDesc')}
              </Text>
            </View>
          </View>
        ) : null}

        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-xs mb-4">
          <View className="flex-row items-start justify-between gap-2 mb-4">
            <View className="flex-row items-center gap-2.5 flex-1">
              <View className="w-12 h-12 rounded-2xl bg-primarySoft items-center justify-center shrink-0">
                <Award size={24} color={colors.primary} />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-bold text-textTertiary">{t('examHistory.scoreAchieved')}</Text>
                {!isCourseTest && toeicSummary.is4Skills ? (
                  <View className="gap-1 mt-0.5">
                    <Text className="text-xl font-black text-primary tracking-tight">
                      L&R {toeicSummary.lrTotal ?? '—'} / 990
                    </Text>
                    <View className="self-start bg-aiSoft px-2.5 py-0.5 rounded-lg border border-ai/25">
                      <Text className="text-xs font-black text-ai">
                        S&W {toeicSummary.swTotal ?? '—'} / 400
                      </Text>
                    </View>
                  </View>
                ) : (
                  <Text className="text-2xl font-black text-textPrimary tracking-tight">
                    {scoreDisplay}
                  </Text>
                )}
              </View>
            </View>

            <View className={`px-3 py-1 rounded-full border shrink-0 ${isPending ? 'bg-amber-500/10 border-amber-500/30' : isPassed ? 'bg-successSoft border-success/30' : 'bg-errorSoft border-error/30'}`}>
              <Text className={`text-xs font-black ${isPending ? 'text-amber-600' : isPassed ? 'text-success' : 'text-error'}`}>
                {isPending ? t('examHistory.pendingGrading') : isPassed ? t('examHistory.passedUpper') : t('examHistory.failedUpper')}
              </Text>
            </View>
          </View>

          {!isCourseTest && Boolean(toeicQuery.data) ? (
            <View className="flex-row flex-wrap gap-2 mb-3.5">
              <View className="flex-row items-center bg-surfaceSubtle px-3 py-1.5 rounded-xl border border-border/70 gap-1.5">
                <Headphones size={13} color={colors.primary} />
                <Text className="text-xs font-bold text-textSecondary">LC:</Text>
                <Text className="text-xs font-black text-textPrimary">{toeicListening}/495</Text>
              </View>
              <View className="flex-row items-center bg-surfaceSubtle px-3 py-1.5 rounded-xl border border-border/70 gap-1.5">
                <BookOpen size={13} color={colors.streak} />
                <Text className="text-xs font-bold text-textSecondary">RC:</Text>
                <Text className="text-xs font-black text-textPrimary">{toeicReading}/495</Text>
              </View>
              {toeicSummary.speaking !== null ? (
                <View className="flex-row items-center bg-surfaceSubtle px-3 py-1.5 rounded-xl border border-border/70 gap-1.5">
                  <Text className="text-xs font-bold text-textSecondary">SP:</Text>
                  <Text className="text-xs font-black text-textPrimary">{toeicSummary.speaking}/200</Text>
                </View>
              ) : null}
              {toeicSummary.writing !== null ? (
                <View className="flex-row items-center bg-surfaceSubtle px-3 py-1.5 rounded-xl border border-border/70 gap-1.5">
                  <Text className="text-xs font-bold text-textSecondary">WR:</Text>
                  <Text className="text-xs font-black text-textPrimary">{toeicSummary.writing}/200</Text>
                </View>
              ) : null}
            </View>
          ) : null}

          <View className="flex-row items-center gap-2 mb-3 rounded-xl border border-border/70 bg-surfaceSubtle px-3 py-2.5">
            <Clock size={15} color={colors.primary} />
            <Text className="flex-1 text-xs font-bold text-textSecondary">{t('examHistory.timeSpent')}</Text>
            <Text className="text-sm font-black text-textPrimary">{durationLabel}</Text>
          </View>
          <View className="flex-row items-center justify-between pt-3 border-t border-border/60">
            <View className="flex-row items-center gap-1.5">
              <CheckCircle2 size={15} color={colors.success} />
              <Text className="text-xs font-bold text-textPrimary">
                {t('examHistory.correctLabel', { count: counts.correct })}
              </Text>
            </View>

            <View className="flex-row items-center gap-1.5">
              <XCircle size={15} color={colors.error} />
              <Text className="text-xs font-bold text-textPrimary">
                {t('examHistory.incorrectLabel', { count: counts.incorrect })}
              </Text>
            </View>

            <View className="flex-row items-center gap-1.5">
              <FileQuestion size={15} color={colors.textTertiary} />
              <Text className="text-xs font-bold text-textTertiary">
                {t('examHistory.totalQuestionsCount', { count: counts.all })}
              </Text>
            </View>
          </View>

          {!isCourseTest && teacherFeedback ? (
            <View className="mt-3.5 bg-primarySoft/60 p-3.5 rounded-2xl border border-primary/20 gap-1.5">
              <View className="flex-row items-center justify-between gap-2">
                <View className="flex-row items-center gap-1.5">
                  <MessageCircle size={15} color={colors.primary} />
                  <Text className="text-xs font-bold text-primary">
                    {t('toeicExam.teacherFeedbackTitle')}
                  </Text>
                </View>
                {isScoreManuallyEdited ? (
                  <View className="bg-primary/15 px-2 py-0.5 rounded-md border border-primary/25">
                    <Text className="text-[10px] font-bold text-primary">
                      {t('toeicExam.scoreManuallyAdjusted')}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text className="text-xs text-textSecondary leading-5">
                {teacherFeedback}
              </Text>
            </View>
          ) : null}
        </View>

        <AttemptQuestionNavigator
          items={normalizedQuestions.map((q) => ({
            questionNumber: q.questionNumber,
            status: q.isSkipped ? 'SKIPPED' : q.isCorrect ? 'CORRECT' : 'INCORRECT',
          }))}
          onSelectQuestion={handleJumpToQuestion}
        />

        <View className="flex-row flex-wrap gap-2 mb-4">
          <TouchableOpacity
            className={`flex-1 py-2 rounded-2xl items-center justify-center border active:scale-95 ${
              filterStatus === 'ALL' ? 'bg-primary border-primary' : 'bg-surface border-border/80'
            }`}
            onPress={() => setFilterStatus('ALL')}
            activeOpacity={0.8}
          >
            <Text className={`text-xs font-black ${filterStatus === 'ALL' ? 'text-white' : 'text-textSecondary'}`}>
              {t('common.all')} ({counts.all})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            className={`flex-1 py-2 rounded-2xl items-center justify-center border active:scale-95 ${
              filterStatus === 'CORRECT' ? 'bg-success border-success' : 'bg-surface border-border/80'
            }`}
            onPress={() => setFilterStatus('CORRECT')}
            activeOpacity={0.8}
          >
            <Text className={`text-xs font-black ${filterStatus === 'CORRECT' ? 'text-white' : 'text-success'}`}>
              {t('toeicExam.correct')} ({counts.correct})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            className={`flex-1 py-2 rounded-2xl items-center justify-center border active:scale-95 ${
              filterStatus === 'INCORRECT' ? 'bg-error border-error' : 'bg-surface border-border/80'
            }`}
            onPress={() => setFilterStatus('INCORRECT')}
            activeOpacity={0.8}
          >
            <Text className={`text-xs font-black ${filterStatus === 'INCORRECT' ? 'text-white' : 'text-error'}`}>
              {t('toeicExam.incorrect')} ({counts.incorrect})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            className={`flex-1 py-2 rounded-2xl items-center justify-center border active:scale-95 ${
              filterStatus === 'SKIPPED' ? 'bg-textSecondary border-textSecondary' : 'bg-surface border-border/80'
            }`}
            onPress={() => setFilterStatus('SKIPPED')}
            activeOpacity={0.8}
          >
            <Text className={`text-xs font-black ${filterStatus === 'SKIPPED' ? 'text-background' : 'text-textSecondary'}`}>
              {t('toeicExam.skipped')} ({counts.skipped})
            </Text>
          </TouchableOpacity>
        </View>

        {isCourseTest && courseData ? (
          <View className="gap-3 mb-3">
            <ToeicEstimateCard estimate={courseData.toeic_estimate} />
            {Object.entries((courseData.skill_scores || {}) as Record<string, number>).length > 0 ? (
              <View className="bg-surface rounded-[24px] p-4 border border-border/80 shadow-xs gap-3">
                <Text className="text-xs font-black uppercase tracking-wider text-textSecondary">
                  {t('examHistory.skillBreakdownTitle', { defaultValue: 'Kết quả 4 kỹ năng' })}
                </Text>
                <View className="flex-row flex-wrap gap-2.5">
                  {Object.entries((courseData.skill_scores || {}) as Record<string, number>).map(([skill, score]) => {
                    const key = skill.toUpperCase()
                    const clamped = Math.max(0, Math.min(100, Math.round(Number(score) || 0)))
                    const meta =
                      key === 'LISTENING'
                        ? { Icon: Headphones, accent: colors.primary, bgClass: 'bg-primarySoft', borderClass: 'border-primary/25', label: 'Listening' }
                        : key === 'READING'
                          ? { Icon: BookOpen, accent: colors.success, bgClass: 'bg-successSoft', borderClass: 'border-success/25', label: 'Reading' }
                          : key === 'SPEAKING'
                            ? { Icon: Mic, accent: colors.warning, bgClass: 'bg-warningSoft', borderClass: 'border-warning/25', label: 'Speaking' }
                            : { Icon: PenLine, accent: colors.ai, bgClass: 'bg-aiSoft', borderClass: 'border-ai/25', label: 'Writing' }
                    const SkillIcon = meta.Icon
                    return (
                      <View
                        key={skill}
                        className={`w-[48%] flex-grow rounded-2xl p-3 bg-surfaceSubtle border ${meta.borderClass} gap-2`}
                      >
                        <View className="flex-row items-center gap-1.5">
                          <View className={`w-7 h-7 rounded-xl ${meta.bgClass} items-center justify-center`}>
                            <SkillIcon size={14} color={meta.accent} />
                          </View>
                          <Text className="text-[11px] font-extrabold text-textSecondary uppercase flex-1" numberOfLines={1}>
                            {meta.label}
                          </Text>
                        </View>
                        <View className="flex-row items-baseline gap-1">
                          <Text className="text-xl font-black text-textPrimary">{clamped}</Text>
                          <Text className="text-xs font-semibold text-textTertiary">/100</Text>
                        </View>
                        <View className="h-1.5 w-full rounded-full bg-border/60 overflow-hidden">
                          <View
                            style={{
                              width: `${clamped}%`,
                              height: '100%',
                              backgroundColor: meta.accent,
                              borderRadius: 999,
                            }}
                          />
                        </View>
                      </View>
                    )
                  })}
                </View>
              </View>
            ) : null}
            {(Array.isArray(courseData.skill_submissions) ? courseData.skill_submissions : []).map((item: CourseSkillSubmission) => (
              <CourseSkillFeedback key={item._id} submission={item} />
            ))}
          </View>
        ) : null}
        {isCourseTest && aiCourseId && courseData && !isPending ? (
          <CourseAttemptExtras
            courseId={aiCourseId}
            testType={params.testType || String(courseData.test_type || '')}
            moduleId={params.moduleId || String((courseData as Record<string, unknown>).module_id || '')}
            isPassed={isPassed}
            questions={normalizedQuestions}
            skillScores={(courseData.skill_scores as Record<string, number> | undefined) || {}}
          />
        ) : null}
        {!isCourseTest && Array.isArray(toeicQuery.data?.answers) ? (
          <View className="mb-3">
            <ExamSkillReview answers={toeicQuery.data.answers} />
          </View>
        ) : null}
        {activeError ? (
          <TouchableOpacity
            onPress={() => void (isCourseTest ? courseQuery.refetch() : toeicQuery.refetch())}
            className="mb-3 py-2.5 px-4 rounded-2xl bg-errorSoft border border-error/30 items-center"
          >
            <Text accessibilityRole="alert" className="text-xs font-bold text-error">
              {t('common.retry')}
            </Text>
          </TouchableOpacity>
        ) : null}

        <View
          onLayout={(event) => {
            questionsContainerYRef.current = event.nativeEvent.layout.y
          }}
        >
          {isLoading ? (
            <View className="py-12 items-center justify-center">
              <ActivityIndicator size="large" color={colors.primary} />
              <Text className="text-xs text-textTertiary font-medium mt-3">{t('examHistory.loadingDetails')}</Text>
            </View>
          ) : filteredQuestions.length === 0 ? (
            <View className="bg-surface rounded-3xl p-8 items-center justify-center border border-border/80">
              <HelpCircle size={28} color={colors.textTertiary} />
              <Text className="text-xs text-textTertiary font-medium mt-2 text-center">
                {t('examHistory.noQuestionsFilter')}
              </Text>
            </View>
          ) : (
            filteredQuestions.map((q) => {
              const explanationTitleColor = isDark ? '#FCD34D' : '#92400E'

              return (
                <View
                  key={String(q.questionNumber)}
                  onLayout={(event) => {
                    questionOffsetsRef.current[q.questionNumber] = event.nativeEvent.layout.y
                  }}
                  className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs mb-3.5"
                >
                  <View className="flex-row items-center justify-between mb-2.5">
                    <View className="px-2.5 py-0.5 rounded-lg bg-surfaceSubtle border border-border/60">
                      <Text className="text-xs font-black text-textPrimary">
                        {t('toeicExam.question', { number: q.questionNumber })}
                      </Text>
                    </View>

                    <View
                      className={`flex-row items-center gap-1 px-2.5 py-0.5 rounded-full border ${
                        q.isCorrect
                          ? 'bg-successSoft border-success/30'
                          : q.isSkipped
                            ? 'bg-surfaceSubtle border-border'
                            : 'bg-errorSoft border-error/30'
                      }`}
                    >
                      {q.isCorrect ? (
                        <>
                          <Check size={12} color={colors.success} strokeWidth={3} />
                          <Text className="text-[11px] font-bold text-success">{t('toeicExam.correct')}</Text>
                        </>
                      ) : q.isSkipped ? (
                        <>
                          <HelpCircle size={12} color={colors.textSecondary} />
                          <Text className="text-[11px] font-bold text-textSecondary">{t('toeicExam.skipped')}</Text>
                        </>
                      ) : (
                        <>
                          <X size={12} color={colors.error} strokeWidth={3} />
                          <Text className="text-[11px] font-bold text-error">{t('toeicExam.incorrect')}</Text>
                        </>
                      )}
                    </View>
                  </View>

                  <Text className="text-xs font-bold text-textPrimary mb-3 leading-relaxed">
                    {q.questionText}
                  </Text>

                  {q.imageUrl ? (
                    <View className="w-full h-44 rounded-2xl mb-3 overflow-hidden bg-surfaceSubtle border border-border/60 items-center justify-center">
                      <ExpoImage
                        source={{ uri: q.imageUrl }}
                        style={{ width: '100%', height: '100%' }}
                        contentFit="contain"
                        transition={200}
                        cachePolicy="memory-disk"
                      />
                    </View>
                  ) : null}

                  {q.audioUrl ? (() => {
                    const isThisPlaying = playingQuestion === q.questionNumber
                    const duration = audioStatus.duration || 0
                    const progress =
                      isThisPlaying && duration > 0 ? Math.min(1, (audioStatus.currentTime || 0) / duration) : 0
                    return (
                      <TouchableOpacity
                        className={`flex-row items-center px-3 py-2 rounded-xl border gap-2 self-start mb-3 overflow-hidden ${
                          isThisPlaying ? 'bg-primary border-primary' : 'bg-primarySoft border-primary/20'
                        }`}
                        onPress={() => handleToggleAudio(q.questionNumber, q.audioUrl)}
                        activeOpacity={0.75}
                        accessibilityRole="button"
                        accessibilityLabel={
                          isThisPlaying ? t('toeicExam.stopAudio') : t('toeicExam.listenQuestionAudio')
                        }
                      >
                        {isThisPlaying ? (
                          <View
                            pointerEvents="none"
                            style={{
                              position: 'absolute',
                              left: 0,
                              top: 0,
                              bottom: 0,
                              width: `${progress * 100}%`,
                              backgroundColor: 'rgba(255, 255, 255, 0.18)',
                            }}
                          />
                        ) : null}
                        {isThisPlaying ? (
                          <Square size={13} color="#FFFFFF" fill="#FFFFFF" />
                        ) : (
                          <Volume2 size={15} color={colors.primary} />
                        )}
                        <Text className={`text-xs font-bold ${isThisPlaying ? 'text-white' : 'text-primary'}`}>
                          {isThisPlaying ? t('toeicExam.stopAudio') : t('toeicExam.listenQuestionAudio')}
                        </Text>
                      </TouchableOpacity>
                    )
                  })() : null}

                  <View className="flex-row flex-wrap items-center gap-2 mb-3">
                    <View
                      className={`flex-row items-center gap-1 px-2.5 py-1 rounded-lg border ${
                        q.isSkipped
                          ? 'bg-surfaceSubtle border-border'
                          : q.isCorrect
                            ? 'bg-successSoft border-success/30'
                            : 'bg-errorSoft border-error/30'
                      }`}
                    >
                      <Text className="text-[11px] font-semibold text-textSecondary">{t('toeic.yourAnswer')}:</Text>
                      <Text
                        className={`text-[11px] font-black ${
                          q.isSkipped ? 'text-textSecondary' : q.isCorrect ? 'text-success' : 'text-error'
                        }`}
                      >
                        {q.selectedKey || t('toeic.notAnswered')}
                      </Text>
                    </View>
                    {!q.isCorrect ? (
                      <View className="flex-row items-center gap-1 px-2.5 py-1 rounded-lg border bg-successSoft border-success/30">
                        <Text className="text-[11px] font-semibold text-textSecondary">{t('toeic.correctAnswer')}:</Text>
                        <Text className="text-[11px] font-black text-success">{q.correctKey}</Text>
                      </View>
                    ) : null}
                  </View>

                  <View className="gap-2 mb-3">
                    {q.options.map((opt) => {
                      const isUserChoice = q.selectedKey === opt.key
                      const isCorrectAnswer = q.correctKey === opt.key

                      let optionBg = 'bg-surfaceSubtle border-border/60'
                      let textStyle = 'text-textPrimary'
                      let badgeContainerStyle = 'bg-surface border border-border'
                      let badgeTextStyle = 'text-textSecondary'

                      if (isCorrectAnswer) {
                        optionBg = 'bg-successSoft border-success/40'
                        textStyle = 'text-textPrimary font-bold'
                        badgeContainerStyle = 'bg-success'
                        badgeTextStyle = 'text-white'
                      } else if (isUserChoice && !q.isCorrect) {
                        optionBg = 'bg-errorSoft border-error/40'
                        textStyle = 'text-error font-bold'
                        badgeContainerStyle = 'bg-error'
                        badgeTextStyle = 'text-white'
                      }

                      return (
                        <View
                          key={opt.key}
                          className={`flex-row items-center p-3 rounded-2xl border ${optionBg}`}
                        >
                          <View className={`w-6 h-6 rounded-lg items-center justify-center mr-2.5 ${badgeContainerStyle}`}>
                            <Text className={`text-[11px] font-black ${badgeTextStyle}`}>{opt.key}</Text>
                          </View>
                          <View className="flex-1">
                            <Text className={`text-xs ${textStyle}`}>{opt.text}</Text>
                            {isUserChoice ? (
                              <Text
                                className={`text-[10px] font-black mt-0.5 ${
                                  q.isCorrect ? 'text-success' : 'text-error'
                                }`}
                              >
                                {t('examHistory.yourChoiceTag')}
                              </Text>
                            ) : null}
                          </View>
                          {isCorrectAnswer ? (
                            <CheckCircle2 size={16} color={colors.success} />
                          ) : isUserChoice && !q.isCorrect ? (
                            <XCircle size={16} color={colors.error} />
                          ) : null}
                        </View>
                      )
                    })}
                  </View>

                  {q.explanation ? (
                    <View className="bg-warningSoft rounded-2xl p-3 border border-warning/30 flex-row items-start gap-2">
                      <Lightbulb size={16} color={colors.warning} style={{ marginTop: 1 }} />
                      <View className="flex-1">
                        <Text className="text-[11px] font-bold mb-0.5" style={{ color: explanationTitleColor }}>
                          {t('toeicExam.detailedExplanation')}:
                        </Text>
                        <Text className="text-[11px] text-textPrimary leading-relaxed">
                          {q.explanation}
                        </Text>
                      </View>
                    </View>
                  ) : null}

                  {isCourseTest && aiCourseId ? (
                    <CourseQuestionAiExplain
                      courseId={aiCourseId}
                      testTitle={title}
                      testType={params.testType || String(courseData?.test_type || '')}
                      questionNumber={q.questionNumber}
                      questionText={q.questionText}
                      selectedAnswer={q.options.find((o) => o.key === q.selectedKey)?.text || q.selectedKey || ''}
                      correctAnswer={q.options.find((o) => o.key === q.correctKey)?.text || q.correctKey}
                      isCorrect={q.isCorrect}
                    />
                  ) : null}
                </View>
              )
            })
          )}
        </View>
      </ScrollView>
      </View>
    </SafeAreaView>
  )
}
