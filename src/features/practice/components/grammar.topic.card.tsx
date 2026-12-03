/**
 * @file grammar-topic-card.tsx
 * @description Card hiển thị chủ điểm ngữ pháp và nút bắt đầu bài tập luyện tập trên Mobile
 */

import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native'
import { Play, CheckCircle2 } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { GrammarTopicItem } from '@/features/practice/types/grammar.practice'

interface GrammarTopicCardProps {
  topic: GrammarTopicItem
  isStarting: boolean
  onStartPractice: (topic: GrammarTopicItem) => void
}

export function GrammarTopicCard({
  topic,
  isStarting,
  onStartPractice,
}: GrammarTopicCardProps) {
  return (
    <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm mb-3">
      {/* Top Meta: Category & Questions */}
      <View className="flex-row items-center justify-between mb-2">
        <View className="bg-primary/10 px-2.5 py-0.5 rounded-full border border-primary/20">
          <Text className="text-[10px] font-black text-primary">
            {topic.category}
          </Text>
        </View>

        <View className="flex-row items-center gap-1">
          {!!topic.is_completed && (
            <CheckCircle2 size={13} color={theme.colors.success} />
          )}
          <Text className="text-[11px] text-textTertiary font-semibold">
            {topic.total_questions} bài tập
          </Text>
        </View>
      </View>

      {/* Titles */}
      <Text className="text-sm font-black text-textPrimary leading-5 mb-0.5">
        {topic.name_vi || topic.name_en}
      </Text>
      <Text className="text-xs text-textSecondary font-medium mb-2.5">
        {topic.name_en}
      </Text>

      {/* Structure Pattern Box */}
      {topic.structure_pattern ? (
        <View className="bg-surfaceSubtle rounded-2xl p-2.5 border border-border/60 mb-3">
          <Text className="text-[9px] font-black text-textTertiary uppercase tracking-wider mb-0.5">
            Cấu trúc:
          </Text>
          <Text
            className="font-mono text-xs font-bold text-primary"
            numberOfLines={3}
          >
            {topic.structure_pattern}
          </Text>
        </View>
      ) : null}

      {/* Start Button */}
      <TouchableOpacity
        onPress={() => onStartPractice(topic)}
        disabled={isStarting || !topic.is_unlocked || topic.total_questions < 6}
        activeOpacity={0.85}
        className={`py-3 rounded-2xl bg-primary flex-row items-center justify-center gap-1.5 shadow-sm ${
          isStarting || !topic.is_unlocked || topic.total_questions < 6
            ? 'opacity-50'
            : ''
        }`}
      >
        {isStarting ? (
          <ActivityIndicator size="small" color="#ffffff" />
        ) : (
          <>
            <Play size={14} color="#ffffff" />
            <Text className="text-xs font-black text-primaryForeground">
              {!topic.is_unlocked
                ? 'Chưa mở khóa'
                : topic.total_questions < 6
                  ? 'Chưa đủ câu hỏi để luyện'
                  : 'Luyện tập ngay'}
            </Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  )
}
