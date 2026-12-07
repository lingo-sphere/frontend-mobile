/**
 * @file grammar-level-selector.tsx
 * @description Bộ chọn 5 cấp độ ngữ pháp CEFR (A1 -> C1) kèm chỉ báo Khóa / Mở trên Mobile
 */

import { View, Text, TouchableOpacity, ScrollView } from 'react-native'
import { Lock, CheckCircle2 } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'
import type { CEFRLevel, GrammarLevelSummary } from '@/features/practice/types/grammar.practice'

interface GrammarLevelSelectorProps {
  selectedLevel: CEFRLevel
  levels: GrammarLevelSummary[]
  onSelectLevel: (level: CEFRLevel) => void
}

const CEFR_LEVEL_METAS: Array<{
  level: CEFRLevel
  name: string
  descVi: string
  descEn: string
}> = [
  { level: 'A1', name: 'Beginner', descVi: 'Nền tảng', descEn: 'Foundation' },
  { level: 'A2', name: 'Elementary', descVi: 'Cơ bản', descEn: 'Basic' },
  { level: 'B1', name: 'Intermediate', descVi: 'Độc lập', descEn: 'Independent' },
  { level: 'B2', name: 'Upper-Inter', descVi: 'Phức tạp', descEn: 'Complex' },
  { level: 'C1', name: 'Advanced', descVi: 'Nâng cao', descEn: 'Proficient' },
]

export function GrammarLevelSelector({
  selectedLevel,
  levels,
  onSelectLevel,
}: GrammarLevelSelectorProps) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors } = useTheme()
  return (
    <View className="mb-1">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 10, paddingVertical: 4 }}
      >
        {CEFR_LEVEL_METAS.map((item) => {
          const isSelected = selectedLevel === item.level
          const levelData = levels.find((l) => l.level === item.level)
          const isUnlocked = levelData
            ? levelData.is_unlocked
            : item.level === 'A1'
          const totalTopics = levelData?.total_topics ?? 0
          const completedTopics = levelData?.completed_topics ?? 0
          const completionRate = Math.min(
            100,
            Math.max(
              0,
              Math.round(
                levelData?.completion_rate ??
                  (totalTopics > 0 ? (completedTopics / totalTopics) * 100 : 0),
              ),
            ),
          )
          const accuracyRate = Math.round(levelData?.accuracy_rate ?? 0)
          const isMastered = Boolean(
            isUnlocked &&
              totalTopics > 0 &&
              completionRate >= 80 &&
              accuracyRate >= 80,
          )

          return (
            <TouchableOpacity
              key={item.level}
              onPress={() => {
                if (!isUnlocked) return
                onSelectLevel(item.level)
              }}
              disabled={!isUnlocked}
              activeOpacity={0.8}
              className={`w-36 p-3 rounded-2xl border ${
                !isUnlocked
                  ? 'bg-surface border-border opacity-60'
                  : isSelected
                    ? 'bg-primary/10 border-primary shadow-sm'
                    : 'bg-surface border-border'
              }`}
            >
              {/* Header row: Level code & Lock / Mastered / Open badge */}
              <View className="flex-row items-center justify-between mb-1.5">
                <Text
                  className={`text-base font-black ${
                    isSelected && isUnlocked ? 'text-primary' : 'text-textPrimary'
                  }`}
                >
                  {item.level}
                </Text>

                {!isUnlocked ? (
                  <View className="w-5 h-5 rounded-full bg-surfaceSubtle items-center justify-center">
                    <Lock size={11} color={colors.textTertiary} />
                  </View>
                ) : isMastered ? (
                  <View className="flex-row items-center gap-0.5 px-1.5 py-0.5 rounded bg-successSoft">
                    <CheckCircle2 size={10} color={colors.success} />
                    <Text className="text-[9px] font-black text-success">
                      {isVi ? 'ĐẠT' : 'MASTERED'}
                    </Text>
                  </View>
                ) : (
                  <View className="px-1.5 py-0.5 rounded bg-primary/10">
                    <Text className="text-[9px] font-black text-primary">
                      {isVi ? 'MỞ' : 'OPEN'}
                    </Text>
                  </View>
                )}
              </View>

              {/* Title & subtitle */}
              <Text
                className={`text-xs font-bold leading-4 ${
                  isSelected && isUnlocked ? 'text-primary' : 'text-textPrimary'
                }`}
                numberOfLines={1}
              >
                {item.name}
              </Text>

              <Text className="text-[10px] text-textTertiary font-medium mt-0.5">
                {isVi ? item.descVi : item.descEn}
              </Text>

              {/* Completion progress bar + completed/total + % */}
              <View className="mt-2.5 gap-1">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[10px] font-bold text-textSecondary">
                    {completedTopics}/{totalTopics}
                  </Text>
                  <Text
                    className={`text-[10px] font-extrabold ${
                      isMastered ? 'text-success' : 'text-textSecondary'
                    }`}
                  >
                    {completionRate}%
                  </Text>
                </View>
                <View className="h-1.5 w-full rounded-full bg-surfaceSubtle overflow-hidden">
                  <View
                    className="h-full rounded-full"
                    style={{
                      width: `${completionRate}%`,
                      backgroundColor: isMastered ? colors.success : colors.primary,
                    }}
                  />
                </View>
              </View>
            </TouchableOpacity>
          )
        })}
      </ScrollView>
    </View>
  )
}
