import { View, Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import { ArrowRight, GitCompare } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import type { SubmissionComparison } from '@/features/practice/types/writing.practice'
import { writingScoreLabel } from '@/features/practice/lib/writing.mobile'
import { WritingSection } from '@/features/practice/components/writing.ui'

function DeltaBadge({
  delta,
  suffix = '',
}: {
  delta: number | null
  suffix?: string
}) {
  const { colors } = useTheme()
  if (delta === null || !Number.isFinite(delta)) return null
  const rounded = Math.round(delta * 10) / 10
  const isPositive = rounded > 0
  const isNegative = rounded < 0
  const bg = isPositive
    ? colors.successSoft
    : isNegative
      ? colors.errorSoft
      : colors.surfaceSubtle
  const textColor = isPositive
    ? colors.success
    : isNegative
      ? colors.error
      : colors.textTertiary
  const formatted = isPositive
    ? `+${rounded}${suffix}`
    : `${rounded}${suffix}`

  return (
    <View
      style={{
        minWidth: 44,
        paddingHorizontal: 7,
        paddingVertical: 2.5,
        borderRadius: 999,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text
        style={{
          fontSize: 11,
          fontWeight: '800',
          color: textColor,
          fontVariant: ['tabular-nums'],
        }}
      >
        {formatted}
      </Text>
    </View>
  )
}

export function WritingComparisonCard({
  comparison,
}: {
  comparison: SubmissionComparison
}) {
  const { i18n } = useTranslation()
  const { colors } = useTheme()
  const vi = i18n.language.startsWith('vi')
  const { v1, v2 } = comparison

  if (!comparison.has_comparison || !v1 || !v2) return null

  const v1Num = v1.version_number || 1
  const v2Num = v2.version_number || Math.max(2, v1Num + 1)

  const overallDelta =
    typeof comparison.delta?.overall_score === 'number'
      ? comparison.delta.overall_score
      : typeof v1.overall_score === 'number' &&
          typeof v2.overall_score === 'number'
        ? v2.overall_score - v1.overall_score
        : null

  const fields = [
    ['task_achievement_score', 'Đáp ứng yêu cầu', 'Task achievement'],
    ['grammatical_accuracy_score', 'Ngữ pháp', 'Grammar'],
    ['lexical_resource_score', 'Từ vựng', 'Vocabulary'],
    ['coherence_score', 'Mạch lạc', 'Coherence'],
    ['naturalness_score', 'Diễn đạt tự nhiên', 'Naturalness'],
    ['register_score', 'Văn phong', 'Register'],
  ] as const

  return (
    <WritingSection>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 }}>
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 9,
              backgroundColor: colors.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <GitCompare size={14} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 13,
                fontWeight: '800',
                color: colors.textPrimary,
              }}
            >
              {vi ? 'So sánh tiến bộ' : 'Revision progress'}
            </Text>
            <Text
              style={{
                fontSize: 11.5,
                fontWeight: '700',
                color: colors.primary,
              }}
            >
              {vi ? `Lần ${v1Num} → Lần ${v2Num}` : `Attempt ${v1Num} → Attempt ${v2Num}`}
            </Text>
          </View>
        </View>
        <DeltaBadge delta={overallDelta} />
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderRadius: 14,
          backgroundColor: colors.surfaceSubtle,
          borderWidth: 1,
          borderColor: colors.border,
          gap: 10,
        }}
      >
        <View style={{ gap: 2 }}>
          <Text style={{ fontSize: 10.5, fontWeight: '700', color: colors.textTertiary }}>
            {vi ? `Lần ${v1Num}` : `Attempt ${v1Num}`}
          </Text>
          <Text
            style={{
              fontSize: 16,
              fontWeight: '800',
              color: colors.textSecondary,
              fontVariant: ['tabular-nums'],
            }}
          >
            {writingScoreLabel(v1)}
          </Text>
        </View>

        <ArrowRight size={16} color={colors.textTertiary} />

        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          <Text style={{ fontSize: 10.5, fontWeight: '700', color: colors.primary }}>
            {vi ? `Lần ${v2Num}` : `Attempt ${v2Num}`}
          </Text>
          <Text
            style={{
              fontSize: 16,
              fontWeight: '900',
              color: colors.textPrimary,
              fontVariant: ['tabular-nums'],
            }}
          >
            {writingScoreLabel(v2)}
          </Text>
        </View>
      </View>

      <View style={{ gap: 8 }}>
        {fields.map(([key, label, en]) => {
          const score1 = v1[key]
          const score2 = v2[key]
          const rowDelta =
            typeof comparison.delta?.[key] === 'number'
              ? comparison.delta[key]!
              : typeof score1 === 'number' && typeof score2 === 'number'
                ? score2 - score1
                : null

          return (
            <View
              key={key}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                paddingVertical: 4,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
              }}
            >
              <Text
                style={{
                  flex: 1,
                  fontSize: 13,
                  fontWeight: '600',
                  color: colors.textSecondary,
                }}
              >
                {vi ? label : en}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '700',
                    color: colors.textPrimary,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {typeof score1 === 'number' ? score1 : '—'} →{' '}
                  {typeof score2 === 'number' ? score2 : '—'}
                </Text>
                <DeltaBadge delta={rowDelta} />
              </View>
            </View>
          )
        })}
      </View>

      {Boolean(comparison.summary) ? (
        <Text
          selectable
          style={{
            fontSize: 12.5,
            lineHeight: 19,
            color: colors.textSecondary,
          }}
        >
          {comparison.summary}
        </Text>
      ) : null}
    </WritingSection>
  )
}
