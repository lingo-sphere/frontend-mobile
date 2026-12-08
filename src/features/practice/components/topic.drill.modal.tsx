// Luyện nhanh 10 câu trắc nghiệm theo chủ điểm của câu sai (đồng bộ với Web `topic.drill.modal.tsx`).
import { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native'
import { CheckCircle2, Target, XCircle } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { AppModal } from '@/components/ui/modal/app.modal'
import { useTheme } from '@/contexts/theme.context'
import { useTopicDrillQuery } from '@/features/practice/hooks/use.mistake.query'
import { playLearningSoundEffect } from '@/lib/learning.sound.effects'

export function TopicDrillModal({
  visible,
  topicTag,
  onClose,
}: {
  visible: boolean
  topicTag: string
  onClose: () => void
}) {
  const { i18n } = useTranslation()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const { colors } = useTheme()
  const { data, isLoading, isError, refetch } = useTopicDrillQuery(topicTag, 10, visible)
  const questions = useMemo(() => data?.questions || [], [data])
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [correct, setCorrect] = useState(0)
  const [finished, setFinished] = useState(false)
  const question = questions[index]

  useEffect(() => {
    if (!visible) return
    setIndex(0)
    setSelected(null)
    setRevealed(false)
    setCorrect(0)
    setFinished(false)
  }, [visible, topicTag])

  const check = () => {
    if (!selected || !question) return
    const isCorrect = selected === question.correct_answer
    if (isCorrect) setCorrect((n) => n + 1)
    playLearningSoundEffect(isCorrect ? 'correct' : 'incorrect')
    setRevealed(true)
  }
  const next = () => {
    if (index + 1 < questions.length) {
      setIndex((n) => n + 1)
      setSelected(null)
      setRevealed(false)
    } else setFinished(true)
  }
  const restart = () => {
    setIndex(0)
    setSelected(null)
    setRevealed(false)
    setCorrect(0)
    setFinished(false)
    void refetch()
  }

  const accuracyPercent =
    questions.length > 0 ? Math.round((correct / questions.length) * 100) : 0
  const progressPercent =
    questions.length > 0
      ? Math.round(((index + (revealed ? 1 : 0)) / questions.length) * 100)
      : 0

  const button = (
    label: string,
    onPress: () => void,
    disabled = false,
    secondary = false,
  ) => (
    <TouchableOpacity
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={{
        alignItems: 'center',
        paddingVertical: 12,
        borderRadius: 14,
        backgroundColor: secondary ? colors.surfaceSubtle : colors.primary,
        borderWidth: secondary ? 1 : 0,
        borderColor: secondary ? colors.border : 'transparent',
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <Text
        style={{
          color: secondary ? colors.textPrimary : '#fff',
          fontWeight: '800',
          fontSize: 13,
        }}
      >
        {label}
      </Text>
    </TouchableOpacity>
  )

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      title={vi ? 'Luyện chủ điểm' : 'Topic drill'}
      subtitle={topicTag}
      icon={<Target size={18} color={colors.primary} />}
    >
      <View style={{ gap: 12 }}>
        {isLoading ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : isError ? (
          <View style={{ gap: 8 }}>
            <Text style={{ color: colors.error, fontSize: 13 }}>
              {vi ? 'Chưa tải được câu hỏi.' : 'Could not load questions.'}
            </Text>
            {button(vi ? 'Thử lại' : 'Retry', () => void refetch())}
          </View>
        ) : questions.length === 0 ? (
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
            {vi ? 'Chưa có câu hỏi cho chủ điểm này.' : 'No questions are available for this topic yet.'}
          </Text>
        ) : finished ? (
          <View style={{ gap: 10, alignItems: 'center' }}>
            <Text style={{ fontSize: 28, fontWeight: '900', color: colors.primary }}>
              {correct}/{questions.length}
            </Text>
            <View
              style={{
                paddingHorizontal: 12,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor:
                  accuracyPercent >= 80
                    ? colors.successSoft
                    : accuracyPercent >= 60
                      ? colors.warningSoft
                      : colors.errorSoft,
              }}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '800',
                  color:
                    accuracyPercent >= 80
                      ? colors.success
                      : accuracyPercent >= 60
                        ? colors.warning
                        : colors.error,
                }}
              >
                {vi ? `Độ chính xác: ${accuracyPercent}%` : `Accuracy: ${accuracyPercent}%`}
              </Text>
            </View>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
              {vi ? 'câu đúng' : 'correct answers'}
            </Text>
            <View style={{ alignSelf: 'stretch', gap: 8, marginTop: 4 }}>
              {button(vi ? 'Luyện lại' : 'Practice again', restart)}
              {button(vi ? 'Đóng' : 'Close', onClose, false, true)}
            </View>
          </View>
        ) : question ? (
          <>
            <View style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 12, color: colors.textTertiary, fontWeight: '700' }}>
                  {index + 1}/{questions.length}
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 999,
                    backgroundColor: colors.successSoft,
                  }}
                >
                  <CheckCircle2 size={12} color={colors.success} />
                  <Text style={{ fontSize: 11, fontWeight: '800', color: colors.success }}>
                    {vi ? `Đúng: ${correct}` : `Correct: ${correct}`}
                  </Text>
                </View>
              </View>
              <View
                style={{
                  height: 6,
                  borderRadius: 999,
                  backgroundColor: colors.surfaceSubtle,
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    height: '100%',
                    width: `${progressPercent}%`,
                    backgroundColor: colors.primary,
                    borderRadius: 999,
                  }}
                />
              </View>
            </View>
            <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary, lineHeight: 22 }}>
              {question.question_text}
            </Text>
            {Boolean(question.question_text_vi) ? (
              <Text style={{ fontSize: 12, color: colors.textSecondary, fontStyle: 'italic', lineHeight: 18 }}>
                {question.question_text_vi}
              </Text>
            ) : null}
            {question.options.map((option, optionIndex) => {
              const isCorrect = revealed && option === question.correct_answer
              const isWrong = revealed && selected === option && option !== question.correct_answer
              return (
                <TouchableOpacity
                  key={`${optionIndex}-${option}`}
                  accessibilityRole="button"
                  disabled={revealed}
                  onPress={() => setSelected(option)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    padding: 12,
                    borderRadius: 14,
                    borderWidth: 1.5,
                    borderColor: isCorrect ? colors.success : isWrong ? colors.error : selected === option ? colors.primary : colors.border,
                    backgroundColor: isCorrect ? colors.successSoft : isWrong ? colors.errorSoft : colors.surfaceSubtle,
                  }}
                >
                  <Text style={{ fontWeight: '800', color: colors.primary }}>{String.fromCharCode(65 + optionIndex)}</Text>
                  <Text style={{ flex: 1, color: colors.textPrimary, fontSize: 13 }}>{option}</Text>
                  {isCorrect ? <CheckCircle2 size={16} color={colors.success} /> : null}
                  {isWrong ? <XCircle size={16} color={colors.error} /> : null}
                </TouchableOpacity>
              )
            })}
            {revealed ? (
              <View
                style={{
                  padding: 10,
                  borderRadius: 12,
                  backgroundColor: colors.surfaceSubtle,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text style={{ fontSize: 12, color: colors.textSecondary, lineHeight: 18 }}>
                  {question.explanation ||
                    (vi
                      ? `Đáp án đúng là "${question.correct_answer}".`
                      : `The correct answer is "${question.correct_answer}".`)}
                </Text>
              </View>
            ) : null}
            {revealed
              ? button(index + 1 < questions.length ? (vi ? 'Câu tiếp theo' : 'Next question') : vi ? 'Xem kết quả' : 'See result', next)
              : button(vi ? 'Kiểm tra' : 'Check', check, !selected)}
          </>
        ) : null}
      </View>
    </AppModal>
  )
}
