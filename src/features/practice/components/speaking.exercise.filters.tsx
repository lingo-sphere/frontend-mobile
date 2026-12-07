// Bộ tìm kiếm và chip lọc Speaking dùng chung icon với các thẻ bài tập.
import { useState } from 'react'
import {
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { GraduationCap, Search, SlidersHorizontal, X } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'
import { AnimatedSelectionChip } from '@/components/ui/motion/animated.selection.chip'
import { ContextFilter } from '@/features/practice/components/context.filter'
import {
  speakingCefrLevels,
  speakingDifficulties,
  speakingParts,
  speakingTypes,
} from '@/features/practice/lib/speaking.catalog'
import type { useSpeakingExerciseFilters } from '@/features/practice/hooks/use.speaking.exercise.filters'

interface Props {
  filters: ReturnType<typeof useSpeakingExerciseFilters>
}

export function SpeakingExerciseFilters({ filters }: Props) {
  const [expanded, setExpanded] = useState(false)
  const { i18n } = useTranslation()
  const vi = i18n.language.startsWith('vi')
  const { colors } = useTheme()
  const selectedPart = speakingParts.find(
    (part) => part.id === filters.selectedPart,
  )

  return (
    <View className="gap-3 border-b border-border bg-surface px-4 pb-3 pt-3">
      <View className="flex-row items-center gap-2">
        <View className="min-h-12 flex-1 flex-row items-center gap-2.5 rounded-2xl border border-border bg-surfaceSubtle px-3">
          <Search size={18} color={colors.textTertiary} />
          <TextInput
            accessibilityLabel={
              vi ? 'Tìm bài luyện nói' : 'Search speaking exercises'
            }
            className="min-w-0 flex-1 py-3 text-sm text-textPrimary"
            placeholder={
              vi ? 'Bạn muốn luyện chủ đề gì?' : 'Find a topic to practice'
            }
            placeholderTextColor={colors.textTertiary}
            value={filters.searchQuery}
            onChangeText={filters.setSearchQuery}
            autoCorrect={false}
            returnKeyType="search"
          />
          {Boolean(filters.searchQuery) ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={vi ? 'Xóa tìm kiếm' : 'Clear search'}
              onPress={() => filters.setSearchQuery('')}
              hitSlop={10}
            >
              <X size={16} color={colors.textSecondary} />
            </TouchableOpacity>
          ) : null}
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={
            vi
              ? 'Bộ lọc dạng bài, trình độ và độ khó'
              : 'Exercise type, CEFR and difficulty filters'
          }
          accessibilityState={{ expanded }}
          onPress={() => setExpanded((value) => !value)}
          className={`h-12 w-12 items-center justify-center rounded-2xl border ${
            expanded
              ? 'border-primary bg-primarySoft'
              : 'border-border bg-surface'
          }`}
        >
          <SlidersHorizontal size={20} color={colors.primary} />
          {filters.activeFilterCount > 0 ? (
            <View className="absolute -right-1 -top-1 h-5 min-w-5 items-center justify-center rounded-full border-2 border-surface bg-primary px-1">
              <Text className="text-[9px] font-bold text-white">
                {filters.activeFilterCount}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>

      {selectedPart ? (
        <Text className="text-[11px] font-bold text-textSecondary">
          {vi ? selectedPart.vi : selectedPart.en}
        </Text>
      ) : null}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingBottom: 2 }}
        keyboardShouldPersistTaps="handled"
      >
        {speakingParts.map((part) => (
          <AnimatedSelectionChip
            key={part.id}
            label={
              part.id === 'ALL' ? (vi ? part.vi : part.en) : `Part ${part.id}`
            }
            icon={part.icon}
            selected={filters.selectedPart === part.id}
            onPress={() => filters.setSelectedPart(part.id)}
            pill={false}
          />
        ))}
      </ScrollView>

      {expanded ? (
        <View className="gap-3 border-t border-border pt-3">
          <ContextFilter
            domain="SPEAKING"
            value={filters.selectedContext}
            onChange={filters.setSelectedContext}
          />
          <Text className="text-[10px] font-bold uppercase tracking-wider text-textTertiary">
            {vi ? 'Dạng bài luyện' : 'Exercise type'}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingBottom: 2 }}
            keyboardShouldPersistTaps="handled"
          >
            {speakingTypes.map((type) => (
              <AnimatedSelectionChip
                key={type.id}
                label={vi ? type.vi : type.en}
                icon={type.icon}
                selected={filters.selectedType === type.id}
                onPress={() => filters.setSelectedType(type.id)}
              />
            ))}
          </ScrollView>
          <Text className="text-[10px] font-bold uppercase tracking-wider text-textTertiary">
            {vi ? 'Trình độ CEFR' : 'CEFR level'}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingBottom: 2 }}
            keyboardShouldPersistTaps="handled"
          >
            {speakingCefrLevels.map((cefr) => (
              <AnimatedSelectionChip
                key={cefr.id}
                label={vi ? cefr.vi : cefr.en}
                icon={cefr.id === 'ALL' ? GraduationCap : undefined}
                selected={filters.selectedCefr === cefr.id}
                onPress={() => filters.setSelectedCefr(cefr.id)}
              />
            ))}
          </ScrollView>
          <Text className="text-[10px] font-bold uppercase tracking-wider text-textTertiary">
            {vi ? 'Mức độ thử thách' : 'Difficulty'}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingBottom: 2 }}
            keyboardShouldPersistTaps="handled"
          >
            {speakingDifficulties.map((level) => (
              <AnimatedSelectionChip
                key={level.id}
                label={vi ? level.vi : level.en}
                icon={level.icon}
                selected={filters.selectedLevel === level.id}
                onPress={() => filters.setSelectedLevel(level.id)}
              />
            ))}
          </ScrollView>
        </View>
      ) : null}
    </View>
  )
}
