// Nút "Giải thích AI" cho từng câu bài kiểm tra khóa học: chỉ gọi AI khi học viên bấm, backend tự dùng lại lời giải đã lưu.
import { useState } from 'react'
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Sparkles, XCircle, CheckCircle2, AlertTriangle, Lightbulb, RotateCcw, Target } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { courseService } from '@/features/courses/services/course.service'

type ExplainResult = Awaited<ReturnType<typeof courseService.explainTestMistakes>>
type ExplanationDetail = ExplainResult['explanations'][number]

interface CourseQuestionAiExplainProps {
  courseId: string
  testTitle?: string
  testType?: string
  questionNumber: number
  questionText: string
  selectedAnswer: string
  correctAnswer: string
  isCorrect: boolean
}

export function CourseQuestionAiExplain({
  courseId,
  testTitle,
  testType,
  questionNumber,
  questionText,
  selectedAnswer,
  correctAnswer,
  isCorrect,
}: CourseQuestionAiExplainProps) {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [detail, setDetail] = useState<ExplanationDetail | null>(null)
  const [isOpen, setIsOpen] = useState(false)

  const requestExplanation = async () => {
    setStatus('loading')
    setIsOpen(true)
    try {
      const res = (await courseService.explainTestMistakes(courseId, {
        test_title: testTitle,
        test_type: testType,
        wrong_questions: [
          {
            question_number: questionNumber,
            question_text: questionText,
            user_selected_answer: selectedAnswer,
            correct_answer: correctAnswer,
          },
        ],
      })) as ExplainResult | { data?: ExplainResult }
      const data = 'data' in res && res.data ? res.data : (res as ExplainResult)
      const found = data?.explanations?.find((e) => e.question_number === questionNumber) ?? data?.explanations?.[0]
      if (!found || (!found.why_correct && !found.why_wrong)) throw new Error('empty')
      setDetail(found)
      setStatus('done')
    } catch {
      setStatus('error')
    }
  }

  const handlePress = () => {
    if (status === 'loading') return
    if (status === 'done') {
      setIsOpen((prev) => !prev)
      return
    }
    void requestExplanation()
  }

  const buttonLabel =
    status === 'loading'
      ? t('examHistory.aiExplainLoading')
      : status === 'done'
        ? isOpen
          ? t('examHistory.aiExplainHide')
          : t('examHistory.aiExplainShow')
        : t('examHistory.aiExplain')

  return (
    <View className="mt-3 gap-2.5">
      <TouchableOpacity
        onPress={handlePress}
        disabled={status === 'loading'}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel={buttonLabel}
        className="flex-row items-center gap-1.5 self-start px-3.5 py-2 rounded-xl bg-primarySoft border border-primary/25"
      >
        {status === 'loading' ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : (
          <Sparkles size={14} color={colors.primary} />
        )}
        <Text className="text-xs font-extrabold text-primary">{buttonLabel}</Text>
      </TouchableOpacity>

      {isOpen && status === 'error' ? (
        <View className="flex-row items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-errorSoft border border-error/30">
          <View className="flex-row items-center gap-1.5 flex-1">
            <AlertTriangle size={14} color={colors.error} />
            <Text className="text-[11px] font-semibold text-error flex-1">{t('examHistory.aiExplainError')}</Text>
          </View>
          <TouchableOpacity
            onPress={() => void requestExplanation()}
            accessibilityRole="button"
            className="flex-row items-center gap-1"
          >
            <RotateCcw size={12} color={colors.error} />
            <Text className="text-[11px] font-extrabold text-error">{t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {isOpen && status === 'done' && detail ? (
        <View className="bg-primarySoft rounded-2xl p-3 border border-primary/25 gap-2">
          <View className="flex-row items-center gap-1.5">
            <Sparkles size={15} color={colors.primary} />
            <Text className="text-xs font-extrabold text-primary">{t('examHistory.aiTutorTitle')}</Text>
          </View>

          {!isCorrect && detail.why_wrong ? (
            <View className="flex-row items-start gap-2">
              <XCircle size={14} color={colors.error} style={{ marginTop: 1 }} />
              <Text className="flex-1 text-[11px] text-textPrimary leading-relaxed">
                <Text className="font-bold">{t('examHistory.aiWhyWrong')} </Text>
                {detail.why_wrong}
              </Text>
            </View>
          ) : null}

          {detail.why_correct ? (
            <View className="flex-row items-start gap-2">
              <CheckCircle2 size={14} color={colors.success} style={{ marginTop: 1 }} />
              <Text className="flex-1 text-[11px] text-textPrimary leading-relaxed">
                <Text className="font-bold">{t('examHistory.aiWhyCorrect')} </Text>
                {detail.why_correct}
              </Text>
            </View>
          ) : null}

          {detail.trap_identified ? (
            <View className="flex-row items-start gap-2">
              <AlertTriangle size={14} color={colors.warning} style={{ marginTop: 1 }} />
              <Text className="flex-1 text-[11px] text-textSecondary leading-relaxed">
                <Text className="font-bold text-textPrimary">{t('examHistory.aiTrap')} </Text>
                {detail.trap_identified}
              </Text>
            </View>
          ) : null}

          {detail.recommended_topic || detail.study_focus ? (
            <View className="pt-2 border-t border-primary/20 gap-1.5">
              {detail.recommended_topic ? (
                <View className="flex-row items-center gap-1 self-start px-2.5 py-0.5 rounded-full bg-surface border border-primary/25">
                  <Target size={11} color={colors.primary} />
                  <Text className="text-[11px] font-bold text-primary">{detail.recommended_topic}</Text>
                </View>
              ) : null}
              {detail.study_focus ? (
                <View className="flex-row items-start gap-1.5">
                  <Lightbulb size={12} color={colors.warning} style={{ marginTop: 1 }} />
                  <Text className="flex-1 text-[11px] text-textSecondary leading-relaxed">{detail.study_focus}</Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}
