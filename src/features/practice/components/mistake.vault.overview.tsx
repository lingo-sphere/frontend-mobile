// Present the mistake notebook summary and review filters.
import { ScrollView, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  BookOpen,
  CheckCircle2,
  Clock3,
  Layers3,
  RotateCcw,
  Sparkles,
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
  const { t } = useTranslation()
  const { colors } = useTheme()
  const stats = [
    {
      label: 'practice.totalVault',
      value: summary.total_all,
      icon: BookOpen,
      color: '#c7d2fe',
    },
    {
      label: 'practice.dueToday',
      value: summary.total_due_today,
      icon: Clock3,
      color: '#fcd34d',
    },
    {
      label: 'practice.mastered',
      value: summary.total_mastered,
      icon: CheckCircle2,
      color: '#6ee7b7',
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
    <View className="mb-4 gap-5">
      <View
        style={{
          backgroundColor: '#20265e',
          borderRadius: 24,
          padding: 20,
          overflow: 'hidden',
        }}
      >
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            right: -45,
            top: -65,
            width: 180,
            height: 180,
            borderRadius: 90,
            backgroundColor: '#343b82',
          }}
        />
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            right: -20,
            top: -40,
            width: 130,
            height: 130,
            borderRadius: 65,
            borderWidth: 1,
            borderColor: '#555da0',
          }}
        />
        <View className="flex-row items-center gap-2 mb-3">
          <Sparkles size={15} color="#c7d2fe" />
          <Text
            style={{
              color: '#c7d2fe',
              fontSize: 10,
              fontWeight: '800',
              letterSpacing: 1.5,
            }}
          >
            {t('mistakeVaultUI.eyebrow')}
          </Text>
        </View>
        <Text className="text-white text-xl font-extrabold leading-7 max-w-[260px]">
          {t('mistakeVaultUI.headline')}
        </Text>
        <Text
          style={{
            color: '#d5d9f4',
            fontSize: 12,
            lineHeight: 19,
            marginTop: 6,
            maxWidth: 280,
          }}
        >
          {t('mistakeVaultUI.description')}
        </Text>
        <View
          className="flex-row mt-5 pt-4"
          style={{ borderTopWidth: 1, borderTopColor: '#4a5081' }}
        >
          {stats.map(({ label, value, icon: Icon, color }, index) => (
            <View
              key={label}
              style={{
                flex: 1,
                paddingLeft: index ? 12 : 0,
                paddingRight: 4,
                borderLeftWidth: index ? 1 : 0,
                borderLeftColor: '#4a5081',
              }}
            >
              <Icon size={16} color={color} />
              <Text
                style={{
                  color: '#ffffff',
                  fontSize: 25,
                  fontWeight: '900',
                  marginTop: 7,
                }}
              >
                {value}
              </Text>
              <Text
                style={{
                  color: '#d5d9f4',
                  fontSize: 10,
                  lineHeight: 15,
                  marginTop: 2,
                }}
              >
                {t(label)}
              </Text>
            </View>
          ))}
        </View>
      </View>
      <View>
        <View className="flex-row items-center gap-2 mb-3">
          <View
            style={{
              width: 4,
              height: 16,
              borderRadius: 2,
              backgroundColor: colors.primary,
            }}
          />
          <Text className="text-sm font-extrabold text-textPrimary">
            {t('mistakeVaultUI.reviewList')}
          </Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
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
    </View>
  )
}
