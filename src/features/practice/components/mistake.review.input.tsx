// Ôn câu sai dạng điền từ / ghép câu và hiển thị kết quả sau khi chấm (đồng bộ với Web).
import { useEffect, useState } from 'react'
import { Text, TextInput, TouchableOpacity, View } from 'react-native'
import { CheckCircle2, RotateCcw, X, XCircle } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'
import type { UserMistakeItem } from '@/features/practice/types/mistake'
import {
  mistakeOrderingItems,
  resolveMistakeQuestionType,
} from '@/features/practice/lib/mistake.review'

export interface MistakeReviewFeedback {
  isCorrect: boolean
  answer: string
  nextDueAt?: string
  error?: string
}

export function MistakeFreeAnswer({
  item,
  busy,
  onAnswer,
}: {
  item: UserMistakeItem
  busy: boolean
  onAnswer: (item: UserMistakeItem, answer: string) => void
}) {
  const { i18n } = useTranslation()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const { colors } = useTheme()
  const type = resolveMistakeQuestionType(item)
  const words = mistakeOrderingItems(item)
  const [text, setText] = useState('')
  const [picked, setPicked] = useState<number[]>([])

  useEffect(() => {
    setText('')
    setPicked([])
  }, [item._id])

  if (type === 'MULTIPLE_CHOICE') return null
  const answer = type === 'ORDERING' ? picked.map((i) => words[i]).join(' ') : text.trim()
  const chip = (active: boolean) => ({
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: active ? colors.primary : colors.border,
    backgroundColor: active ? colors.primarySoft : colors.surfaceSubtle,
    opacity: busy ? 0.5 : 1,
  })

  return (
    <View style={{ gap: 10 }}>
      {type === 'ORDERING' ? (
        <>
          <View style={{ minHeight: 44, flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 8, borderRadius: 12, borderWidth: 1, borderColor: colors.border }}>
            {picked.length === 0 ? (
              <Text style={{ fontSize: 12, color: colors.textTertiary }}>
                {vi ? 'Chạm các từ bên dưới theo đúng thứ tự' : 'Tap the words below in order'}
              </Text>
            ) : (
              picked.map((wordIndex, position) => (
                <TouchableOpacity
                  key={`${wordIndex}-${position}`}
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={() => setPicked((prev) => prev.filter((_, i) => i !== position))}
                  style={{ ...chip(true), flexDirection: 'row', alignItems: 'center', gap: 5 }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary }}>{words[wordIndex]}</Text>
                  <X size={12} color={colors.primary} />
                </TouchableOpacity>
              ))
            )}
          </View>
          {picked.length > 0 ? (
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
              <TouchableOpacity
                accessibilityRole="button"
                disabled={busy}
                onPress={() => setPicked([])}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceSubtle,
                  opacity: busy ? 0.5 : 1,
                }}
              >
                <RotateCcw size={12} color={colors.primary} />
                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary }}>
                  {vi ? 'Đặt lại' : 'Reset'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {words.map((word, index) =>
              picked.includes(index) ? null : (
                <TouchableOpacity
                  key={`${index}-${word}`}
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={() => setPicked((prev) => [...prev, index])}
                  style={chip(false)}
                >
                  <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textPrimary }}>{word}</Text>
                </TouchableOpacity>
              ),
            )}
          </View>
        </>
      ) : (
        <TextInput
          value={text}
          onChangeText={setText}
          editable={!busy}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder={vi ? 'Nhập đáp án của bạn' : 'Type your answer'}
          placeholderTextColor={colors.textTertiary}
          style={{ minHeight: 48, borderRadius: 14, borderWidth: 1.5, borderColor: text.trim() ? colors.primary : colors.border, backgroundColor: colors.surfaceSubtle, paddingHorizontal: 14, color: colors.textPrimary, fontSize: 14 }}
        />
      )}
      <TouchableOpacity
        accessibilityRole="button"
        disabled={busy || !answer}
        onPress={() => onAnswer(item, answer)}
        style={{ alignItems: 'center', paddingVertical: 12, borderRadius: 14, backgroundColor: colors.primary, opacity: busy || !answer ? 0.5 : 1 }}
      >
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>
          {vi ? 'Kiểm tra và lưu kết quả' : 'Check and save result'}
        </Text>
      </TouchableOpacity>
    </View>
  )
}

export function MistakeFeedbackPanel({
  item,
  feedback,
}: {
  item: UserMistakeItem
  feedback: MistakeReviewFeedback
}) {
  const { i18n } = useTranslation()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const { colors } = useTheme()
  if (feedback.error)
    return (
      <View accessibilityRole="alert" style={{ padding: 12, borderRadius: 14, backgroundColor: colors.errorSoft }}>
        <Text style={{ color: colors.error, fontSize: 12, fontWeight: '700' }}>{feedback.error}</Text>
      </View>
    )
  const color = feedback.isCorrect ? colors.success : colors.error
  const Icon = feedback.isCorrect ? CheckCircle2 : XCircle
  const due = feedback.nextDueAt ? new Date(feedback.nextDueAt) : null
  return (
    <View style={{ gap: 6, padding: 12, borderRadius: 14, backgroundColor: feedback.isCorrect ? colors.successSoft : colors.errorSoft }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon size={16} color={color} />
        <Text style={{ color, fontWeight: '800', fontSize: 13 }}>
          {feedback.isCorrect ? (vi ? 'Chính xác' : 'Correct') : vi ? 'Chưa đúng' : 'Not quite'}
        </Text>
      </View>
      {!feedback.isCorrect ? (
        <Text style={{ color: colors.textPrimary, fontSize: 13 }}>
          {vi ? 'Đáp án đúng: ' : 'Correct answer: '}
          {item.correct_answer}
        </Text>
      ) : null}
      {due && !Number.isNaN(due.getTime()) ? (
        <Text style={{ color: colors.textSecondary, fontSize: 11 }}>
          {vi ? 'Lần ôn tiếp theo: ' : 'Next review: '}
          {due.toLocaleDateString(vi ? 'vi-VN' : 'en-US')}
        </Text>
      ) : null}
    </View>
  )
}
