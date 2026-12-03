// Thanh lọc theo người tạo và sắp xếp theo ngày tạo có hiệu ứng chọn chip và đổi chiều sắp xếp mượt trên di động
import { View, Text, ScrollView } from 'react-native'
import { ArrowDownWideNarrow, ArrowUpNarrowWide } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import type { DeckDateSortOrder } from '@/features/vocabulary/utils/deck.filter.utils'
import { AnimatedSelectionChip } from '@/components/ui/motion/animated.selection.chip'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { MOTION_SCALE } from '@/components/ui/motion/motion.tokens'

export interface MobileCreatorFilterOption<T extends string> {
  value: T
  label: string
  count: number
}

export interface DeckSortFilterStripProps<T extends string> {
  creatorFilter: T
  creatorOptions: MobileCreatorFilterOption<T>[]
  onCreatorFilterChange: (value: T) => void
  sortOrder: DeckDateSortOrder
  onSortOrderChange: (value: DeckDateSortOrder) => void
  isVietnamese: boolean
}

export function DeckSortFilterStrip<T extends string>({
  creatorFilter,
  creatorOptions,
  onCreatorFilterChange,
  sortOrder,
  onSortOrderChange,
  isVietnamese,
}: DeckSortFilterStripProps<T>) {
  const { colors } = useTheme()

  return (
    <View className="gap-2 mb-3">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="flex-row items-center gap-1.5"
      >
        {creatorOptions.map((option) => (
          <AnimatedSelectionChip
            key={option.value}
            label={option.label}
            count={option.count}
            selected={creatorFilter === option.value}
            onPress={() => onCreatorFilterChange(option.value)}
          />
        ))}

        <View className="w-[1px] h-5 bg-border mx-1" />

        <AnimatedPressable
          scaleTo={MOTION_SCALE.pressChip}
          onPress={() => onSortOrderChange(sortOrder === 'NEWEST' ? 'OLDEST' : 'NEWEST')}
          className="flex-row items-center gap-1 px-3 py-2 rounded-full bg-primarySoft border border-primary/25"
        >
          {sortOrder === 'NEWEST' ? (
            <ArrowDownWideNarrow size={12.5} color={colors.primary} />
          ) : (
            <ArrowUpNarrowWide size={12.5} color={colors.primary} />
          )}
          <Text className="text-[11.5px] font-extrabold text-primary">
            {sortOrder === 'NEWEST'
              ? isVietnamese
                ? 'Mới nhất'
                : 'Newest'
              : isVietnamese
                ? 'Cũ nhất'
                : 'Oldest'}
          </Text>
        </AnimatedPressable>
      </ScrollView>
    </View>
  )
}
