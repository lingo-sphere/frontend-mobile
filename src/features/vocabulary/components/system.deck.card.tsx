// Thẻ hiển thị bộ thẻ từ vựng chuẩn hệ thống đồng bộ tên tiếng Việt, trình độ CEFR và Band mục tiêu trên di động
import { View, Text, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Layers, ChevronRight, Check } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { Deck } from '@/features/vocabulary/schemas/vocabulary.schema'

export interface SystemDeckCardProps {
  deck: Deck
  isEnrolled?: boolean
  onPress: (deckId: string) => void
}

export function SystemDeckCard({ deck, isEnrolled = false, onPress }: SystemDeckCardProps) {
  const { t, i18n } = useTranslation()
  const isVi = i18n.language !== 'en'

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

  return (
    <TouchableOpacity
      className="bg-surface p-4 rounded-3xl border border-border/80 shadow-xs"
      activeOpacity={0.85}
      onPress={() => onPress(deckId)}
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-3 flex-1 mr-2">
          <View className="w-11 h-11 rounded-2xl bg-primarySoft items-center justify-center border border-primary/20">
            <Layers size={20} color={theme.colors.primary} />
          </View>

          <View className="flex-1">
            <View className="flex-row items-center flex-wrap gap-1.5 mb-1">
              {unitLabel ? (
                <View className="bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                  <Text className="text-[10px] font-black text-amber-800">{unitLabel}</Text>
                </View>
              ) : null}
              {partLabel ? (
                <View className="bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200">
                  <Text className="text-[10px] font-black text-sky-800">{partLabel}</Text>
                </View>
              ) : null}
              <View className="bg-primarySoft px-2 py-0.5 rounded-md border border-primary/20">
                <Text className="text-[10px] font-black text-primary">
                  {deck.cefr_level || 'A2'}
                </Text>
              </View>
              {targetBand ? (
                <View className="bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                  <Text className="text-[10px] font-extrabold text-indigo-700">
                    Band {targetBand}
                  </Text>
                </View>
              ) : null}
              {isEnrolled ? (
                <View className="flex-row items-center gap-0.5 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  <Check size={10} color="#059669" strokeWidth={2.5} />
                  <Text className="text-[10px] font-extrabold text-emerald-700">
                    {isVi ? 'Đang học' : 'Enrolled'}
                  </Text>
                </View>
              ) : null}
              <Text className="text-[11px] text-textTertiary font-semibold">
                • {t('vocabulary.cardsUnit', { count: cardCount })}
              </Text>
            </View>

            <Text className="text-sm font-black text-textPrimary leading-snug" numberOfLines={2}>
              {displayTitle}
            </Text>

            {description ? (
              <Text className="text-[11px] text-textSecondary mt-1 leading-4" numberOfLines={1}>
                {description}
              </Text>
            ) : null}
          </View>
        </View>

        <View className="w-8 h-8 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/70">
          <ChevronRight size={16} color={theme.colors.textTertiary} />
        </View>
      </View>
    </TouchableOpacity>
  )
}
