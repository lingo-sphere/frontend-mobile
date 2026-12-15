import { View, Text } from 'react-native'
import { BadgeCheck } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import type { TeacherReviewSummary } from '@/features/progress/types/teacher-review'

export function TeacherReviewBadge({ review, isVietnamese = true }: {
  review?: TeacherReviewSummary | null
  isVietnamese?: boolean
}) {
  const { colors } = useTheme()
  if (!review) return null
  const labels: Record<string, string> = isVietnamese
    ? { LISTENING: 'Nghe', READING: 'Đọc', SPEAKING: 'Speaking', WRITING: 'Writing' }
    : { LISTENING: 'Listening', READING: 'Reading', SPEAKING: 'Speaking', WRITING: 'Writing' }
  const skills = review.skills.map(skill => labels[skill]).filter(Boolean).join(', ')
  const label = `${isVietnamese ? 'Giáo viên đã chấm' : 'Teacher reviewed'}${skills ? ` · ${skills}` : ''}`
  return (
    <View accessibilityLabel={label} className="max-w-full flex-row items-center gap-1 self-start rounded-full border border-success/30 bg-successSoft px-2 py-1">
      <BadgeCheck size={14} color={colors.success} />
      <Text className="shrink text-xs font-semibold text-success">{label}</Text>
    </View>
  )
}
