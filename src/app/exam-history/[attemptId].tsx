// Màn hình xem lại chi tiết kết quả bài kiểm tra và bài thi cho ứng dụng di động
import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import { Image as ExpoImage } from 'expo-image'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, router } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { useAudioPlayer } from 'expo-audio'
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
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { showConfirm } from '@/components/ui/feedback/feedback.service'
import { courseService } from '@/features/courses/services/course.service'
import { useExamAttemptResultQuery } from '@/features/toeic/hooks/use.toeic.query'
import { resolveMediaUrl } from '@/lib/media.utils'

interface NormalizedQuestion {
  questionNumber: number
  questionText: string
  options: Array<{ key: string; text: string }>
  selectedKey?: string
  correctKey: string
  isCorrect: boolean
  explanation?: string
  imageUrl?: string
  audioUrl?: string
}

export default function ExamAttemptDetailScreen() {
  const { t } = useTranslation()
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
  const isCourseTest = params.sourceType === 'COURSE' || attemptId.startsWith('att')
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'CORRECT' | 'INCORRECT'>('ALL')
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const player = useAudioPlayer(audioUrl)

  const handlePlayAudio = (url?: string) => {
    if (!url) return
    setAudioUrl(url)
    player.replace(url)
    player.play()
  }

  const toeicQuery = useExamAttemptResultQuery(attemptId, Boolean(!isCourseTest && attemptId))
  const courseQuery = useQuery({
    queryKey: ['course-attempt-detail', attemptId],
    queryFn: () => courseService.getCourseAttemptDetail(attemptId),
    enabled: Boolean(isCourseTest && attemptId),
    staleTime: 5 * 60 * 1000,
  })

  const isLoading = isCourseTest ? courseQuery.isLoading : toeicQuery.isLoading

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

        let userAns: string | undefined = undefined
        if (typeof qRecord.selected_option === 'string' && qRecord.selected_option.trim()) {
          userAns = qRecord.selected_option.trim().toUpperCase()
        } else if (typeof qRecord.selected_index === 'number' && qRecord.selected_index >= 0) {
          userAns = letters[qRecord.selected_index] || String(qRecord.selected_index + 1)
        }

        let correctAns = 'A'
        if (typeof qRecord.correct_answer === 'string' && qRecord.correct_answer.trim()) {
          correctAns = qRecord.correct_answer.trim().toUpperCase()
        } else if (typeof qRecord.correct_index === 'number' && qRecord.correct_index >= 0) {
          correctAns = letters[qRecord.correct_index] || String(qRecord.correct_index + 1)
        }

        const isCorrect = typeof qRecord.is_correct === 'boolean'
          ? qRecord.is_correct
          : Boolean(userAns && userAns === correctAns)

        const rawImg = qRecord.image_url || qRecord.media_url
        const rawAud = qRecord.audio_url || qRecord.media_url

        return {
          questionNumber: typeof qRecord.question_number === 'number' ? qRecord.question_number : idx + 1,
          questionText: String(qRecord.prompt || qRecord.question_text || t('courseExam.questionFallback', { index: idx + 1 })),
          options: formattedOptions,
          selectedKey: userAns,
          correctKey: correctAns,
          isCorrect,
          explanation: qRecord.explanation ? String(qRecord.explanation) : undefined,
          imageUrl: rawImg ? resolveMediaUrl(String(rawImg)) : undefined,
          audioUrl: rawAud ? resolveMediaUrl(String(rawAud)) : undefined,
        }
      })
    }

    const toeicData = toeicQuery.data as Record<string, unknown> | undefined
    const answers = Array.isArray(toeicData?.answers) ? toeicData.answers : []
    return answers.map((ansRaw: unknown, idx: number) => {
      const ans = (ansRaw as Record<string, unknown>) || {}
      const qObj = (ans.question_id as Record<string, unknown>) || {}
      const rawOpts = (ans.options || qObj.options || []) as Array<Record<string, unknown>>
      const options = Array.isArray(rawOpts)
        ? rawOpts.map((o: Record<string, unknown>, optIdx: number) => ({
            key: String(o.key || String.fromCharCode(65 + optIdx)),
            text: String(o.text_en || o.text || ''),
          }))
        : []
      const correctAns = String(ans.correct_option || qObj.correct_option || 'A').toUpperCase()
      const userAns = ans.selected_option !== undefined ? String(ans.selected_option).toUpperCase() : undefined
      const isCorrect = typeof ans.is_correct === 'boolean' ? ans.is_correct : Boolean(userAns && userAns === correctAns)
      const rawImg = qObj.image_url || qObj.media_url || ans.image_url || ans.media_url
      const rawAud = qObj.audio_url || qObj.media_url || ans.audio_url || ans.media_url
      return {
        questionNumber: (ans.question_number as number) || idx + 1,
        questionText: String(ans.question_text || qObj.question_text_en || qObj.question_text || t('courseExam.questionFallback', { index: idx + 1 })),
        options,
        selectedKey: userAns,
        correctKey: correctAns,
        isCorrect,
        explanation: typeof ans.explanation === 'string' ? ans.explanation : (typeof qObj.explanation === 'string' ? qObj.explanation : undefined),
        imageUrl: rawImg ? resolveMediaUrl(String(rawImg)) : undefined,
        audioUrl: rawAud ? resolveMediaUrl(String(rawAud)) : undefined,
      }
    })
  }, [isCourseTest, courseQuery.data, toeicQuery.data])

  const filteredQuestions = useMemo(() => {
    if (filterStatus === 'CORRECT') return normalizedQuestions.filter((q) => q.isCorrect)
    if (filterStatus === 'INCORRECT') return normalizedQuestions.filter((q) => !q.isCorrect)
    return normalizedQuestions
  }, [normalizedQuestions, filterStatus])

  const counts = useMemo(() => ({
    all: normalizedQuestions.length,
    correct: normalizedQuestions.filter((q) => q.isCorrect).length,
    incorrect: normalizedQuestions.filter((q) => !q.isCorrect).length,
  }), [normalizedQuestions])

  const courseData = courseQuery.data
  const toeicAttempt = (toeicQuery.data as Record<string, unknown> | undefined)?.attempt as Record<string, unknown> | undefined

  const title = isCourseTest
    ? params.title || (courseData?.test_type === 'final-test' ? t('examHistory.finalTest') : t('examHistory.chapterTest'))
    : params.title || (toeicAttempt?.exam_title as string) || t('examHistory.toeic')

  const scoreDisplay = isCourseTest
    ? params.score || (typeof courseData?.score === 'number' ? `${courseData.score}%` : (counts.all > 0 ? `${counts.correct}/${counts.all}` : t('common.submitted', { defaultValue: 'Submitted' })))
    : params.score || (typeof toeicAttempt?.total_scaled_score === 'number' ? `${toeicAttempt.total_scaled_score}/990` : t('common.submitted', { defaultValue: 'Submitted' }))

  const isPassed = isCourseTest
    ? (typeof courseData?.is_passed === 'boolean' ? courseData.is_passed : (params.isPassed === 'true' || (counts.all > 0 && counts.correct / counts.all >= 0.7)))
    : (typeof toeicAttempt?.is_passed === 'boolean' ? toeicAttempt.is_passed : (params.isPassed === 'true' || (counts.all > 0 && counts.correct / counts.all >= 0.5)))

  const handleRetake = () => {
    showConfirm({
      title: t('examHistory.retakeConfirmTitle'),
      message: t('examHistory.retakeConfirmMessage', { title }),
      confirmText: t('examHistory.retakeConfirmButton'),
      cancelText: t('examHistory.retakeCancelButton'),
      onConfirm: () => {
        if (isCourseTest && params.courseId) {
          router.push({
            pathname: '/course/[courseId]/exam',
            params: {
              courseId: params.courseId,
              moduleId: params.moduleId || '',
              type: params.testType || 'challenge',
            },
          })
        } else {
          const toeicExamId = ((toeicQuery.data as Record<string, unknown> | undefined)?.exam_id || toeicAttempt?.exam_id) as string | undefined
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
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center justify-between px-4 py-3 bg-surface border-b border-border/70">
        <View className="flex-row items-center flex-1 mr-2">
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-9 h-9 rounded-2xl bg-surfaceSubtle items-center justify-center border border-border/70 mr-3"
            activeOpacity={0.7}
          >
            <ArrowLeft size={18} color={theme.colors.textPrimary} />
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
          <RotateCcw size={13} color={theme.colors.primary} />
          <Text className="text-xs font-black text-primary">{t('examHistory.retake')}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="p-4 pb-12"
        showsVerticalScrollIndicator={false}
      >
        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-xs mb-4">
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center gap-2.5">
              <View className="w-12 h-12 rounded-2xl bg-primarySoft items-center justify-center">
                <Award size={24} color={theme.colors.primary} />
              </View>
              <View>
                <Text className="text-xs font-bold text-textTertiary">{t('examHistory.scoreAchieved')}</Text>
                <Text className="text-2xl font-black text-textPrimary tracking-tight">
                  {scoreDisplay}
                </Text>
              </View>
            </View>

            <View className={`px-3 py-1 rounded-full border ${isPassed ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
              <Text className={`text-xs font-black ${isPassed ? 'text-emerald-700' : 'text-rose-700'}`}>
                {isPassed ? t('examHistory.passedUpper') : t('examHistory.failedUpper')}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center justify-between pt-3 border-t border-surfaceSubtle">
            <View className="flex-row items-center gap-1.5">
              <CheckCircle2 size={15} color={theme.colors.primary} />
              <Text className="text-xs font-bold text-textPrimary">
                {t('examHistory.correctLabel', { count: counts.correct })}
              </Text>
            </View>

            <View className="flex-row items-center gap-1.5">
              <XCircle size={15} color={theme.colors.error} />
              <Text className="text-xs font-bold text-textPrimary">
                {t('examHistory.incorrectLabel', { count: counts.incorrect })}
              </Text>
            </View>

            <View className="flex-row items-center gap-1.5">
              <FileQuestion size={15} color={theme.colors.textTertiary} />
              <Text className="text-xs font-bold text-textTertiary">
                {t('examHistory.totalQuestionsCount', { count: counts.all })}
              </Text>
            </View>
          </View>
        </View>

        <View className="flex-row gap-2 mb-4">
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
              filterStatus === 'CORRECT' ? 'bg-emerald-600 border-emerald-600' : 'bg-surface border-border/80'
            }`}
            onPress={() => setFilterStatus('CORRECT')}
            activeOpacity={0.8}
          >
            <Text className={`text-xs font-black ${filterStatus === 'CORRECT' ? 'text-white' : 'text-emerald-700'}`}>
              {t('toeicExam.correct')} ({counts.correct})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            className={`flex-1 py-2 rounded-2xl items-center justify-center border active:scale-95 ${
              filterStatus === 'INCORRECT' ? 'bg-rose-600 border-rose-600' : 'bg-surface border-border/80'
            }`}
            onPress={() => setFilterStatus('INCORRECT')}
            activeOpacity={0.8}
          >
            <Text className={`text-xs font-black ${filterStatus === 'INCORRECT' ? 'text-white' : 'text-rose-700'}`}>
              Sai ({counts.incorrect})
            </Text>
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <View className="py-12 items-center justify-center">
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text className="text-xs text-textTertiary font-medium mt-3">{t('examHistory.loadingDetails')}</Text>
          </View>
        ) : filteredQuestions.length === 0 ? (
          <View className="bg-surface rounded-3xl p-8 items-center justify-center border border-border/80">
            <HelpCircle size={28} color={theme.colors.textTertiary} />
            <Text className="text-xs text-textTertiary font-medium mt-2 text-center">
              {t('examHistory.noQuestionsFilter')}
            </Text>
          </View>
        ) : (
          filteredQuestions.map((q) => {
            return (
              <View
                key={String(q.questionNumber)}
                className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs mb-3.5"
              >
                <View className="flex-row items-center justify-between mb-2.5">
                  <View className="px-2.5 py-0.5 rounded-lg bg-surfaceSubtle border border-border/60">
                    <Text className="text-xs font-black text-textPrimary">
                      {t('toeicExam.question')} {q.questionNumber}
                    </Text>
                  </View>

                  <View className={`flex-row items-center gap-1 px-2.5 py-0.5 rounded-full border ${
                    q.isCorrect ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'
                  }`}>
                    {q.isCorrect ? (
                      <>
                        <Check size={12} color={theme.colors.primary} strokeWidth={3} />
                        <Text className="text-[11px] font-bold text-emerald-700">{t('toeicExam.correct')}</Text>
                      </>
                    ) : (
                      <>
                        <X size={12} color={theme.colors.error} strokeWidth={3} />
                        <Text className="text-[11px] font-bold text-rose-700">{t('toeicExam.incorrect')}</Text>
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

                {q.audioUrl ? (
                  <TouchableOpacity
                    className="flex-row items-center bg-primarySoft px-3 py-1.5 rounded-xl border border-primary/20 gap-1.5 self-start mb-3"
                    onPress={() => handlePlayAudio(q.audioUrl)}
                    activeOpacity={0.7}
                  >
                    <Volume2 size={15} color={theme.colors.primary} />
                    <Text className="text-xs font-bold text-primary">{t('toeicExam.listenQuestionAudio')}</Text>
                  </TouchableOpacity>
                ) : null}

                <View className="gap-2 mb-3">
                  {q.options.map((opt) => {
                    const isUserChoice = q.selectedKey === opt.key
                    const isCorrectAnswer = q.correctKey === opt.key

                    let optionBg = 'bg-surfaceSubtle border-border/60'
                    let textStyle = 'text-textPrimary'
                    let badgeStyle = 'bg-white border-border/60 text-textSecondary'

                    if (isCorrectAnswer) {
                      optionBg = 'bg-emerald-50 border-emerald-300'
                      textStyle = 'text-emerald-900 font-bold'
                      badgeStyle = 'bg-emerald-600 text-white'
                    } else if (isUserChoice && !q.isCorrect) {
                      optionBg = 'bg-rose-50 border-rose-300'
                      textStyle = 'text-rose-900 font-bold'
                      badgeStyle = 'bg-rose-600 text-white'
                    }

                    return (
                      <View
                        key={opt.key}
                        className={`flex-row items-center p-3 rounded-2xl border ${optionBg}`}
                      >
                        <View className={`w-6 h-6 rounded-lg items-center justify-center mr-2.5 ${badgeStyle}`}>
                          <Text className="text-[11px] font-black">{opt.key}</Text>
                        </View>
                        <Text className={`flex-1 text-xs ${textStyle}`}>
                          {opt.text}
                        </Text>
                        {isCorrectAnswer ? (
                          <CheckCircle2 size={16} color={theme.colors.primary} />
                        ) : isUserChoice && !q.isCorrect ? (
                          <XCircle size={16} color={theme.colors.error} />
                        ) : null}
                      </View>
                    )
                  })}
                </View>

                {q.explanation ? (
                  <View className="bg-amber-500/10 rounded-2xl p-3 border border-amber-500/20 flex-row items-start gap-2">
                    <Lightbulb size={16} color={theme.colors.warning} style={{ marginTop: 1 }} />
                    <View className="flex-1">
                      <Text className="text-[11px] font-bold text-amber-800 mb-0.5">
                        {t('toeicExam.detailedExplanation')}:
                      </Text>
                      <Text className="text-[11px] text-amber-950 leading-relaxed">
                        {q.explanation}
                      </Text>
                    </View>
                  </View>
                ) : null}
              </View>
            )
          })
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
