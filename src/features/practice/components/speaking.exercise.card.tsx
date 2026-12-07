// Thẻ bài Speaking có icon theo dạng bài, độ khó và thời gian luyện tập.
import { Text, View } from 'react-native'
import {
  ChevronRight,
  GraduationCap,
  Mic,
  Timer,
} from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import {
  getSpeakingAppearance,
  getSpeakingDifficulty,
} from '@/features/practice/lib/speaking.catalog'
import type { BackendSpeakingExercise } from '@/features/practice/types/speaking'

interface Props {
  exercise: BackendSpeakingExercise
  onSelect: (exercise: BackendSpeakingExercise) => void
}

export function SpeakingExerciseCard({ exercise, onSelect }: Props) {
  const { i18n } = useTranslation()
  const vi = i18n.language !== 'en'
  const { colors } = useTheme()
  const appearance = getSpeakingAppearance(exercise.exercise_type)
  const difficulty = getSpeakingDifficulty(exercise.difficulty_level, vi)
  const TypeIcon = appearance.icon
  const DifficultyIcon = difficulty.icon
  const title = vi ? exercise.title_vi || exercise.title : exercise.title
  const description =
    exercise.prompt_text_en || exercise.description_vi || exercise.description

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={`${vi ? 'Luyện nói' : 'Practice speaking'}: ${title}`}
      onPress={() => onSelect(exercise)}
      scaleTo={0.985}
      className="mb-2.5 rounded-2xl border border-border bg-surface p-3.5"
    >
      <View className="flex-row items-center gap-3">
        <View
          className={`h-10 w-10 shrink-0 items-center justify-center rounded-xl ${appearance.background}`}
        >
          <TypeIcon size={20} color={appearance.color} strokeWidth={1.8} />
        </View>
        <View className="flex-1 min-w-0 gap-0.5">
          <Text className="text-[11px] font-bold uppercase tracking-wide text-textTertiary">
            Part {exercise.toeic_part ?? 1}
          </Text>
          <Text className="text-sm font-extrabold text-textPrimary" numberOfLines={1}>
            {vi ? appearance.vi : appearance.en}
          </Text>
        </View>
        <View className="shrink-0 flex-row items-center gap-1 rounded-full bg-surfaceSubtle px-2.5 py-1">
          <DifficultyIcon size={12} color={difficulty.color} />
          <Text className="text-[11px] font-bold text-textSecondary">
            {difficulty.label}
          </Text>
        </View>
      </View>

      <Text
        numberOfLines={2}
        className="mt-2.5 text-[15px] font-extrabold leading-[21px] text-textPrimary"
      >
        {title}
      </Text>
      {Boolean(description) ? (
        <Text
          numberOfLines={2}
          className="mt-1 text-xs leading-[18px] text-textSecondary"
        >
          {description}
        </Text>
      ) : null}

      <View className="mt-3 flex-row items-center justify-between gap-2">
        <View className="flex-1 flex-row flex-wrap items-center gap-1.5">
          <View className="flex-row items-center gap-1 rounded-lg bg-surfaceSubtle px-2 py-1">
            <Timer size={12} color={colors.textTertiary} />
            <Text className="text-[11px] font-medium text-textSecondary">
              {vi ? 'Chuẩn bị' : 'Prep'} {exercise.preparation_time_seconds}s
            </Text>
          </View>
          <View className="flex-row items-center gap-1 rounded-lg bg-surfaceSubtle px-2 py-1">
            <Mic size={12} color={colors.textTertiary} />
            <Text className="text-[11px] font-medium text-textSecondary">
              {vi ? 'Nói' : 'Speak'} {exercise.response_time_seconds}s
            </Text>
          </View>
          {Boolean(exercise.cefr_level) ? (
            <View className="flex-row items-center gap-1 rounded-lg bg-surfaceSubtle px-2 py-1">
              <GraduationCap size={12} color={colors.textTertiary} />
              <Text className="text-[11px] font-semibold text-textSecondary">
                {exercise.cefr_level}
              </Text>
            </View>
          ) : null}
        </View>

        <View className="shrink-0 flex-row items-center gap-0.5 pl-1">
          <Text className="text-xs font-extrabold text-primary">
            {vi ? 'Luyện' : 'Practice'}
          </Text>
          <ChevronRight size={15} color={colors.primary} strokeWidth={2.4} />
        </View>
      </View>
    </AnimatedPressable>
  )
}
