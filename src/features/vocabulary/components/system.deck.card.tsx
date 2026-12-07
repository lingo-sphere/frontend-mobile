// Thẻ bộ từ vựng hệ thống gọn gàng dạng lưới 2 cột hoặc danh sách: bỏ lặp trạng thái Đang học và giản lược badge
import { View, Text, Pressable } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { useTranslation } from 'react-i18next'
import { ChevronRight } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import type { Deck } from '@/features/vocabulary/schemas/vocabulary.schema'
import {
  getSystemDeckVisual,
  type DeckVisualTheme,
} from '@/features/vocabulary/utils/deck.visual.utils'
import { formatDeckTitleNoOrphan } from '@/features/vocabulary/utils/deck.filter.utils'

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
  const topTag = partLabel || deck.cefr_level || unitLabel || 'TOEIC'

  if (variant === 'grid') {
    return (
      <Animated.View style={[{ flex: 1 }, animatedStyle]}>
        <Pressable
          onPress={() => onPress(deckId)}
          onPressIn={() => {
            scale.set(withSpring(0.965, { duration: 150, dampingRatio: 1 }))
          }}
          onPressOut={() => {
            scale.set(withSpring(1, { duration: 220, dampingRatio: 0.9 }))
          }}
          style={{
            flex: 1,
            backgroundColor: colors.surface,
            borderRadius: 18,
            borderCurve: 'continuous',
            padding: 14,
            borderWidth: 1,
            borderColor: isDark ? colors.border : '#E6EAF2',
            justifyContent: 'space-between',
          }}
        >
          <View>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 11,
              }}
            >
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  borderCurve: 'continuous',
                  backgroundColor: visual.iconBg,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <TopicIcon size={19} color={visual.iconColor} strokeWidth={2} />
              </View>

              <Text
                style={{
                  fontSize: 10.5,
                  fontWeight: '800',
                  color: visual.badgeText,
                  backgroundColor: visual.badgeBg,
                  paddingHorizontal: 7,
                  paddingVertical: 3,
                  borderRadius: 7,
                  overflow: 'hidden',
                }}
                numberOfLines={1}
              >
                {topTag}
              </Text>
            </View>

            <Text
              style={{
                fontSize: 13.5,
                fontWeight: '800',
                color: colors.textPrimary,
                lineHeight: 18.5,
                minHeight: 37,
                letterSpacing: -0.15,
              }}
              numberOfLines={2}
              textBreakStrategy="balanced"
            >
              {formatDeckTitleNoOrphan(compactGridTitle || fullTitle)}
            </Text>

            {targetBand ? (
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '600',
                  color: colors.textTertiary,
                  marginTop: 4,
                  fontVariant: ['tabular-nums'],
                }}
                numberOfLines={1}
              >
                Band {targetBand}
              </Text>
            ) : null}
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: 12,
              paddingTop: 9,
              borderTopWidth: 1,
              borderTopColor: colors.borderLight,
            }}
          >
            <Text
              style={{
                fontSize: 11.5,
                fontWeight: '600',
                color: colors.textSecondary,
                fontVariant: ['tabular-nums'],
              }}
              numberOfLines={1}
            >
              {t('vocabulary.cardsUnit', { count: cardCount })}
            </Text>

            {isEnrolled ? (
              <Text style={{ fontSize: 11, fontWeight: '800', color: '#059669' }} numberOfLines={1}>
                {isVi ? 'Đang học' : 'Active'}
              </Text>
            ) : (
              <ChevronRight size={15} color={colors.textTertiary} strokeWidth={2} />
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
          scale.set(withSpring(0.975, { duration: 150, dampingRatio: 1 }))
        }}
        onPressOut={() => {
          scale.set(withSpring(1, { duration: 220, dampingRatio: 0.9 }))
        }}
        style={{
          backgroundColor: colors.surface,
          borderRadius: 18,
          borderCurve: 'continuous',
          padding: 14,
          borderWidth: 1,
          borderColor: isDark ? colors.border : '#E6EAF2',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 14,
            borderCurve: 'continuous',
            backgroundColor: visual.iconBg,
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <TopicIcon size={21} color={visual.iconColor} strokeWidth={2} />
        </View>

        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
            <Text style={{ fontSize: 11, fontWeight: '800', color: visual.badgeText }}>
              {topTag}
            </Text>
            {targetBand ? (
              <Text
                style={{ fontSize: 11, fontWeight: '600', color: colors.textTertiary, fontVariant: ['tabular-nums'] }}
              >
                · Band {targetBand}
              </Text>
            ) : null}
            {isEnrolled ? (
              <Text style={{ fontSize: 11, fontWeight: '800', color: '#059669' }}>
                · {isVi ? 'Đang học' : 'Active'}
              </Text>
            ) : null}
          </View>

          <Text
            style={{
              fontSize: 14.5,
              fontWeight: '800',
              color: colors.textPrimary,
              lineHeight: 20,
            }}
            numberOfLines={2}
            textBreakStrategy="balanced"
          >
            {formatDeckTitleNoOrphan(compactGridTitle || fullTitle)}
          </Text>

          <Text
            style={{
              fontSize: 11.5,
              fontWeight: '500',
              color: colors.textSecondary,
              marginTop: 2,
              fontVariant: ['tabular-nums'],
            }}
            numberOfLines={1}
          >
            {t('vocabulary.cardsUnit', { count: cardCount })}
            {description ? ` · ${description}` : ''}
          </Text>
        </View>

        <ChevronRight size={17} color={colors.textTertiary} strokeWidth={2} />
      </Pressable>
    </Animated.View>
  )
}
