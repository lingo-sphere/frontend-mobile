// Màn hình Xem lại chi tiết bài làm TOEIC, đáp án chọn, đáp án đúng và lời giải thích
import { useCallback, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native'
import { Image as ExpoImage } from 'expo-image'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, router } from 'expo-router'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Volume2,
  Lightbulb,
  Headphones,
  BookOpen,
  MessageCircle,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { useExamAttemptResultQuery } from '@/features/toeic/hooks/use.toeic.query'
import { ExamSkillReview } from '@/components/exam/exam.skill.review'
import { AttemptQuestionNavigator } from '@/components/exam/attempt.question.navigator'
import { ExamCourseRecommendations, ExamPartBreakdown } from '@/components/exam/exam.insights'
import { examWeakSkills, partBreakdownRows } from '@/features/toeic/lib/exam.breakdown'
import { examScoreSummary, extractQuestionMediaUrls, isExamSkillAnswer } from '@/features/toeic/lib/exam.review'

interface QuestionAnswerItem {
  question_number: number
  selected_option?: string
  correct_option: string
  is_correct: boolean
  is_skipped: boolean
  question_text?: string
  options?: Array<{ key: string; text: string }>
  explanation?: string
  audio_url?: string
  image_url?: string
}

function QuestionReviewCard({
  item,
  onPlayAudio,
}: {
  item: QuestionAnswerItem
  onPlayAudio: (url?: string) => void
}) {
  const { t } = useTranslation()
  const { colors } = useTheme()

  return (
    <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm">
      <View className="flex-row justify-between items-center mb-3">
        <View className="bg-primarySoft px-2.5 py-0.5 rounded-lg border border-primary/20">
          <Text className="text-xs font-black text-primary">{t('toeicExam.question', { number: item.question_number })}</Text>
        </View>

        <View>
          {item.is_correct ? (
            <View className="flex-row items-center px-2.5 py-1 rounded-full gap-1 bg-successSoft border border-success/30">
              <CheckCircle2 size={13} color={colors.success} />
              <Text className="text-[11px] font-bold text-success">{t('toeicExam.correct')}</Text>
            </View>
          ) : item.is_skipped ? (
            <View className="flex-row items-center px-2.5 py-1 rounded-full gap-1 bg-surfaceSubtle border border-border">
              <HelpCircle size={13} color={colors.textSecondary} />
              <Text className="text-[11px] font-bold text-textSecondary">{t('toeicExam.skipped')}</Text>
            </View>
          ) : (
            <View className="flex-row items-center px-2.5 py-1 rounded-full gap-1 bg-errorSoft border border-error/30">
              <XCircle size={13} color={colors.error} />
              <Text className="text-[11px] font-bold text-error">{t('toeicExam.incorrect')}</Text>
            </View>
          )}
        </View>
      </View>

      {item.image_url ? (
        <View className="w-full h-44 rounded-2xl mb-3 overflow-hidden bg-surfaceSubtle border border-border/60 items-center justify-center">
          <ExpoImage
            source={{ uri: item.image_url }}
            style={{ width: '100%', height: '100%' }}
            contentFit="contain"
            transition={200}
            cachePolicy="memory-disk"
          />
        </View>
      ) : null}

      {item.audio_url ? (
        <TouchableOpacity
          className="flex-row items-center bg-primarySoft px-3 py-1.5 rounded-xl border border-primary/20 gap-1.5 self-start mb-3"
          onPress={() => onPlayAudio(item.audio_url)}
          activeOpacity={0.7}
        >
          <Volume2 size={15} color={colors.primary} />
          <Text className="text-xs font-bold text-primary">{t('toeicExam.listenQuestionAudio')}</Text>
        </TouchableOpacity>
      ) : null}

      {item.question_text ? (
        <Text className="text-sm font-semibold text-textPrimary leading-relaxed mb-3">{item.question_text}</Text>
      ) : null}

      <View className="gap-2">
        {(item.options || [
          { key: 'A', text: t('courseExam.optionDefaultText', { key: 'A' }) },
          { key: 'B', text: t('courseExam.optionDefaultText', { key: 'B' }) },
          { key: 'C', text: t('courseExam.optionDefaultText', { key: 'C' }) },
          { key: 'D', text: t('courseExam.optionDefaultText', { key: 'D' }) },
        ]).map((opt) => {
          const isSelected = item.selected_option === opt.key
          const isCorrect = item.correct_option === opt.key
          const isWrongSelection = isSelected && !isCorrect

          return (
            <View
              key={opt.key}
              className={`flex-row items-center rounded-2xl p-3 border ${
                isCorrect
                  ? 'bg-successSoft border-success/40'
                  : isWrongSelection
                    ? 'bg-errorSoft border-error/40'
                    : 'bg-surfaceSubtle border-border/70'
              }`}
            >
              <Text
                className={`w-6 h-6 rounded-full text-center leading-6 text-xs font-black mr-2.5 ${
                  isCorrect
                    ? 'bg-success text-white'
                    : isWrongSelection
                      ? 'bg-error text-white'
                      : 'bg-surface border border-border text-textSecondary'
                }`}
              >
                {opt.key}
              </Text>
              <Text
                className={`flex-1 text-xs leading-snug ${
                  isCorrect
                    ? 'text-textPrimary font-bold'
                    : isWrongSelection
                      ? 'text-error font-bold'
                      : 'text-textPrimary'
                }`}
              >
                {opt.text}
              </Text>
            </View>
          )
        })}
      </View>

      {item.explanation ? (
        <View className="mt-3 bg-primarySoft/60 rounded-2xl p-3.5 border border-primary/20">
          <View className="flex-row items-center gap-1.5 mb-1">
            <Lightbulb size={15} color={colors.primary} />
            <Text className="text-xs font-bold text-primary">{t('toeicExam.detailedExplanation')}</Text>
          </View>
          <Text className="text-xs text-textPrimary leading-relaxed">{item.explanation}</Text>
        </View>
      ) : null}
    </View>
  )
}

