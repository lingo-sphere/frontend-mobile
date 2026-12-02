// Thẻ hiển thị bộ thẻ từ vựng chuẩn hệ thống với thanh nhấn sắc độ, nhãn CEFR/Band/Part và hiệu ứng nhấn mượt trên di động
import { View, Text, Pressable } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { useTranslation } from 'react-i18next'
import { Layers, ChevronRight, Check } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import type { Deck } from '@/features/vocabulary/schemas/vocabulary.schema'

export interface SystemDeckCardProps {
  deck: Deck
  isEnrolled?: boolean
  onPress: (deckId: string) => void
}

function getLevelAccent(cefrLevel: string | null | undefined, primaryColor: string, isDark: boolean) {
  const level = (cefrLevel || 'A2').toUpperCase()
  if (level.startsWith('C')) {
    return {
      bar: '#10B981',
      iconBg: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5',
      iconBorder: isDark ? 'rgba(16, 185, 129, 0.35)' : '#A7F3D0',
      iconColor: '#10B981',
      badgeBg: isDark ? 'rgba(16, 185, 129, 0.18)' : '#ECFDF5',
      badgeText: isDark ? '#34D399' : '#047857',
    }
  }
  if (level.startsWith('B')) {
    return {
      bar: '#8B5CF6',
      iconBg: isDark ? 'rgba(139, 92, 246, 0.18)' : '#F5F3FF',
      iconBorder: isDark ? 'rgba(139, 92, 246, 0.35)' : '#DDD6FE',
      iconColor: isDark ? '#A78BFA' : '#7C3AED',
      badgeBg: isDark ? 'rgba(139, 92, 246, 0.18)' : '#F5F3FF',
      badgeText: isDark ? '#C4B5FD' : '#6D28D9',
    }
  }
  return {
    bar: primaryColor,
    iconBg: isDark ? 'rgba(79, 70, 229, 0.18)' : '#EEF2FF',
    iconBorder: isDark ? 'rgba(99, 102, 241, 0.35)' : '#C7D2FE',
    iconColor: isDark ? '#818CF8' : primaryColor,
    badgeBg: isDark ? 'rgba(79, 70, 229, 0.2)' : '#EEF2FF',
    badgeText: isDark ? '#A5B4FC' : primaryColor,
  }
}

export function SystemDeckCard({ deck, isEnrolled = false, onPress }: SystemDeckCardProps) {
  const { t, i18n } = useTranslation()
  const { colors, isDark } = useTheme()
  const isVi = i18n.language !== 'en'
  const scale = useSharedValue(1)

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  const deckId = String(deck._id || deck.id || '')
  const cardCount = deck.card_count || deck.total_cards || 0
  const rawName = isVi
    ? deck.name_vi || deck.name || t('vocabulary.title')
    : deck.name || deck.name_vi || t('vocabulary.title')
  const description = isVi
    ? deck.description_vi || deck.description || ''
    : deck.description || deck.description_vi || ''

  const unitMatch = rawName.match(/^(Unit\s*\d+)[\s:\-–]+\s*(.*)$/i)
  const unitLabel = unitMatch ? unitMatch[1] : null
  const remainder = unitMatch ? unitMatch[2] : rawName

  const partMatch = remainder.match(/^(Part\s*[\d\-]+)\s*[\-–]\s*(.*)$/i)
  const rawExamPart =
    typeof deck.settings?.exam_part === 'string'
      ? deck.settings.exam_part.replace(/^PART_/i, 'Part ').replace('_', '-')
      : null
  const partLabel = partMatch ? partMatch[1] : rawExamPart
  const displayTitle = partMatch ? partMatch[2] : remainder

  const targetBand =
    typeof deck.settings?.target_band === 'string' ? deck.settings.target_band : undefined
  const accent = getLevelAccent(deck.cefr_level, colors.primary, isDark)

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={() => onPress(deckId)}
        onPressIn={() => {
          scale.set(withSpring(0.98, { damping: 18, stiffness: 320 }))
        }}
        onPressOut={() => {
          scale.set(withSpring(1, { damping: 16, stiffness: 260 }))
        }}
        style={{
          backgroundColor: colors.surface,
          borderRadius: 22,
          borderWidth: 1,
          borderColor: isEnrolled ? (isDark ? 'rgba(16, 185, 129, 0.4)' : '#A7F3D0') : colors.border,
          overflow: 'hidden',
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: isDark ? 0.2 : 0.045,
          shadowRadius: 10,
          elevation: 2,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'stretch' }}>
          <View style={{ width: 4, backgroundColor: isEnrolled ? '#10B981' : accent.bar }} />

          <View style={{ flex: 1, padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, marginRight: 8 }}>
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 16,
                  backgroundColor: accent.iconBg,
                  borderWidth: 1,
                  borderColor: accent.iconBorder,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Layers size={20} color={accent.iconColor} strokeWidth={2.1} />
              </View>

              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 5, marginBottom: 5 }}>
                  {unitLabel ? (
                    <View className="bg-warningSoft px-2 py-0.5 rounded-md border border-warning/25">
                      <Text className="text-[10px] font-black text-warning">{unitLabel}</Text>
                    </View>
                  ) : null}
                  {partLabel ? (
                    <View className="bg-infoSoft px-2 py-0.5 rounded-md border border-info/25">
                      <Text className="text-[10px] font-black text-info">{partLabel}</Text>
                    </View>
                  ) : null}
                  <View
                    style={{
                      backgroundColor: accent.badgeBg,
                      paddingHorizontal: 7,
                      paddingVertical: 2,
                      borderRadius: 6,
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '900', color: accent.badgeText }}>
                      {deck.cefr_level || 'A2'}
                    </Text>
                  </View>
                  {targetBand ? (
                    <View className="bg-surfaceSubtle px-2 py-0.5 rounded-md">
                      <Text className="text-[10px] font-extrabold text-textSecondary">
                        Band {targetBand}
                      </Text>
                    </View>
                  ) : null}
                  {isEnrolled ? (
                    <View className="flex-row items-center gap-0.5 bg-successSoft px-2 py-0.5 rounded-md border border-success/25">
                      <Check size={10} color="#10B981" strokeWidth={2.8} />
                      <Text className="text-[10px] font-extrabold text-success">
                        {isVi ? 'Đang học' : 'Enrolled'}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <Text className="text-[13.5px] font-black text-textPrimary leading-5" numberOfLines={2}>
                  {displayTitle}
                </Text>

                <View className="flex-row items-center gap-2 mt-1.5">
                  <View className="px-2 py-0.5 rounded-md bg-surfaceSubtle">
                    <Text className="text-[10.5px] font-bold text-textSecondary">
                      {t('vocabulary.cardsUnit', { count: cardCount })}
                    </Text>
                  </View>
                  {description ? (
                    <Text className="text-[11px] text-textTertiary flex-1" numberOfLines={1}>
                      {description}
                    </Text>
                  ) : null}
                </View>
              </View>
            </View>

            <View className="w-8 h-8 rounded-xl bg-surfaceSubtle items-center justify-center border border-border">
              <ChevronRight size={16} color={colors.textTertiary} />
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  )
}
