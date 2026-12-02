// Thẻ hiển thị bộ thẻ từ vựng chuẩn hệ thống với thanh nhấn sắc độ, nhãn CEFR/Band/Part và hiệu ứng nhấn mượt trên di động
import { View, Text, Pressable } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { useTranslation } from 'react-i18next'
import { Layers, ChevronRight, Check } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { Deck } from '@/features/vocabulary/schemas/vocabulary.schema'

export interface SystemDeckCardProps {
  deck: Deck
  isEnrolled?: boolean
  onPress: (deckId: string) => void
}

function getLevelAccent(cefrLevel?: string | null) {
  const level = (cefrLevel || 'A2').toUpperCase()
  if (level.startsWith('C')) {
    return {
      bar: '#059669',
      iconBg: '#ECFDF5',
      iconBorder: '#A7F3D0',
      iconColor: '#059669',
      badgeBg: '#ECFDF5',
      badgeText: '#047857',
    }
  }
  if (level.startsWith('B')) {
    return {
      bar: '#7C3AED',
      iconBg: '#F5F3FF',
      iconBorder: '#DDD6FE',
      iconColor: '#7C3AED',
      badgeBg: '#F5F3FF',
      badgeText: '#6D28D9',
    }
  }
  return {
    bar: theme.colors.primary,
    iconBg: theme.colors.primarySoft,
    iconBorder: '#C7D2FE',
    iconColor: theme.colors.primary,
    badgeBg: theme.colors.primarySoft,
    badgeText: theme.colors.primary,
  }
}

export function SystemDeckCard({ deck, isEnrolled = false, onPress }: SystemDeckCardProps) {
  const { t, i18n } = useTranslation()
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
  const accent = getLevelAccent(deck.cefr_level)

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
          backgroundColor: '#ffffff',
          borderRadius: 22,
          borderWidth: 1,
          borderColor: isEnrolled ? '#A7F3D0' : '#E2E8F0',
          overflow: 'hidden',
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: 0.045,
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
                    <View className="bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                      <Text className="text-[10px] font-black text-amber-800">{unitLabel}</Text>
                    </View>
                  ) : null}
                  {partLabel ? (
                    <View className="bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200">
                      <Text className="text-[10px] font-black text-sky-700">{partLabel}</Text>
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
                    <View className="bg-slate-100 px-2 py-0.5 rounded-md">
                      <Text className="text-[10px] font-extrabold text-slate-700">
                        Band {targetBand}
                      </Text>
                    </View>
                  ) : null}
                  {isEnrolled ? (
                    <View className="flex-row items-center gap-0.5 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                      <Check size={10} color="#059669" strokeWidth={2.8} />
                      <Text className="text-[10px] font-extrabold text-emerald-700">
                        {isVi ? 'Đang học' : 'Enrolled'}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <Text className="text-[13.5px] font-black text-slate-900 leading-5" numberOfLines={2}>
                  {displayTitle}
                </Text>

                <View className="flex-row items-center gap-2 mt-1.5">
                  <View className="px-2 py-0.5 rounded-md bg-slate-100">
                    <Text className="text-[10.5px] font-bold text-slate-600">
                      {t('vocabulary.cardsUnit', { count: cardCount })}
                    </Text>
                  </View>
                  {description ? (
                    <Text className="text-[11px] text-slate-500 flex-1" numberOfLines={1}>
                      {description}
                    </Text>
                  ) : null}
                </View>
              </View>
            </View>

            <View className="w-8 h-8 rounded-xl bg-slate-50 items-center justify-center border border-slate-200/80">
              <ChevronRight size={16} color="#64748B" />
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  )
}
