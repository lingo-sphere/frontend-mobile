import { View, Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { SubmissionComparison } from '@/features/practice/types/writing.practice'
import { writingScoreLabel } from '@/features/practice/lib/writing.mobile'
import { WritingSection } from '@/features/practice/components/writing.ui'
export function WritingComparisonCard({
  comparison,
}: {
  comparison: SubmissionComparison
}) {
  const { i18n } = useTranslation(),
    vi = i18n.language.startsWith('vi'),
    { v1, v2 } = comparison
  if (!comparison.has_comparison || !v1 || !v2) return null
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
      <Text className="font-bold text-textPrimary">
        {vi ? 'So sánh hai phiên bản' : 'Compare versions'}
      </Text>
      <Text className="text-lg text-textPrimary">
        {writingScoreLabel(v1)} → {writingScoreLabel(v2)}
      </Text>
      {fields.map(([key, label, en]) => (
        <View key={key} className="flex-row justify-between gap-2">
          <Text className="flex-1 text-sm text-textSecondary">
            {vi ? label : en}
          </Text>
          <Text className="text-sm text-textPrimary">
            {typeof v1[key] === 'number' ? v1[key] : '—'} →{' '}
            {typeof v2[key] === 'number' ? v2[key] : '—'}
          </Text>
        </View>
      ))}
    </WritingSection>
  )
}
