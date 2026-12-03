import {
  practiceDifficultyLabel,
  resolvePracticeDifficulty,
} from '@/features/practice/lib/practice.difficulty'
/**
 * @file writing-exercise-card.tsx
 * @description Thẻ hiển thị bài tập viết phân theo dạng bài TOEIC & Cấp độ CEFR trên Mobile
 */

import { View, Text, TouchableOpacity } from 'react-native'
import {
  Image as ImageIcon,
  Mail,
  PenTool,
  FileText,
  Target,
  ChevronRight,
  Sparkles,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { WritingExercise } from '@/features/practice/types/writing.practice'

interface WritingExerciseCardProps {
  exercise: WritingExercise
  onSelect: (exercise: WritingExercise) => void
}

export function WritingExerciseCard({
  exercise,
  onSelect,
}: WritingExerciseCardProps) {
  const getFormatMeta = (type: string) => {
    switch (type) {
      case 'DESCRIBE_PICTURE':
        return {
          icon: ImageIcon,
          tag: 'Mô tả tranh',
          bg: 'bg-emerald-500/10',
          text: 'text-emerald-700',
          border: 'border-emerald-500/25',
          iconColor: '#059669',
        }
      case 'WRITE_EMAIL':
        return {
          icon: Mail,
          tag: 'Phản hồi email',
          bg: 'bg-blue-500/10',
          text: 'text-blue-700',
          border: 'border-blue-500/25',
          iconColor: '#2563eb',
        }
      case 'EXPRESS_OPINION':
        return {
          icon: PenTool,
          tag: 'Bài luận quan điểm',
          bg: 'bg-orange-500/10',
          text: 'text-orange-700',
          border: 'border-orange-500/25',
          iconColor: '#ea580c',
        }
      default:
        return {
          icon: FileText,
          tag:
            (
              {
                SENTENCE_ARRANGEMENT: 'Sắp xếp câu',
                SENTENCE_COMPLETION: 'Hoàn thành câu',
                PARAPHRASING: 'Diễn đạt lại',
                KEYWORD_WRITING: 'Viết theo từ khóa',
                TOPIC_WRITING: 'Viết theo chủ đề',
                DIARY: 'Nhật ký',
              } as Record<string, string>
            )[type] || 'Bài viết',
          bg: 'bg-purple-500/10',
          text: 'text-purple-700',
          border: 'border-purple-500/25',
          iconColor: '#9333ea',
        }
    }
  }

  const meta = getFormatMeta(exercise.exercise_type)
  const TypeIcon = meta.icon

  const getCefrColor = (level?: string) => {
    switch (level?.toUpperCase()) {
      case 'A1':
      case 'A2':
        return 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30'
      case 'B1':
        return 'bg-blue-500/10 text-blue-700 border-blue-500/30'
      case 'B2':
        return 'bg-amber-500/10 text-amber-800 border-amber-500/30'
      case 'C1':
      case 'C2':
        return 'bg-rose-500/10 text-rose-700 border-rose-500/30'
      default:
        return 'bg-surfaceSubtle text-textSecondary border-border'
    }
  }

  const snippet =
    exercise.prompt_vi ||
    exercise.prompt_en ||
    exercise.prompt ||
    exercise.description_vi ||
    exercise.description ||
    ''

  return (
    <TouchableOpacity
      onPress={() => onSelect(exercise)}
      className="bg-surface rounded-3xl p-4 mb-3 border border-border/80 shadow-xs active:border-orange-500/50"
      activeOpacity={0.8}
    >
      {/* Header Tag & CEFR Badge */}
      <View className="flex-row items-center justify-between mb-2">
        <View
          className={`flex-row items-center gap-1.5 px-2.5 py-0.5 rounded-full border ${meta.bg} ${meta.border}`}
        >
          <TypeIcon size={12} color={meta.iconColor} />
          <Text
            className={`text-[10px] font-black uppercase tracking-wider ${meta.text}`}
          >
            {meta.tag}
          </Text>
        </View>

        <View
          className={`px-2 py-0.5 rounded-md border ${getCefrColor(
            exercise.cefr_level,
          )}`}
        >
          <Text className="text-[10px] font-black uppercase">
            {practiceDifficultyLabel(
              resolvePracticeDifficulty(
                exercise.difficulty_level,
                exercise.writing_level,
                exercise.cefr_level,
              ),
              true,
            )}{' '}
            · {exercise.cefr_level || 'B1'}
          </Text>
        </View>
      </View>

      <Text className="text-[10px] font-bold text-textSecondary mb-1">
        {exercise.grading_standard === 'TOEIC'
          ? 'TOEIC Writing'
          : 'Giao tiếp thực tế'}
      </Text>
      {/* Title */}
      <Text className="text-sm font-black text-textPrimary leading-5 mb-1">
        {exercise.title_vi || exercise.title}
      </Text>

      {/* Snippet / Prompt preview */}
      {snippet ? (
        <Text
          className="text-xs text-textSecondary leading-4 mb-3"
          numberOfLines={2}
        >
          {snippet}
        </Text>
      ) : null}

      {/* Details Footer */}
      <View className="flex-row items-center justify-between pt-2.5 border-t border-border/50">
        <View className="flex-row items-center gap-3">
          {/* Word limits */}
          <View className="flex-row items-center gap-1">
            <Target size={11} color={theme.colors.textTertiary} />
            <Text className="text-[11px] font-bold text-textTertiary">
              {exercise.min_words ?? 0} - {exercise.max_words || '∞'} từ
            </Text>
          </View>

          {/* Keywords count if any */}
          {!!exercise.keywords && exercise.keywords.length > 0 ? (
            <View className="flex-row items-center gap-1">
              <Sparkles size={11} color="#ea580c" />
              <Text className="text-[11px] font-bold text-orange-700">
                {exercise.keywords.length} từ khóa
              </Text>
            </View>
          ) : null}

          {/* Avg Score if available */}
          {typeof exercise.avg_score === 'number' && exercise.avg_score > 0 ? (
            <View className="flex-row items-center gap-1">
              <Text className="text-[11px] font-black text-emerald-600">
                TB: {Math.round(exercise.avg_score)}%
              </Text>
            </View>
          ) : null}
        </View>

        {/* Action arrow */}
        <View className="w-7 h-7 rounded-full bg-surfaceSubtle items-center justify-center border border-border/60">
          <ChevronRight size={14} color={theme.colors.textSecondary} />
        </View>
      </View>
    </TouchableOpacity>
  )
}
