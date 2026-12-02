// Thanh lọc theo người tạo và sắp xếp theo ngày tạo dùng chung cho các danh sách bộ thẻ trên di động
import { View, Text, TouchableOpacity, ScrollView } from 'react-native'
import { ArrowDownWideNarrow, ArrowUpNarrowWide } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { DeckDateSortOrder } from '@/features/vocabulary/utils/deck.filter.utils'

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
  return (
    <View className="gap-2 mb-3">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="flex-row items-center gap-1.5"
      >
        {creatorOptions.map((option) => {
          const isActive = creatorFilter === option.value
          return (
            <TouchableOpacity
              key={option.value}
              onPress={() => onCreatorFilterChange(option.value)}
              activeOpacity={0.8}
              className={`flex-row items-center gap-1.5 px-3 py-1.5 rounded-full border ${
                isActive ? 'bg-primary border-primary' : 'bg-surface border-border/80'
              }`}
            >
              <Text
                className={`text-[11px] font-extrabold ${
                  isActive ? 'text-white' : 'text-textSecondary'
                }`}
              >
                {option.label}
              </Text>
              <View
                className={`px-1.5 py-0.2 rounded-full ${
                  isActive ? 'bg-white/20' : 'bg-surfaceSubtle'
                }`}
              >
                <Text
                  className={`text-[10px] font-black ${
                    isActive ? 'text-white' : 'text-textTertiary'
                  }`}
                >
                  {option.count}
                </Text>
              </View>
            </TouchableOpacity>
          )
        })}

        <View className="w-[1px] h-5 bg-border mx-1" />

        <TouchableOpacity
          onPress={() => onSortOrderChange(sortOrder === 'NEWEST' ? 'OLDEST' : 'NEWEST')}
          activeOpacity={0.8}
          className="flex-row items-center gap-1 px-3 py-1.5 rounded-full bg-primarySoft border border-primary/25"
        >
          {sortOrder === 'NEWEST' ? (
            <ArrowDownWideNarrow size={12} color={theme.colors.primary} />
          ) : (
            <ArrowUpNarrowWide size={12} color={theme.colors.primary} />
          )}
          <Text className="text-[11px] font-extrabold text-primary">
            {sortOrder === 'NEWEST'
              ? isVietnamese
                ? 'Mới nhất'
                : 'Newest'
              : isVietnamese
                ? 'Cũ nhất'
                : 'Oldest'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  )
}
