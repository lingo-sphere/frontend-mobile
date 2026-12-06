// Giao diện hiển thị kết quả và giải thích chi tiết sau khi nộp bài luyện nghe
import { Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  Award,
  CheckCircle2,
  CloudCheck,
  Lightbulb,
  XCircle,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import type { ListeningResult } from '@/features/practice/types/listening.lifecycle'
import { AnimatedProgressBar } from '@/components/ui/motion/animated.skeleton'

export function ListeningSavedResult({ result }: { result: ListeningResult }) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors, isDark } = useTheme()
  const totalCount = result.total_questions ?? result.total_blanks ?? 0
  const scorePercent = Math.max(0, Math.min(100, Math.round(result.score_percent || 0)))
  const accentColor =
    scorePercent >= 80
      ? '#10B981'
      : scorePercent >= 50
        ? '#F59E0B'
        : '#EF4444'

  return (
    <View style={{ gap: 16 }}>
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 24,
          borderWidth: 1,
          borderColor: colors.border,
          padding: 20,
          gap: 14,
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: isDark ? 0.25 : 0.08,
          shadowRadius: 16,
          elevation: 3,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 18,
                backgroundColor: isDark ? 'rgba(99, 102, 241, 0.22)' : '#EEF2FF',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Award size={28} color={colors.primary} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text
                accessibilityRole="header"
                style={{
                  fontSize: 26,
                  fontWeight: '800',
                  color: colors.textPrimary,
                  letterSpacing: -0.5,
                }}
              >
                {scorePercent}%
              </Text>
              <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textSecondary }}>
                {isVi
                  ? `Đúng ${result.correct_count}/${totalCount} câu`
                  : `${result.correct_count}/${totalCount} correct`}
              </Text>
            </View>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5',
              borderWidth: 1,
              borderColor: isDark ? 'rgba(16, 185, 129, 0.3)' : '#A7F3D0',
            }}
          >
            <CloudCheck size={14} color="#10B981" />
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#10B981' }}>
              {isVi ? 'Đã lưu' : 'Saved'}
            </Text>
          </View>
        </View>

        <AnimatedProgressBar
          percent={scorePercent}
          height={9}
          fillColor={accentColor}
          trackColor={isDark ? '#1E293B' : '#E2E8F0'}
        />
      </View>

      {result.details?.map((row, index) => (
        <View
          key={index}
          style={{
            backgroundColor: colors.surface,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: row.is_correct
              ? isDark
                ? 'rgba(16, 185, 129, 0.35)'
                : '#A7F3D0'
              : isDark
                ? 'rgba(244, 63, 94, 0.35)'
                : '#FECDD3',
            padding: 16,
            gap: 10,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: colors.surfaceSubtle,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
                {isVi ? `Câu ${index + 1}` : `Question ${index + 1}`}
              </Text>
            </View>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: row.is_correct
                  ? isDark
                    ? 'rgba(16, 185, 129, 0.18)'
                    : '#ECFDF5'
                  : isDark
                    ? 'rgba(244, 63, 94, 0.16)'
                    : '#FFF1F2',
              }}
            >
              {row.is_correct ? (
                <CheckCircle2 size={14} color="#10B981" />
              ) : (
                <XCircle size={14} color="#F43F5E" />
              )}
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: row.is_correct ? '#10B981' : '#F43F5E',
                }}
              >
                {row.is_correct
                  ? isVi
                    ? 'Chính xác'
                    : 'Correct'
                  : isVi
                    ? 'Chưa đúng'
                    : 'Incorrect'}
              </Text>
            </View>
          </View>

          {!!row.question_text && (
            <Text
              style={{
                fontSize: 14,
                fontWeight: '600',
                lineHeight: 21,
                color: colors.textPrimary,
              }}
            >
              {row.question_text}
            </Text>
          )}

          <View
            style={{
              flexDirection: 'row',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <View
              style={{
                flex: 1,
                minWidth: 130,
                padding: 10,
                borderRadius: 12,
                backgroundColor: colors.surfaceSubtle,
                gap: 2,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textSecondary }}>
                {isVi ? 'Bạn chọn' : 'Your answer'}
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '700',
                  color: row.is_correct ? '#10B981' : '#F43F5E',
                }}
              >
                {row.user_answer || (isVi ? 'Bỏ trống' : 'Skipped')}
              </Text>
            </View>

            <View
              style={{
                flex: 1,
                minWidth: 130,
                padding: 10,
                borderRadius: 12,
                backgroundColor: isDark ? 'rgba(16, 185, 129, 0.1)' : '#ECFDF5',
                gap: 2,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '600', color: '#059669' }}>
                {isVi ? 'Đáp án đúng' : 'Correct answer'}
              </Text>
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#059669' }}>
                {row.correct_answer}
              </Text>
            </View>
          </View>

          {(row.explanation_vi || row.explanation) && (
            <View
              style={{
                flexDirection: 'row',
                gap: 8,
                padding: 12,
                borderRadius: 14,
                backgroundColor: isDark ? 'rgba(99, 102, 241, 0.1)' : '#F8FAFC',
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Lightbulb size={16} color={colors.primary} style={{ marginTop: 2 }} />
              <Text
                style={{
                  flex: 1,
                  fontSize: 13,
                  lineHeight: 20,
                  color: colors.textSecondary,
                }}
              >
                {isVi ? row.explanation_vi || row.explanation : row.explanation || row.explanation_vi}
              </Text>
            </View>
          )}

          {(row.distractor_reason_vi || row.distractor_reason) && (
            <Text
              style={{
                fontSize: 13,
                lineHeight: 20,
                color: colors.textSecondary,
              }}
            >
              {isVi
                ? row.distractor_reason_vi || row.distractor_reason
                : row.distractor_reason || row.distractor_reason_vi}
            </Text>
          )}
        </View>
      ))}

      {result.segment_results?.map((row) => (
        <View
          key={row.segment_index}
          style={{
            backgroundColor: colors.surface,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 16,
            gap: 10,
          }}
        >
          <Text
            style={{
              fontSize: 14,
              fontWeight: '600',
              lineHeight: 22,
              color: colors.textPrimary,
            }}
          >
            {row.text}
          </Text>
          <View style={{ gap: 6 }}>
            {row.answers.map((answer) => (
              <View
                key={answer.blank_index}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 12,
                  backgroundColor: answer.is_correct
                    ? isDark
                      ? 'rgba(16, 185, 129, 0.14)'
                      : '#ECFDF5'
                    : isDark
                      ? 'rgba(244, 63, 94, 0.14)'
                      : '#FFF1F2',
                }}
              >
                <Text
                  style={{
                    flex: 1,
                    fontSize: 13,
                    fontWeight: '600',
                    color: answer.is_correct ? '#059669' : '#E11D48',
                  }}
                >
                  {isVi ? 'Ô' : 'Blank'} {answer.blank_index + 1}:{' '}
                  {answer.user_answer || (isVi ? 'Bỏ trống' : 'Skipped')}
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '700',
                    color: colors.textPrimary,
                  }}
                >
                  → {answer.correct_answer}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  )
}
