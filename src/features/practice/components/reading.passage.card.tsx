/**
 * @file reading-passage-card.tsx
 * @description Card hiển thị thông tin bài đọc và nút luyện tập trên Mobile
 */

import { View, Text, TouchableOpacity } from 'react-native'
import { Clock, FileText, ArrowRight, Layers } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { ReadingPassage } from '@/features/practice/types/reading.practice'

interface ReadingPassageCardProps {
  passage: ReadingPassage
  onStartPractice: (passage: ReadingPassage) => void
}

export function ReadingPassageCard({
  passage,
  onStartPractice,
}: ReadingPassageCardProps) {
  const questionCount = passage.question_count ?? passage.questions?.length ?? 0
  const wordCount = passage.word_count || 0
  const estimatedMins = passage.estimated_reading_time_minutes || 5

  const readingTypeLabel = (() => {
    switch (passage.reading_type) {
      case 'PART_6':
        return 'TOEIC Part 6'
      case 'PART_7':
        return 'TOEIC Part 7'
      case 'REAL_WORLD_TASK':
        return 'Nhiệm Vụ Thực Tế'
      case 'INFO_MATCHING':
        return 'Ghép Nối Thông Tin'
      default:
        return 'Đọc Hiểu'
    }
  })()

  return (
    <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm mb-3">
      {/* Top Meta: CEFR badge, Reading type, Estimated time */}
      <View className="flex-row items-center justify-between mb-2">
        <View className="flex-row items-center gap-1.5">
          <View className="bg-primary/10 px-2 py-0.5 rounded-lg border border-primary/20">
            <Text className="text-[10px] font-black text-primary">
              {passage.cefr_level || 'B1'}
            </Text>
          </View>
          <View className="bg-surfaceSubtle px-2 py-0.5 rounded-lg border border-border/60">
            <Text className="text-[10px] font-bold text-textTertiary">
              {readingTypeLabel}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-1">
          <Clock size={12} color={theme.colors.textTertiary} />
          <Text className="text-[11px] font-semibold text-textTertiary">
            ~{estimatedMins} phút
          </Text>
        </View>
      </View>

      {/* Titles */}
      <Text
        className="text-sm font-black text-textPrimary leading-5 mb-0.5"
        numberOfLines={2}
      >
        {passage.title_vi || passage.title}
      </Text>
      {passage.title_vi ? (
        <Text
          className="text-[11px] text-textTertiary font-medium mb-2"
          numberOfLines={1}
        >
          {passage.title}
        </Text>
      ) : null}

      {/* Content Summary */}
      <Text
        className="text-xs text-textSecondary leading-4 mb-3 font-medium"
        numberOfLines={2}
      >
        {passage.content_summary ||
          passage.content.replace(/\s+/g, ' ').slice(0, 100) + '...'}
      </Text>

      {/* Word count & Questions info */}
      <View className="flex-row items-center justify-between pt-2.5 border-t border-border/50 mb-3">
        <View className="flex-row items-center gap-1">
          <FileText size={12} color={theme.colors.textTertiary} />
          <Text className="text-[11px] font-medium text-textTertiary">
            {wordCount} từ
          </Text>
        </View>

        <View className="flex-row items-center gap-1">
          <Layers size={12} color={theme.colors.textTertiary} />
          <Text className="text-[11px] font-bold text-primary">
            {questionCount} câu hỏi
          </Text>
        </View>
      </View>

      {/* Start Button */}
      <TouchableOpacity
        onPress={() => onStartPractice(passage)}
        activeOpacity={0.85}
        className="py-3 rounded-2xl bg-primary flex-row items-center justify-center gap-1.5 shadow-sm"
      >
        <Text className="text-xs font-black text-primaryForeground">
          Luyện tập ngay
        </Text>
        <ArrowRight size={14} color="#ffffff" />
      </TouchableOpacity>
    </View>
  )
}
