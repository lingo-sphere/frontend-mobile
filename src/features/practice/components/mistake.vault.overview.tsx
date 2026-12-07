// Present the mistake notebook summary and review filters.
import { ScrollView, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  BookOpen,
  CheckCircle2,
  Clock3,
  Layers3,
  RotateCcw,
} from 'lucide-react-native'
import { AnimatedSelectionChip } from '@/components/ui/motion/animated.selection.chip'
import { useTheme } from '@/contexts/theme.context'
import type { MistakesResponse } from '@/features/practice/types/mistake'

export type MistakeVaultFilter = 'ALL' | 'DUE' | 'NEED_PRACTICE' | 'MASTERED'

interface Props {
  summary: MistakesResponse['summary']
  filter: MistakeVaultFilter
  onFilter: (filter: MistakeVaultFilter) => void
}

export function MistakeVaultOverview({ summary, filter, onFilter }: Props) {
  const { t, i18n } = useTranslation()
  const isVi = i18n.language.toLowerCase().startsWith('vi')
  const { colors, isDark } = useTheme()
  const practicingCount =
    (summary.total_need_practice || 0) + (summary.total_practicing || 0)
  const stats = [
    {
      key: 'all',
      label: isVi ? 'Tất cả' : 'All',
      value: summary.total_all,
      icon: BookOpen,
      color: 'rgba(255,255,255,0.9)',
    },
    {
      key: 'due',
      label: isVi ? 'Đến hạn' : 'Due',
      value: summary.total_due_today,
      icon: Clock3,
      color: colors.warning,
    },
    {
      key: 'practicing',
      label: isVi ? 'Đang luyện' : 'Practicing',
      value: practicingCount,
      icon: RotateCcw,
      color: '#818CF8',
    },
    {
      key: 'mastered',
      label: isVi ? 'Đã thuộc' : 'Mastered',
      value: summary.total_mastered,
      icon: CheckCircle2,
      color: colors.success,
    },
  ]
  const filters: {
    key: MistakeVaultFilter
    label: string
    icon: typeof Layers3
    count?: number
  }[] = [
    { key: 'ALL', label: 'practice.tabAll', icon: Layers3 },
    {
      key: 'DUE',
      label: 'practice.tabDueToday',
      icon: Clock3,
      count: summary.total_due_today,
    },
    {
      key: 'NEED_PRACTICE',
      label: 'practice.tabNeedPractice',
      icon: RotateCcw,
    },
    { key: 'MASTERED', label: 'practice.tabMastered', icon: CheckCircle2 },
  ]

  return (
    <View className="mb-2 gap-3">
      <View
        style={{
          backgroundColor: isDark ? '#171C36' : '#14192E',
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.08)',
          borderRadius: 18,
          paddingVertical: 12,
          paddingHorizontal: 10,
        }}
      >
        <View className="flex-row items-center">
          {stats.map(({ key, label, value, icon: Icon, color }, index) => (
            <View
              key={key}
              style={{
                flex: 1,
                alignItems: 'center',
                paddingHorizontal: 4,
                borderLeftWidth: index ? 1 : 0,
                borderLeftColor: 'rgba(255,255,255,0.10)',
              }}
            >
              <View className="flex-row items-center gap-1">
                <Icon size={13} color={color} />
                <Text
                  numberOfLines={1}
                  style={{
                    color: '#ffffff',
                    fontSize: 18,
                    fontWeight: '900',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {value}
                </Text>
              </View>
              <Text
                numberOfLines={1}
                style={{
                  color: 'rgba(255,255,255,0.72)',
                  fontSize: 10,
                  fontWeight: '600',
                  marginTop: 3,
                }}
              >
                {label}
              </Text>
            </View>
          ))}
        </View>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
      >
        {filters.map(({ key, label, icon, count }) => (
          <AnimatedSelectionChip
            key={key}
            label={t(label)}
            icon={icon}
            count={count}
            selected={filter === key}
            onPress={() => onFilter(key)}
          />
        ))}
      </ScrollView>
    </View>
  )
}
