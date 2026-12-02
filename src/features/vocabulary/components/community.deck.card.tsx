// Thẻ hiển thị bộ flashcard cộng đồng do học viên chia sẻ trên ứng dụng di động
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  Globe,
  Lock,
  Users,
  Layers,
  Bookmark,
  Check,
  ChevronRight,
  User as UserIcon,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { Deck } from '@/features/vocabulary/schemas/vocabulary.schema'

export interface CommunityDeckCardProps {
  deck: Deck
  isEnrolled: boolean
  isOwner: boolean
  isSaving?: boolean
  onPress: (deckId: string) => void
  onSave?: (deck: Deck) => void
}

export function CommunityDeckCard({
  deck,
  isEnrolled,
  isOwner,
  isSaving = false,
  onPress,
  onSave,
}: CommunityDeckCardProps) {
  const { i18n } = useTranslation()
  const isVi = i18n.language !== 'en'

  const deckId = deck._id || deck.id || ''
  const title = isVi && deck.name_vi ? deck.name_vi : deck.name || deck.title || 'Community Deck'
  const description = isVi && deck.description_vi ? deck.description_vi : deck.description || ''
  const cardCount = deck.card_count || deck.total_cards || 0
  const learnersCount = deck.total_users ?? deck.save_count ?? 0
  const authorName = deck.creator_name || (isVi ? 'Học viên LingoSphere' : 'Community Learner')
  const targetBand =
    typeof deck.settings?.target_band === 'string' ? deck.settings.target_band : undefined
  const isPrivate = (deck.visibility || 'PUBLIC').toUpperCase() === 'PRIVATE'

  return (
    <TouchableOpacity
      onPress={() => onPress(deckId)}
      activeOpacity={0.88}
      className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs"
    >
      <View className="flex-row items-start justify-between gap-2 mb-2.5">
        <View className="flex-row items-center gap-2.5 flex-1">
          <View
            className="w-11 h-11 rounded-2xl items-center justify-center border"
            style={{
              backgroundColor: isPrivate ? '#F1F5F9' : theme.colors.primarySoft,
              borderColor: isPrivate ? '#CBD5E1' : '#C7D2FE',
            }}
          >
            {isPrivate ? (
              <Lock size={19} color="#475569" strokeWidth={2.1} />
            ) : (
              <Globe size={19} color={theme.colors.primary} strokeWidth={2.1} />
            )}
          </View>

          <View className="flex-1">
            <View className="flex-row items-center flex-wrap gap-1.5 mb-1">
              <View className="px-2 py-0.5 rounded-md bg-primarySoft border border-primary/20">
                <Text className="text-[10px] font-black text-primary">
                  {deck.cefr_level || 'TOEIC'}
                </Text>
              </View>
              {targetBand ? (
                <View className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200">
                  <Text className="text-[10px] font-extrabold text-amber-700">{targetBand}</Text>
                </View>
              ) : null}
              {isPrivate ? (
                <View className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200">
                  <Text className="text-[10px] font-bold text-slate-600">
                    {isVi ? 'Riêng tư' : 'Private'}
                  </Text>
                </View>
              ) : null}
            </View>

            <Text className="text-sm font-black text-textPrimary leading-5" numberOfLines={2}>
              {title}
            </Text>
          </View>
        </View>

        <View className="w-8 h-8 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/70 mt-0.5">
          <ChevronRight size={15} color={theme.colors.textTertiary} />
        </View>
      </View>

      {description ? (
        <Text className="text-xs text-textSecondary leading-5 mb-3" numberOfLines={2}>
          {description}
        </Text>
      ) : null}

      <View className="flex-row items-center justify-between pt-3 border-t border-border/60">
        <View className="flex-row items-center gap-3 flex-1 mr-2">
          <View className="flex-row items-center gap-1">
            <UserIcon size={12} color={theme.colors.textTertiary} />
            <Text className="text-[11px] font-semibold text-textSecondary" numberOfLines={1}>
              {isOwner ? (isVi ? 'Của bạn' : 'Yours') : authorName}
            </Text>
          </View>

          <View className="flex-row items-center gap-1">
            <Layers size={12} color={theme.colors.primary} />
            <Text className="text-[11px] font-bold text-textPrimary">
              {cardCount} {isVi ? 'thẻ' : 'cards'}
            </Text>
          </View>

          <View className="flex-row items-center gap-1">
            <Users size={12} color={theme.colors.textTertiary} />
            <Text className="text-[11px] font-semibold text-textSecondary">{learnersCount}</Text>
          </View>
        </View>

        {onSave && !isOwner ? (
          <TouchableOpacity
            onPress={(e) => {
              e.stopPropagation()
              onSave(deck)
            }}
            disabled={isSaving || isEnrolled}
            activeOpacity={0.78}
            className={`flex-row items-center gap-1 px-3 py-1.5 rounded-xl border ${
              isEnrolled
                ? 'bg-primarySoft border-primary/25'
                : 'bg-primary border-primary'
            }`}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color={isEnrolled ? theme.colors.primary : '#ffffff'} />
            ) : isEnrolled ? (
              <>
                <Check size={12} color={theme.colors.primary} strokeWidth={2.5} />
                <Text className="text-[11px] font-extrabold text-primary">
                  {isVi ? 'Đã lưu' : 'Saved'}
                </Text>
              </>
            ) : (
              <>
                <Bookmark size={12} color="#ffffff" strokeWidth={2.2} />
                <Text className="text-[11px] font-extrabold text-white">
                  {isVi ? 'Lưu bộ thẻ' : 'Save'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        ) : isOwner ? (
          <View className="px-2.5 py-1 rounded-xl bg-surfaceSubtle border border-border/70">
            <Text className="text-[10px] font-extrabold text-textSecondary">
              {isVi ? 'Tác giả' : 'Author'}
            </Text>
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  )
}
