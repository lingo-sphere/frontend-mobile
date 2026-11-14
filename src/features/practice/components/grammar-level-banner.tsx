/**
 * @file grammar-level-banner.tsx
 * @description Banner tóm tắt tiến độ và điều kiện mở khóa cấp độ ngữ pháp trên Mobile
 */

import { View, Text } from 'react-native'
import { BookCheck, Award } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { GrammarLevelSummary } from '../types/grammar-practice'

interface GrammarLevelBannerProps {
  levelSummary?: GrammarLevelSummary
  topicCount: number
}

export function GrammarLevelBanner({
  levelSummary,
  topicCount,
}: GrammarLevelBannerProps) {
  if (!levelSummary) return null

  return (
    <View className="mx-4 mb-4 p-4 rounded-3xl bg-primary/5 border border-primary/20 shadow-sm">
      <View className="flex-row items-center gap-2 mb-1">
        <View className="px-2 py-0.5 rounded-lg bg-primary">
          <Text className="text-[10px] font-black text-white">
            Level {levelSummary.level}
          </Text>
        </View>
        <Text
          className="text-xs font-black text-textPrimary flex-1"
          numberOfLines={1}
        >
          {levelSummary.display_name} — {levelSummary.meaning}
        </Text>
      </View>

      <Text className="text-[11px] text-textSecondary leading-4 mb-3 font-medium">
        Hoàn thành 80% chủ điểm và đạt 80% độ chính xác để tự động mở khóa cấp
        độ kế tiếp.
      </Text>

      {/* 2 Metrics */}
      <View className="flex-row items-center pt-2.5 border-t border-primary/15 gap-4">
        <View className="flex-row items-center gap-1.5 flex-1">
          <BookCheck size={14} color={theme.colors.primary} />
          <Text className="text-xs font-bold text-textPrimary">
            {topicCount}{' '}
            <Text className="font-medium text-textTertiary">chủ đề</Text>
          </Text>
        </View>

        <View className="w-[1px] h-4 bg-primary/20" />

        <View className="flex-row items-center gap-1.5 flex-1">
          <Award size={14} color={theme.colors.success} />
          <Text className="text-xs font-bold text-textPrimary">
            {levelSummary.total_attempts
              ? `${levelSummary.accuracy_rate}%`
              : 'Chưa có bài làm'}{' '}
            <Text className="font-medium text-textTertiary">chính xác</Text>
          </Text>
        </View>
      </View>
    </View>
  )
}
