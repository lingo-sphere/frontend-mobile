// Màn hình Xem lại chi tiết bài làm TOEIC, đáp án chọn, đáp án đúng và lời giải thích
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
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
import { theme } from '@/styles/theme'
import { useExamAttemptResultQuery } from '@/features/toeic/hooks/use.toeic.query'
import { resolveMediaUrl } from '@/lib/media.utils'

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

  return (
    <View className="bg-surface rounded-3xl p-4 border border-primary/10 shadow-sm">
      <View className="flex-row justify-between items-center mb-3">
        <View className="bg-primarySoft px-2.5 py-0.5 rounded-lg border border-primary/20">
          <Text className="text-xs font-black text-primary">{t('toeicExam.question', { number: item.question_number })}</Text>
        </View>

        <View>
          {item.is_correct ? (
            <View className="flex-row items-center px-2.5 py-1 rounded-full gap-1 bg-primarySoft border border-primary/30">
              <CheckCircle2 size={13} color={theme.colors.primary} />
              <Text className="text-[11px] font-bold text-primary">{t('toeicExam.correct')}</Text>
            </View>
          ) : item.is_skipped ? (
            <View className="flex-row items-center px-2.5 py-1 rounded-full gap-1 bg-surfaceSubtle border border-primary/10">
              <HelpCircle size={13} color={theme.colors.textSecondary} />
              <Text className="text-[11px] font-bold text-textSecondary">{t('toeicExam.skipped')}</Text>
            </View>
          ) : (
            <View className="flex-row items-center px-2.5 py-1 rounded-full gap-1 bg-error/10 border border-error/20">
              <XCircle size={13} color={theme.colors.error} />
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
          <Volume2 size={15} color={theme.colors.primary} />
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
                  ? 'bg-primarySoft/60 border-primary/40'
                  : isWrongSelection
                    ? 'bg-error/10 border-error/30'
                    : 'bg-surfaceSubtle border-primary/10'
              }`}
            >
              <Text
                className={`w-6 h-6 rounded-full text-center leading-6 text-xs font-black mr-2.5 ${
                  isCorrect
                    ? 'bg-primary text-white'
                    : isWrongSelection
                      ? 'bg-error text-white'
                      : 'bg-surface border border-primary/15 text-textSecondary'
                }`}
              >
                {opt.key}
              </Text>
              <Text
                className={`flex-1 text-xs leading-snug ${
                  isCorrect
                    ? 'text-primary font-bold'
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
        <View className="mt-3 bg-primarySoft/60 rounded-2xl p-3.5 border border-primary/15">
          <View className="flex-row items-center gap-1.5 mb-1">
            <Lightbulb size={15} color={theme.colors.primary} />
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
  const { attemptId } = useLocalSearchParams<{ attemptId: string }>()
  const { data: result, isLoading } = useExamAttemptResultQuery(attemptId || '')
  const [filter, setFilter] = useState<'ALL' | 'CORRECT' | 'INCORRECT' | 'SKIPPED'>('ALL')
  const { playUrl } = useImperativeAudioPlayer()

  const handlePlayAudio = (url?: string) => {
    if (!url) return
    void playUrl(url)
  }

  const rawAnswers = (result as Record<string, unknown>)?.answers || []
  const answersList: QuestionAnswerItem[] = Array.isArray(rawAnswers)
    ? rawAnswers.map((a: Record<string, unknown>, idx: number) => {
        const qObj = (a.question_id as Record<string, unknown>) || {}
        const rawOpts = (qObj.options as Array<Record<string, unknown>>) || []
        const options = rawOpts.map((o) => ({
          key: String(o.key || ''),
          text: String(o.text_en || o.text || ''),
        }))

        return {
          question_number: (a.question_number as number) || idx + 1,
          selected_option: (a.selected_option as string) || undefined,
          correct_option: String(a.correct_option || qObj.correct_option || ''),
          is_correct: Boolean(a.is_correct),
          is_skipped: !a.selected_option,
          question_text: String(qObj.question_text_en || qObj.question_text || ''),
          options: options.length > 0 ? options : undefined,
          explanation: String(
            isVi
              ? qObj.explanation_vi || qObj.explanation_en || a.explanation || ''
              : qObj.explanation_en || qObj.explanation_vi || a.explanation || '',
          ),
          audio_url: (qObj.audio_url || qObj.media_url || a.audio_url || a.media_url) ? resolveMediaUrl(String(qObj.audio_url || qObj.media_url || a.audio_url || a.media_url)) : undefined,
          image_url: (qObj.image_url || qObj.media_url || a.image_url || a.media_url) ? resolveMediaUrl(String(qObj.image_url || qObj.media_url || a.image_url || a.media_url)) : undefined,
        }
      })
    : []

  const totalQuestions = answersList.length
  const correctCount = answersList.filter((a) => a.is_correct).length
  const incorrectCount = answersList.filter((a) => !a.is_correct && !a.is_skipped).length
  const skippedCount = answersList.filter((a) => a.is_skipped).length

  const rawAttempt = (result as Record<string, unknown>)?.attempt as Record<string, unknown> | undefined
  const totalScore = (rawAttempt?.total_scaled_score as number) ?? ((result as Record<string, unknown>)?.total_scaled_score as number) ?? 0
  const listeningScore = (rawAttempt?.listening_scaled_score as number) ?? ((result as Record<string, unknown>)?.listening_scaled_score as number) ?? 0
  const readingScore = (rawAttempt?.reading_scaled_score as number) ?? ((result as Record<string, unknown>)?.reading_scaled_score as number) ?? 0
  const teacherFeedback = ((rawAttempt?.teacher_feedback || (result as Record<string, unknown>)?.teacher_feedback) as string) || ''
  const isScoreManuallyEdited = Boolean(rawAttempt?.is_score_manually_edited ?? (result as Record<string, unknown>)?.is_score_manually_edited)

  const filteredAnswers = answersList.filter((item) => {
    if (filter === 'ALL') return true
    if (filter === 'CORRECT') return item.is_correct
    if (filter === 'INCORRECT') return !item.is_correct && !item.is_skipped
    if (filter === 'SKIPPED') return item.is_skipped
    return true
  })

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-3.5 border-b border-primary/10 bg-surface">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full items-center justify-center bg-surfaceSubtle border border-primary/10"
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-3">
          <Text className="text-lg font-bold text-textPrimary">{t('toeicExam.examDetailTitle')}</Text>
          <Text className="text-xs text-textSecondary font-medium">
            {t('toeicExam.examDetailSub', { total: totalQuestions, score: totalScore })}
          </Text>
        </View>
        <View className="w-10" />
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm font-medium text-textSecondary">{t('toeic.loadingResults')}</Text>
        </View>
      ) : (
        <FlatList
          data={filteredAnswers}
          keyExtractor={(item) => String(item.question_number)}
          contentContainerClassName="p-4 gap-3 pb-16"
          ListHeaderComponent={
            <>
              <View className="bg-surface rounded-3xl p-5 border border-primary/10 mb-3 shadow-sm">
                <View className="flex-row justify-between items-center">
                  <View className="flex-row items-baseline">
                    <Text className="text-4xl font-black text-primary">{totalScore}</Text>
                    <Text className="text-base font-bold text-textSecondary ml-1">/990</Text>
                  </View>
                  <View className="gap-2">
                    <View className="flex-row items-center bg-surfaceSubtle px-3 py-1.5 rounded-xl border border-primary/10 gap-1.5">
                      <Headphones size={14} color={theme.colors.primary} />
                      <Text className="text-xs font-bold text-textSecondary">LC:</Text>
                      <Text className="text-xs font-black text-textPrimary">{listeningScore}/495</Text>
                    </View>
                    <View className="flex-row items-center bg-surfaceSubtle px-3 py-1.5 rounded-xl border border-primary/10 gap-1.5">
                      <BookOpen size={14} color={theme.colors.streak} />
                      <Text className="text-xs font-bold text-textSecondary">RC:</Text>
                      <Text className="text-xs font-black text-textPrimary">{readingScore}/495</Text>
                    </View>
                  </View>
                </View>

                <View className="h-[1px] bg-primary/10 my-3.5" />

                <View className="flex-row justify-around">
                  <View className="items-center">
                    <Text className="text-lg font-black text-primary">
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
                  <View className="mt-3.5 bg-primary/5 p-3.5 rounded-2xl border border-primary/20 gap-1.5">
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-1.5">
                        <MessageCircle size={15} color={theme.colors.primary} />
                        <Text className="text-xs font-bold text-primary">
                          {t('toeicExam.teacherFeedbackTitle')}
                        </Text>
                      </View>
                      {isScoreManuallyEdited && (
                        <View className="bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20">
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

              {(incorrectCount > 0 || skippedCount > 0) &&
                result?.attempt_type !== 'PLACEMENT' &&
                result?.exam_type !== 'DIAGNOSTIC_TEST' && (
                  <TouchableOpacity
                    onPress={() => router.push('/practice/mistakes')}
                    className="mb-3 bg-primary/10 border border-primary/25 rounded-2xl px-4 py-3 flex-row items-center justify-between"
                    activeOpacity={0.8}
                  >
                    <View className="flex-1 mr-2">
                      <Text className="text-xs font-black text-primary">
                        {t('toeicExam.reviewMistakesSrsTitle', {
                          defaultValue: isVi
                            ? 'Ôn câu sai với Sổ tay lỗi sai (SRS)'
                            : 'Review Mistakes with Mistake Vault (SRS)',
                        })}
                      </Text>
                      <Text className="text-[11px] text-textSecondary mt-0.5">
                        {t('toeicExam.reviewMistakesSrsDesc', {
                          defaultValue: isVi
                            ? 'Các câu sai từ bài thi đã được lưu tự động để ôn tập ngắt quãng.'
                            : 'Incorrect answers from this exam were automatically saved for spaced repetition.',
                        })}
                      </Text>
                    </View>
                    <Text className="text-xs font-black text-primary">
                      {t('common.practiceNow', {
                        defaultValue: isVi ? 'Ôn ngay →' : 'Review now →',
                      })}
                    </Text>
                  </TouchableOpacity>
                )}

              <View className="flex-row flex-wrap gap-2 mb-3">
                {[
                  { key: 'ALL', label: `${t('toeicExam.all')} (${totalQuestions})` },
                  { key: 'CORRECT', label: `${t('toeicExam.correct')} (${correctCount})` },
                  { key: 'INCORRECT', label: `${t('toeicExam.incorrect')} (${incorrectCount})` },
                  { key: 'SKIPPED', label: `${t('toeicExam.skipped')} (${skippedCount})` },
                ].map((t) => {
                  const isSelected = filter === t.key
                  return (
                    <TouchableOpacity
                      key={t.key}
                      className={`px-3.5 py-1.5 rounded-full border transition-all ${
                        isSelected
                          ? 'bg-primary border-primary shadow-sm'
                          : 'bg-surface border-primary/10'
                      }`}
                      onPress={() => setFilter(t.key as typeof filter)}
                      activeOpacity={0.7}
                    >
                      <Text
                        className={`text-xs ${
                          isSelected ? 'font-bold text-white' : 'font-semibold text-textSecondary'
                        }`}
                      >
                        {t.label}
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
    </SafeAreaView>
  )
}
