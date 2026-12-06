/**
 * @file grammar-level-selector.tsx
 * @description Bộ chọn 5 cấp độ ngữ pháp CEFR (A1 -> C1) kèm chỉ báo Khóa / Mở trên Mobile
 */

import { View, Text, TouchableOpacity, ScrollView } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Lock } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { CEFRLevel, GrammarLevelSummary } from '@/features/practice/types/grammar.practice'

interface GrammarLevelSelectorProps {
  selectedLevel: CEFRLevel
  levels: GrammarLevelSummary[]
  onSelectLevel: (level: CEFRLevel) => void
}

const CEFR_LEVEL_METAS: Array<{
  level: CEFRLevel
  name: string
  desc: string
  descEn: string
}> = [
  { level: 'A1', name: 'Beginner', desc: 'Nền tảng', descEn: 'Foundation' },
  { level: 'A2', name: 'Elementary', desc: 'Cơ bản', descEn: 'Basic' },
  { level: 'B1', name: 'Intermediate', desc: 'Độc lập', descEn: 'Independent' },
  { level: 'B2', name: 'Upper-Inter', desc: 'Phức tạp', descEn: 'Complex' },
  { level: 'C1', name: 'Advanced', desc: 'Nâng cao', descEn: 'Advanced' },
  { level: 'C2', name: 'Proficient', desc: 'Thành thạo', descEn: 'Mastery' },
]

export function GrammarLevelSelector({
  selectedLevel,
  levels,
  onSelectLevel,
}: GrammarLevelSelectorProps) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  return (
    <View className="mb-3">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-2.5 px-4 py-1"
      >
        {CEFR_LEVEL_METAS.map((item) => {
          const isSelected = selectedLevel === item.level
          const levelData = levels.find((l) => l.level === item.level)
          const isUnlocked = levelData
            ? levelData.is_unlocked
            : item.level === 'A1'

          return (
            <TouchableOpacity
              key={item.level}
              onPress={() => onSelectLevel(item.level)}
              activeOpacity={0.8}
              className={`w-28 p-3 rounded-2xl border ${
                isSelected
                  ? 'bg-primary/10 border-primary shadow-sm'
                  : 'bg-surface border-border'
              }`}
            >
              {/* Header row: Level code & Lock/Unlock badge */}
              <View className="flex-row items-center justify-between mb-1.5">
                <Text
                  className={`text-base font-black ${
                    isSelected ? 'text-primary' : 'text-textPrimary'
                  }`}
                >
                  {item.level}
                </Text>

                {!isUnlocked ? (
                  <View className="w-5 h-5 rounded-full bg-surfaceSubtle items-center justify-center">
                    <Lock size={11} color={theme.colors.textTertiary} />
                  </View>
                ) : (
                  <View className="px-1.5 py-0.5 rounded bg-emerald-500/15">
                    <Text className="text-[9px] font-black text-emerald-700">
                      {isVi ? 'MỞ' : 'OPEN'}
                    </Text>
                  </View>
                )}
              </View>

              {/* Title & subtitle */}
              <Text
                className={`text-xs font-bold leading-4 ${
                  isSelected ? 'text-primary' : 'text-textPrimary'
                }`}
                numberOfLines={1}
              >
                {item.name}
              </Text>

              <Text className="text-[10px] text-textTertiary font-medium mt-0.5">
                {isVi ? item.desc : item.descEn}
              </Text>
            </TouchableOpacity>
          )
        })}
      </ScrollView>
    </View>
  )
}
