// Bộ điều hướng nhảy nhanh từng câu hỏi cho màn xem lại kết quả bài thi TOEIC & Kiểm tra khóa học (đồng bộ với Web AttemptQuestionNavigator).
import { View, Text, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'

export interface AttemptNavigatorItem {
  questionNumber: number
  status: 'CORRECT' | 'INCORRECT' | 'SKIPPED'
}

export function AttemptQuestionNavigator({
  items,
  onSelectQuestion,
}: {
  items: AttemptNavigatorItem[]
  onSelectQuestion: (questionNumber: number) => void
}) {
  const { i18n } = useTranslation()
  const isEn = i18n.language === 'en'
  const { colors, isDark } = useTheme()

  if (!items.length) return null

  const correctCount = items.filter((i) => i.status === 'CORRECT').length
  const incorrectCount = items.filter((i) => i.status === 'INCORRECT').length
  const skippedCount = items.filter((i) => i.status === 'SKIPPED').length

  return (
    <View className="bg-surface rounded-2xl p-4 border border-border/80 mb-3">
      <View className="flex-row items-center justify-between mb-2.5">
        <Text className="text-xs font-black text-textPrimary uppercase tracking-wider">
          {isEn ? 'Question Navigator' : 'Bảng điều hướng câu hỏi'}
        </Text>
        <Text className="text-[11px] font-semibold text-textTertiary">
          {correctCount}✓ · {incorrectCount}✗ · {skippedCount}−
        </Text>
      </View>

      <View className="flex-row flex-wrap gap-1.5">
        {items.map((item) => {
          const palette =
            item.status === 'CORRECT'
              ? {
                  bg: colors.successSoft,
                  border: isDark ? 'rgba(16, 185, 129, 0.4)' : '#A7F3D0',
                  text: isDark ? '#6EE7B7' : '#047857',
                }
              : item.status === 'INCORRECT'
                ? {
                    bg: colors.errorSoft,
                    border: isDark ? 'rgba(244, 63, 94, 0.4)' : '#FECDD3',
                    text: isDark ? '#FDA4AF' : '#BE123C',
                  }
                : { bg: colors.surfaceSubtle, border: colors.border, text: colors.textSecondary }

          return (
            <TouchableOpacity
              key={item.questionNumber}
              onPress={() => onSelectQuestion(item.questionNumber)}
              activeOpacity={0.75}
              style={{
                minWidth: 34,
                height: 30,
                paddingHorizontal: 6,
                borderRadius: 8,
                backgroundColor: palette.bg,
                borderWidth: 1,
                borderColor: palette.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '800', color: palette.text }}>
                {item.questionNumber}
              </Text>
            </TouchableOpacity>
          )
        })}
      </View>
    </View>
  )
}