export default function ExamAttemptDetailScreen() {
  const { t, i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors } = useTheme()
  const { attemptId } = useLocalSearchParams<{ attemptId: string }>()
  const { data: result, isLoading, refetch } = useExamAttemptResultQuery(attemptId || '')
  const listRef = useRef<FlatList<QuestionAnswerItem> | null>(null)
  const [filter, setFilter] = useState<'ALL' | 'CORRECT' | 'INCORRECT' | 'SKIPPED'>('ALL')
  const [refreshing, setRefreshing] = useState(false)
  const { playUrl } = useImperativeAudioPlayer()

  const handleRefresh = useCallback(async () => {
    if (!attemptId) return
    setRefreshing(true)
    try {
      await refetch()
    } finally {
      setRefreshing(false)
    }
  }, [attemptId, refetch])

  const handlePlayAudio = (url?: string) => {
    if (!url) return
    void playUrl(url)
  }

  const allAnswers = (result as Record<string, unknown>)?.answers || []
  // Câu Speaking/Writing có audio, rubric và nhận xét AI nên hiển thị bằng ExamSkillReview, không phải thẻ trắc nghiệm.
  const skillAnswers = Array.isArray(allAnswers)
    ? allAnswers.filter((a) => isExamSkillAnswer(a as Record<string, unknown>))
    : []
  const rawAnswers = Array.isArray(allAnswers)
    ? allAnswers.filter((a) => !isExamSkillAnswer(a as Record<string, unknown>))
    : []
  const answersList: QuestionAnswerItem[] = Array.isArray(rawAnswers)
    ? rawAnswers.map((a: Record<string, unknown>, idx: number) => {
        const qObj = (a.question_id && typeof a.question_id === 'object' ? (a.question_id as Record<string, unknown>) : {})
        const rawOpts = (qObj.options as Array<Record<string, unknown>>) || []
        const options = rawOpts.map((o) => ({
          key: String(o.key || ''),
          text: String(o.text_en || o.text || ''),
        }))
        const media = extractQuestionMediaUrls(qObj, a)

        return {
          question_number: (a.question_number as number) || idx + 1,
          selected_option: (a.selected_option as string) || undefined,
          correct_option: String(a.correct_option || qObj.correct_option || ''),
          is_correct: Boolean(a.is_correct),
          is_skipped: !a.selected_option,
          question_text: String(qObj.question_text_en || qObj.question_text || ''),
          options: options.length > 0 ? options : undefined,
          explanation: String(qObj.explanation_vi || qObj.explanation_en || qObj.explanation || a.explanation || ''),
          audio_url: media.audioUrl,
          image_url: media.imageUrl,
        }
      })
    : []

  const totalQuestions = answersList.length
  const correctCount = answersList.filter((a) => a.is_correct).length
  const incorrectCount = answersList.filter((a) => !a.is_correct && !a.is_skipped).length
  const skippedCount = answersList.filter((a) => a.is_skipped).length

  const resultRecord = (result as Record<string, unknown> | undefined) || {}
  const rawAttempt = resultRecord.attempt as Record<string, unknown> | undefined
  const scoreSummary = examScoreSummary({
    ...resultRecord,
    ...(rawAttempt || {}),
  })
  const lrScore = scoreSummary.lrTotal ?? 0
  const partRows = partBreakdownRows({ ...resultRecord, ...(rawAttempt || {}) })
  const weakSkills = examWeakSkills(partRows, scoreSummary.speaking, scoreSummary.writing)
  const listeningScore = (rawAttempt?.listening_scaled_score as number) ?? (resultRecord.listening_scaled_score as number) ?? 0
  const readingScore = (rawAttempt?.reading_scaled_score as number) ?? (resultRecord.reading_scaled_score as number) ?? 0
  const teacherFeedback = ((rawAttempt?.teacher_feedback || resultRecord.teacher_feedback) as string) || ''
  const isScoreManuallyEdited = Boolean(rawAttempt?.is_score_manually_edited ?? resultRecord.is_score_manually_edited)

  const attemptType = String(rawAttempt?.attempt_type ?? resultRecord.attempt_type ?? '').toUpperCase()
  const examType = String(rawAttempt?.exam_type ?? resultRecord.exam_type ?? '').toUpperCase()
  const isPlacementAttempt = Boolean(
    attemptType === 'PLACEMENT' ||
      examType === 'PLACEMENT' ||
      examType === 'DIAGNOSTIC_TEST' ||
      rawAttempt?.is_system_placement ||
      resultRecord.is_system_placement,
  )

  const filteredAnswers = answersList.filter((item) => {
    if (filter === 'ALL') return true
    if (filter === 'CORRECT') return item.is_correct
    if (filter === 'INCORRECT') return !item.is_correct && !item.is_skipped
    if (filter === 'SKIPPED') return item.is_skipped
    return true
  })

  return (
    <SafeAreaView className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'} edges={['top']}>
      <View className="flex-row items-center px-4 py-3.5 border-b border-border/70 bg-surface">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full items-center justify-center bg-surfaceSubtle border border-border/70"
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-3">
          <Text className="text-lg font-bold text-textPrimary">{t('toeicExam.examDetailTitle')}</Text>
          <Text className="text-xs text-textSecondary font-medium" numberOfLines={1}>
            {scoreSummary.is4Skills
              ? `${totalQuestions} ${isVi ? 'câu' : 'Q'} • L&R ${lrScore}/990 • S&W ${scoreSummary.swTotal ?? 0}/400`
              : t('toeicExam.examDetailSub', { total: totalQuestions, score: lrScore })}
          </Text>
        </View>
        <View className="w-10" />
      </View>

      <View className="flex-1 bg-background">
      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={colors.primary} />
          <Text className="mt-3 text-sm font-medium text-textSecondary">{t('toeic.loadingResults')}</Text>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={filteredAnswers}
          keyExtractor={(item) => String(item.question_number)}
          contentContainerClassName="p-4 gap-3 pb-16"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          onScrollToIndexFailed={({ index }) => {
            setTimeout(() => {
              listRef.current?.scrollToIndex({ index: Math.min(index, Math.max(0, filteredAnswers.length - 1)), animated: true })
            }, 150)
          }}
          ListHeaderComponent={
            <>
              <View className="bg-surface rounded-3xl p-5 border border-border/80 mb-3 shadow-sm">
                <View className="flex-row justify-between items-center gap-3">
                  <View className="gap-1.5">
                    <View className="flex-row items-baseline">
                      {scoreSummary.is4Skills ? (
                        <Text className="text-xs font-extrabold text-primary mr-1.5">L&R</Text>
                      ) : null}
                      <Text className="text-4xl font-black text-primary">{lrScore}</Text>
                      <Text className="text-base font-bold text-textSecondary ml-1">/990</Text>
                    </View>
                    {scoreSummary.is4Skills ? (
                      <View className="flex-row items-baseline bg-aiSoft px-3 py-1 rounded-xl border border-ai/25 self-start">
                        <Text className="text-xs font-extrabold text-ai mr-1.5">S&W</Text>
                        <Text className="text-lg font-black text-ai">{scoreSummary.swTotal ?? 0}</Text>
                        <Text className="text-xs font-bold text-ai ml-0.5">/400</Text>
                      </View>
                    ) : null}
                  </View>
                  <View className="gap-2">
                    <View className="flex-row items-center bg-surfaceSubtle px-3 py-1.5 rounded-xl border border-border/70 gap-1.5">
                      <Headphones size={14} color={colors.primary} />
                      <Text className="text-xs font-bold text-textSecondary">LC:</Text>
                      <Text className="text-xs font-black text-textPrimary">{listeningScore}/495</Text>
                    </View>
                    <View className="flex-row items-center bg-surfaceSubtle px-3 py-1.5 rounded-xl border border-border/70 gap-1.5">
                      <BookOpen size={14} color={colors.streak} />
                      <Text className="text-xs font-bold text-textSecondary">RC:</Text>
                      <Text className="text-xs font-black text-textPrimary">{readingScore}/495</Text>
                    </View>
                    {scoreSummary.speaking !== null ? (
                      <View className="flex-row items-center bg-surfaceSubtle px-3 py-1.5 rounded-xl border border-border/70 gap-1.5">
                        <Text className="text-xs font-bold text-textSecondary">SP:</Text>
                        <Text className="text-xs font-black text-textPrimary">{scoreSummary.speaking}/200</Text>
                      </View>
                    ) : null}
                    {scoreSummary.writing !== null ? (
                      <View className="flex-row items-center bg-surfaceSubtle px-3 py-1.5 rounded-xl border border-border/70 gap-1.5">
                        <Text className="text-xs font-bold text-textSecondary">WR:</Text>
                        <Text className="text-xs font-black text-textPrimary">{scoreSummary.writing}/200</Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                <View className="h-[1px] bg-border/80 my-3.5" />

                <View className="flex-row justify-around">
                  <View className="items-center">
                    <Text className="text-lg font-black text-success">
                      {correctCount}
                    </Text>
                    <Text className="text-xs font-medium text-textSecondary mt-0.5">{t('toeicExam.correct')}</Text>
                  </View>
                  <View className="items-center">
                    <Text className="text-lg font-black text-error">
                      {incorrectCount}
                    </Text>
                    <Text className="text-xs font-medium text-textSecondary mt-0.5">{t('toeicExam.incorrect')}</Text>
                  </View>
                  <View className="items-center">
                    <Text className="text-lg font-black text-textSecondary">
                      {skippedCount}
                    </Text>
                    <Text className="text-xs font-medium text-textSecondary mt-0.5">{t('toeicExam.skipped')}</Text>
                  </View>
                </View>

                {teacherFeedback ? (
                  <View className="mt-3.5 bg-primarySoft/60 p-3.5 rounded-2xl border border-primary/20 gap-1.5">
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-1.5">
                        <MessageCircle size={15} color={colors.primary} />
                        <Text className="text-xs font-bold text-primary">
                          {t('toeicExam.teacherFeedbackTitle')}
                        </Text>
                      </View>
                      {isScoreManuallyEdited && (
                        <View className="bg-primary/15 px-2 py-0.5 rounded-md border border-primary/25">
                          <Text className="text-[10px] font-bold text-primary">
                            {t('toeicExam.scoreManuallyAdjusted')}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text className="text-xs text-textSecondary leading-5">
                      {teacherFeedback}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View className="mb-3 gap-3">
                <ExamPartBreakdown rows={partRows} />
                <ExamCourseRecommendations
                  enabled={!isLoading && lrScore > 0}
                  scores={{ total: lrScore, listening: listeningScore, reading: readingScore, speaking: scoreSummary.speaking }}
                  weakSkills={weakSkills}
                />
              </View>

              {skillAnswers.length > 0 ? (
                <View className="mb-3">
                  <ExamSkillReview answers={skillAnswers} />
                </View>
              ) : null}

              {(incorrectCount > 0 || skippedCount > 0) && !isPlacementAttempt && (
                <TouchableOpacity
                  onPress={() => router.push('/practice/mistakes')}
                  className="mb-3 bg-primary/10 border border-primary/25 rounded-2xl px-4 py-3 flex-row items-center justify-between"
                  activeOpacity={0.8}
                >
                  <View className="flex-1 mr-2">
                    <Text className="text-xs font-black text-primary">
                      {t('toeicExam.reviewMistakesSrsTitle', { defaultValue: 'Ôn câu sai với Sổ tay lỗi sai (SRS)' })}
                    </Text>
                    <Text className="text-[11px] text-textSecondary mt-0.5">
                      {t('toeicExam.reviewMistakesSrsDesc', { defaultValue: 'Các câu sai từ bài thi đã được lưu tự động để ôn tập ngắt quãng.' })}
                    </Text>
                  </View>
                  <Text className="text-xs font-black text-primary">
                    {t('common.practiceNow', { defaultValue: 'Ôn ngay →' })}
                  </Text>
                </TouchableOpacity>
              )}

              <AttemptQuestionNavigator
                items={answersList.map((q) => ({
                  questionNumber: q.question_number,
                  status: q.is_skipped ? 'SKIPPED' : q.is_correct ? 'CORRECT' : 'INCORRECT',
                }))}
                onSelectQuestion={(qNum) => {
                  setFilter('ALL')
                  const idx = answersList.findIndex((q) => q.question_number === qNum)
                  if (idx >= 0) {
                    setTimeout(() => {
                      listRef.current?.scrollToIndex({ index: idx, animated: true, viewPosition: 0.1 })
                    }, 60)
                  }
                }}
              />

              <View className="flex-row flex-wrap gap-2 mb-3">
                {[
                  { key: 'ALL', label: `${t('toeicExam.all')} (${totalQuestions})` },
                  { key: 'CORRECT', label: `${t('toeicExam.correct')} (${correctCount})` },
                  { key: 'INCORRECT', label: `${t('toeicExam.incorrect')} (${incorrectCount})` },
                  { key: 'SKIPPED', label: `${t('toeicExam.skipped')} (${skippedCount})` },
                ].map((tab) => {
                  const isSelected = filter === tab.key
                  return (
                    <TouchableOpacity
                      key={tab.key}
                      className={`px-3.5 py-1.5 rounded-full border transition-all ${
                        isSelected
                          ? 'bg-primary border-primary shadow-sm'
                          : 'bg-surface border-border/80'
                      }`}
                      onPress={() => setFilter(tab.key as typeof filter)}
                      activeOpacity={0.7}
                    >
                      <Text
                        className={`text-xs ${
                          isSelected ? 'font-bold text-white' : 'font-semibold text-textSecondary'
                        }`}
                      >
                        {tab.label}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>
            </>
          }
          renderItem={({ item }) => (
            <QuestionReviewCard item={item} onPlayAudio={handlePlayAudio} />
          )}
        />
      )}
      </View>
    </SafeAreaView>
  )
}
