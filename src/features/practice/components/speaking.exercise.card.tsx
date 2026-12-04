// Thẻ bài Speaking có icon theo dạng bài, độ khó và thời gian luyện tập.
import { Text, View } from 'react-native'
import {
  ArrowUpRight,
  GraduationCap,
  Mic,
  Play,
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
  const vi = i18n.language.startsWith('vi')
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
      className="mb-3 rounded-3xl border border-border bg-surface p-4"
    >
      <View className="flex-row items-start gap-3">
        <View
          className={`h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${appearance.background}`}
        >
          <TypeIcon size={24} color={appearance.color} strokeWidth={1.8} />
        </View>
        <View className="flex-1 min-w-0 gap-1">
          <Text className="text-[11px] font-bold uppercase tracking-wide text-textTertiary">
            Part {exercise.toeic_part ?? 1}
          </Text>
          <Text className="text-sm font-extrabold text-textPrimary">
            {vi ? appearance.vi : appearance.en}
          </Text>
        </View>
        <View className="shrink flex-row flex-wrap items-center justify-end gap-1.5 rounded-full bg-surfaceSubtle px-2.5 py-1.5">
          <DifficultyIcon size={13} color={difficulty.color} />
          <Text className="text-[11px] font-bold text-textSecondary">
            {difficulty.label}
          </Text>
        </View>
      </View>

      <Text className="mt-3 text-[15px] font-extrabold leading-[22px] text-textPrimary">
        {title}
      </Text>
      {!!description && (
        <Text
          numberOfLines={2}
          className="mt-1.5 text-xs leading-5 text-textSecondary"
        >
          {description}
        </Text>
      )}

      <View className="mt-3 flex-row flex-wrap items-center gap-2">
        <View className="flex-row items-center gap-1.5 rounded-lg bg-surfaceSubtle px-2 py-1">
          <Timer size={12} color={colors.textTertiary} />
          <Text className="text-[11px] font-medium text-textSecondary">
            {vi ? 'Chuẩn bị' : 'Prepare'} {exercise.preparation_time_seconds}s
          </Text>
        </View>
        <View className="flex-row items-center gap-1.5 rounded-lg bg-surfaceSubtle px-2 py-1">
          <Mic size={12} color={colors.textTertiary} />
          <Text className="text-[11px] font-medium text-textSecondary">
            {vi ? 'Nói' : 'Speak'} {exercise.response_time_seconds}s
          </Text>
        </View>
        <View className="flex-row items-center gap-1.5 rounded-lg bg-surfaceSubtle px-2 py-1">
          <GraduationCap size={13} color={colors.textTertiary} />
          <Text className="text-[11px] font-semibold text-textSecondary">
            {exercise.cefr_level}
          </Text>
        </View>
      </View>

      <View className="mt-4 min-h-11 flex-row items-center justify-between rounded-2xl bg-primary px-4 py-2.5">
        <View className="flex-row items-center gap-2">
          <Play size={14} fill="#ffffff" color="#ffffff" />
          <Text className="text-xs font-bold text-white">
            {vi ? 'Luyện ngay' : 'Start practice'}
          </Text>
        </View>
        <ArrowUpRight size={17} color="#ffffff" />
      </View>
    </AnimatedPressable>
  )
}
