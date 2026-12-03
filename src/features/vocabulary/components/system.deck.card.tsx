// Thẻ hiển thị bộ thẻ từ vựng chuẩn hệ thống dạng lưới 2 cột hoặc danh sách với icon chủ đề và hiệu ứng nhấn mượt trên di động
import { View, Text, Pressable } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { useTranslation } from 'react-i18next'
import { Layers, ChevronRight, Check } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import type { Deck } from '@/features/vocabulary/schemas/vocabulary.schema'
import {
  getSystemDeckVisual,
  type DeckVisualTheme,
} from '@/features/vocabulary/utils/deck.visual.utils'

export interface SystemDeckCardProps {
  deck: Deck
  isEnrolled?: boolean
  variant?: 'grid' | 'list'
  visual?: DeckVisualTheme
  onPress: (deckId: string) => void
}

export function SystemDeckCard({
  deck,
  isEnrolled = false,
  variant = 'grid',
  visual: visualOverride,
  onPress,
}: SystemDeckCardProps) {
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
  const fullTitle = partMatch ? partMatch[2] : remainder

  const compactGridTitle = fullTitle
    .replace(/^Bộ\s+Từ\s+Vựng\s+Trọng\s+Tâm\s*[:\-–]\s*/i, '')
    .replace(/^Essential\s+Vocabulary\s*[:\-–]\s*/i, '')
    .trim()

  const targetBand =
    typeof deck.settings?.target_band === 'string' ? deck.settings.target_band : undefined

  const visual = visualOverride ?? getSystemDeckVisual(deck, isDark)
  const TopicIcon = visual.icon

  if (variant === 'grid') {
    return (
      <Animated.View style={[{ flex: 1 }, animatedStyle]}>
        <Pressable
          onPress={() => onPress(deckId)}
          onPressIn={() => {
            scale.set(withSpring(0.96, { damping: 18, stiffness: 320 }))
          }}
          onPressOut={() => {
            scale.set(withSpring(1, { damping: 16, stiffness: 260 }))
          }}
          style={{
            flex: 1,
            backgroundColor: colors.surface,
            borderRadius: 24,
            padding: 14,
            borderWidth: 1,
            borderColor: isEnrolled
              ? isDark
                ? 'rgba(16, 185, 129, 0.42)'
                : '#A7F3D0'
              : colors.border,
            justifyContent: 'space-between',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: isDark ? 0.22 : 0.045,
            shadowRadius: 10,
            elevation: 2,
          }}
        >
          <View>
            <View className="flex-row items-start justify-between mb-3">
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 16,
                  backgroundColor: visual.iconBg,
                  borderWidth: 1,
                  borderColor: visual.iconBorder,
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                }}
              >
                <TopicIcon size={21} color={visual.iconColor} strokeWidth={2} />
                {isEnrolled ? (
                  <View
                    style={{
                      position: 'absolute',
                      bottom: -3,
                      right: -3,
                      width: 17,
                      height: 17,
                      borderRadius: 8.5,
                      backgroundColor: '#10B981',
                      borderWidth: 2,
                      borderColor: colors.surface,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Check size={9} color="#ffffff" strokeWidth={3} />
                  </View>
                ) : null}
              </View>

              <View className="items-end gap-1">
                <View
                  style={{
                    backgroundColor: visual.badgeBg,
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 8,
                  }}
                >
                  <Text style={{ fontSize: 10, fontWeight: '900', color: visual.badgeText }}>
                    {deck.cefr_level || 'A2'}
                  </Text>
                </View>
                {partLabel ? (
                  <View className="bg-infoSoft px-1.5 py-0.5 rounded-md border border-info/25">
                    <Text className="text-[9px] font-extrabold text-info">{partLabel}</Text>
                  </View>
                ) : unitLabel ? (
                  <View className="bg-warningSoft px-1.5 py-0.5 rounded-md border border-warning/25">
                    <Text className="text-[9px] font-extrabold text-warning">{unitLabel}</Text>
                  </View>
                ) : null}
              </View>
            </View>

            <Text
              className="text-[13.5px] font-black text-textPrimary leading-[18.5px] min-h-[37px]"
              numberOfLines={2}
            >
              {compactGridTitle || fullTitle}
            </Text>

            {targetBand ? (
              <View className="self-start mt-2 bg-surfaceSubtle px-2 py-0.5 rounded-lg border border-border/70">
                <Text className="text-[10px] font-bold text-textSecondary">
                  Band {targetBand}
                </Text>
              </View>
            ) : null}
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: 12,
              paddingTop: 10,
              borderTopWidth: 1,
              borderTopColor: colors.borderLight,
            }}
          >
            <View className="flex-row items-center gap-1">
              <Layers size={11} color={colors.textTertiary} />
              <Text className="text-[10.5px] font-bold text-textSecondary">
                {t('vocabulary.cardsUnit', { count: cardCount })}
              </Text>
            </View>

            {isEnrolled ? (
              <View className="bg-successSoft px-2 py-0.5 rounded-lg border border-success/30">
                <Text className="text-[9.5px] font-black text-success">
                  {isVi ? 'Đang học' : 'Active'}
                </Text>
              </View>
            ) : (
              <View className="w-6 h-6 rounded-lg bg-primarySoft items-center justify-center border border-primary/20">
                <ChevronRight size={13} color={colors.primary} strokeWidth={2.5} />
              </View>
            )}
          </View>
        </Pressable>
      </Animated.View>
    )
  }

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
          borderRadius: 24,
          padding: 15,
          borderWidth: 1,
          borderColor: isEnrolled
            ? isDark
              ? 'rgba(16, 185, 129, 0.42)'
              : '#A7F3D0'
            : colors.border,
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: isDark ? 0.22 : 0.045,
          shadowRadius: 12,
          elevation: 2,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 13 }}>
          <View
            style={{
              width: 50,
              height: 50,
              borderRadius: 18,
              backgroundColor: visual.iconBg,
              borderWidth: 1,
              borderColor: visual.iconBorder,
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
            }}
          >
            <TopicIcon size={23} color={visual.iconColor} strokeWidth={2} />
            {isEnrolled ? (
              <View
                style={{
                  position: 'absolute',
                  bottom: -3,
                  right: -3,
                  width: 18,
                  height: 18,
                  borderRadius: 9,
                  backgroundColor: '#10B981',
                  borderWidth: 2,
                  borderColor: colors.surface,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Check size={10} color="#ffffff" strokeWidth={3} />
              </View>
            ) : null}
          </View>

          <View style={{ flex: 1 }}>
            <Text
              className="text-[14.5px] font-black text-textPrimary leading-[20px]"
              numberOfLines={2}
            >
              {fullTitle}
            </Text>

            {description ? (
              <Text
                className="text-[12px] text-textSecondary leading-[17px] mt-1"
                numberOfLines={2}
              >
                {description}
              </Text>
            ) : null}
          </View>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 12,
            paddingTop: 10,
            borderTopWidth: 1,
            borderTopColor: colors.borderLight,
            gap: 8,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, flex: 1 }}>
            <View
              style={{
                backgroundColor: visual.badgeBg,
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 8,
              }}
            >
              <Text style={{ fontSize: 10.5, fontWeight: '900', color: visual.badgeText }}>
                {deck.cefr_level || 'A2'}
              </Text>
            </View>

            {targetBand ? (
              <View className="bg-surfaceSubtle px-2 py-0.5 rounded-lg border border-border/70">
                <Text className="text-[10.5px] font-bold text-textSecondary">
                  Band {targetBand}
                </Text>
              </View>
            ) : null}

            {unitLabel ? (
              <View className="bg-warningSoft px-2 py-0.5 rounded-lg border border-warning/25">
                <Text className="text-[10.5px] font-extrabold text-warning">{unitLabel}</Text>
              </View>
            ) : null}

            {partLabel ? (
              <View className="bg-infoSoft px-2 py-0.5 rounded-lg border border-info/25">
                <Text className="text-[10.5px] font-extrabold text-info">{partLabel}</Text>
              </View>
            ) : null}
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View className="flex-row items-center gap-1">
              <Layers size={12} color={colors.textTertiary} />
              <Text className="text-[11px] font-bold text-textSecondary">
                {t('vocabulary.cardsUnit', { count: cardCount })}
              </Text>
            </View>

            {isEnrolled ? (
              <View className="flex-row items-center gap-1 bg-successSoft px-2.5 py-1 rounded-xl border border-success/30">
                <Text className="text-[10.5px] font-black text-success">
                  {isVi ? 'Đang học' : 'Studying'}
                </Text>
                <ChevronRight size={12} color="#10B981" strokeWidth={2.5} />
              </View>
            ) : (
              <View className="flex-row items-center gap-0.5 bg-primarySoft px-2.5 py-1 rounded-xl border border-primary/20">
                <Text className="text-[10.5px] font-black text-primary">
                  {isVi ? 'Học' : 'Study'}
                </Text>
                <ChevronRight size={12} color={colors.primary} strokeWidth={2.5} />
              </View>
            )}
          </View>
        </View>
      </Pressable>
    </Animated.View>
  )
}
