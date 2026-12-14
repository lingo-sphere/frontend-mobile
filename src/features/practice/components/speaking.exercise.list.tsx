// Danh mục bài Speaking kết hợp tìm kiếm, bộ lọc và các thẻ bài tập có icon nhận diện.
import { FlatList, Text, TouchableOpacity, View } from 'react-native'
import { ListFilter, RotateCcw, SearchX } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'
import type { BackendSpeakingExercise } from '@/features/practice/types/speaking'
import { useSpeakingExerciseFilters } from '@/features/practice/hooks/use.speaking.exercise.filters'
import { SpeakingExerciseCard } from '@/features/practice/components/speaking.exercise.card'
import { SpeakingExerciseFilters } from '@/features/practice/components/speaking.exercise.filters'

interface SpeakingExerciseListProps {
  exercises: BackendSpeakingExercise[]
  initialContextId?: string
  initialGrammarId?: string
  initialTypeFilter?: string
  onContextChange?: (value: string) => void
  onGrammarChange?: (value: string) => void
  onSelectExercise: (exercise: BackendSpeakingExercise) => void
}

export function SpeakingExerciseList({
  exercises,
  initialContextId,
  initialGrammarId,
  initialTypeFilter,
  onContextChange,
  onGrammarChange,
  onSelectExercise,
}: SpeakingExerciseListProps) {
  const filters = useSpeakingExerciseFilters(exercises, {
    initialContextId,
    initialGrammarId,
    initialTypeFilter,
    onContextChange,
    onGrammarChange,
  })
  const { i18n } = useTranslation()
  const vi = i18n.language.startsWith('vi')
  const { colors } = useTheme()

  return (
    <View className="flex-1 bg-background">
      <SpeakingExerciseFilters filters={filters} />
      <FlatList
        data={filters.filteredExercises}
        keyExtractor={(item) => item._id}
        contentContainerStyle={{ padding: 16, paddingBottom: 80 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View className="mb-3 flex-row flex-wrap items-center justify-between gap-2">
            <View className="flex-row items-center gap-2">
              <ListFilter size={14} color={colors.textTertiary} />
              <Text className="text-xs font-bold text-textSecondary">
                {vi ? 'Bài luyện nói' : 'Speaking exercises'}
              </Text>
              <View className="rounded-full bg-primarySoft px-2 py-0.5">
                <Text className="text-[11px] font-extrabold text-primary">
                  {filters.filteredExercises.length}
                </Text>
              </View>
            </View>
            {filters.hasFilters && (
              <TouchableOpacity
                accessibilityRole="button"
                onPress={filters.resetFilters}
                className="min-h-9 flex-row items-center gap-1.5 px-1"
              >
                <RotateCcw size={12} color={colors.primary} />
                <Text className="text-[11px] font-bold text-primary">
                  {vi ? 'Xóa bộ lọc' : 'Reset filters'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <SpeakingExerciseCard exercise={item} onSelect={onSelectExercise} />
        )}
        ListEmptyComponent={
          <View className="items-center gap-3 rounded-3xl border border-dashed border-border bg-surface px-5 py-10">
            <View className="h-16 w-16 items-center justify-center rounded-2xl bg-primarySoft">
              <SearchX size={28} color={colors.primary} />
            </View>
            <Text className="text-center text-base font-bold text-textPrimary">
              {vi ? 'Chưa tìm thấy bài phù hợp' : 'No matching exercises'}
            </Text>
            <Text className="text-center text-sm leading-5 text-textSecondary">
              {vi
                ? 'Thử một từ khóa khác hoặc xóa bộ lọc để khám phá thêm bài luyện nói.'
                : 'Try another search or reset the filters to find more speaking exercises.'}
            </Text>
            {filters.hasFilters ? (
              <TouchableOpacity
                accessibilityRole="button"
                onPress={filters.resetFilters}
                className="mt-1 min-h-11 items-center justify-center rounded-xl bg-primary px-5 py-3"
              >
                <Text className="text-sm font-bold text-white">
                  {vi ? 'Xóa bộ lọc' : 'Reset filters'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        }
      />
    </View>
  )
}
