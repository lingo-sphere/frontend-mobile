// Thẻ hiển thị bộ flashcard cá nhân và cộng đồng cho phép bấm trực tiếp vào icon Khóa/Địa cầu để đổi Riêng tư/Công khai trên di động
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
  Calendar,
  Trash2,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import type { Deck } from '@/features/vocabulary/schemas/vocabulary.schema'
import { formatDeckCreatedDate } from '@/features/vocabulary/utils/deck.filter.utils'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { MOTION_SCALE } from '@/components/ui/motion/motion.tokens'

export interface CommunityDeckCardProps {
  deck: Deck
  isEnrolled: boolean
  isOwner: boolean
  isBusy?: boolean
  onPress: (deckId: string) => void
  onSave?: (deck: Deck) => void
  onToggleVisibility?: (deck: Deck) => void
  onDelete?: (deck: Deck) => void
}

export function CommunityDeckCard({
  deck,
  isEnrolled,
  isOwner,
  isBusy = false,
  onPress,
  onSave,
  onToggleVisibility,
  onDelete,
}: CommunityDeckCardProps) {
  const { i18n } = useTranslation()
  const { colors, isDark } = useTheme()
  const isVi = i18n.language !== 'en'

  const deckId = deck._id || deck.id || ''
  const title = isVi && deck.name_vi ? deck.name_vi : deck.name || deck.title || 'Community Deck'
  const description = isVi && deck.description_vi ? deck.description_vi : deck.description || ''
  const cardCount = deck.card_count || deck.total_cards || 0
  const learnersCount = deck.total_users ?? deck.save_count ?? 0
  const authorName =
    deck.creator_type === 'SYSTEM'
      ? isVi
        ? 'Hệ thống'
        : 'System'
      : deck.creator_name || (isVi ? 'Học viên LingoSphere' : 'Community Learner')
  const targetBand =
    typeof deck.settings?.target_band === 'string' ? deck.settings.target_band : undefined
  const isPrivate = (deck.visibility || 'PUBLIC').toUpperCase() === 'PRIVATE'
  const createdDateLabel = formatDeckCreatedDate(deck, isVi)
  const canToggleVisibility = isOwner && Boolean(onToggleVisibility)
  const showBottomBar = !isOwner && (Boolean(onSave) || isEnrolled || Boolean(onDelete))

  const visibilityIconBoxStyle = {
    backgroundColor: isPrivate ? colors.surfaceSubtle : colors.primarySoft,
    borderColor: isPrivate
      ? colors.border
      : isDark
        ? 'rgba(99, 102, 241, 0.45)'
        : '#C7D2FE',
  }

  const visibilityIconContent = isBusy ? (
    <ActivityIndicator size="small" color={colors.primary} />
  ) : isPrivate ? (
    <Lock size={19} color={colors.textSecondary} strokeWidth={2.1} />
  ) : (
    <Globe size={19} color={colors.primary} strokeWidth={2.1} />
  )

  return (
    <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs">
      <View className="flex-row items-start justify-between gap-2.5 mb-2.5">
        {canToggleVisibility ? (
          <AnimatedPressable
            scaleTo={MOTION_SCALE.pressIcon}
            onPress={() => onToggleVisibility?.(deck)}
            disabled={isBusy}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            accessibilityLabel={
              isPrivate
                ? isVi
                  ? 'Chuyển sang Công khai'
                  : 'Switch to Public'
                : isVi
                  ? 'Chuyển sang Riêng tư'
                  : 'Switch to Private'
            }
            className="w-11 h-11 rounded-2xl items-center justify-center border"
            style={visibilityIconBoxStyle}
          >
            {visibilityIconContent}
          </AnimatedPressable>
        ) : (
          <View
            className="w-11 h-11 rounded-2xl items-center justify-center border"
            style={visibilityIconBoxStyle}
          >
            {visibilityIconContent}
          </View>
        )}

        <TouchableOpacity
          onPress={() => onPress(deckId)}
          activeOpacity={0.85}
          className="flex-1"
        >
          <View className="flex-row items-center flex-wrap gap-1.5 mb-1">
            <View className="px-2 py-0.5 rounded-md bg-primarySoft border border-primary/20">
              <Text className="text-[10px] font-black text-primary">
                {deck.cefr_level || 'TOEIC'}
              </Text>
            </View>
            {targetBand ? (
              <View className="px-2 py-0.5 rounded-md bg-warningSoft border border-warning/25">
                <Text className="text-[10px] font-extrabold text-warning">{targetBand}</Text>
              </View>
            ) : null}
            <View
              className={`px-2 py-0.5 rounded-md border ${
                isPrivate
                  ? 'bg-surfaceSubtle border-border'
                  : 'bg-primarySoft border-primary/25'
              }`}
            >
              <Text
                className={`text-[10px] font-bold ${
                  isPrivate ? 'text-textSecondary' : 'text-primary'
                }`}
              >
                {isPrivate
                  ? isVi
                    ? 'Riêng tư'
                    : 'Private'
                  : isVi
                    ? 'Công khai'
                    : 'Public'}
              </Text>
            </View>
          </View>

          <Text className="text-sm font-black text-textPrimary leading-5" numberOfLines={2}>
            {title}
          </Text>
        </TouchableOpacity>

        <View className="flex-row items-center gap-1.5 mt-0.5">
          {isOwner && onDelete ? (
            <TouchableOpacity
              onPress={() => onDelete(deck)}
              disabled={isBusy}
              activeOpacity={0.75}
              hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
              className="w-8 h-8 rounded-xl bg-errorSoft border border-error/25 items-center justify-center"
            >
              <Trash2 size={14} color={colors.error} strokeWidth={2} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            onPress={() => onPress(deckId)}
            activeOpacity={0.75}
            className="w-8 h-8 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/70"
          >
            <ChevronRight size={15} color={colors.textTertiary} />
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity onPress={() => onPress(deckId)} activeOpacity={0.85}>
        {description ? (
          <Text className="text-xs text-textSecondary leading-5 mb-2.5" numberOfLines={2}>
            {description}
          </Text>
        ) : null}

        <View
          className={`flex-row items-center flex-wrap gap-x-3 gap-y-1.5 ${
            showBottomBar ? 'mb-3' : ''
          }`}
        >
          <View className="flex-row items-center gap-1">
            <UserIcon size={12} color={colors.textTertiary} />
            <Text className="text-[11px] font-semibold text-textSecondary" numberOfLines={1}>
              {isOwner ? (isVi ? 'Tôi tạo' : 'Created by me') : authorName}
            </Text>
          </View>

          <View className="flex-row items-center gap-1">
            <Layers size={12} color={colors.primary} />
            <Text className="text-[11px] font-bold text-textPrimary">
              {cardCount} {isVi ? 'thẻ' : 'cards'}
            </Text>
          </View>

          <View className="flex-row items-center gap-1">
            <Users size={12} color={colors.textTertiary} />
            <Text className="text-[11px] font-semibold text-textSecondary">{learnersCount}</Text>
          </View>

          {createdDateLabel ? (
            <View className="flex-row items-center gap-1">
              <Calendar size={11} color={colors.textTertiary} />
              <Text className="text-[11px] font-medium text-textTertiary">{createdDateLabel}</Text>
            </View>
          ) : null}
        </View>
      </TouchableOpacity>

      {showBottomBar ? (
        <View className="flex-row items-center justify-between gap-2 pt-3 border-t border-border/60">
          <View className="flex-row items-center gap-2 flex-1">
            {onSave ? (
              <TouchableOpacity
                onPress={() => onSave(deck)}
                disabled={isBusy || isEnrolled}
                activeOpacity={0.78}
                className={`flex-row items-center gap-1 px-3 py-1.5 rounded-xl border ${
                  isEnrolled ? 'bg-primarySoft border-primary/25' : 'bg-primary border-primary'
                }`}
              >
                {isBusy ? (
                  <ActivityIndicator size="small" color={isEnrolled ? colors.primary : '#ffffff'} />
                ) : isEnrolled ? (
                  <>
                    <Check size={12} color={colors.primary} strokeWidth={2.5} />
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
            ) : (
              <View className="flex-row items-center gap-1 px-2.5 py-1 rounded-xl bg-primarySoft border border-primary/20">
                <Check size={11} color={colors.primary} strokeWidth={2.5} />
                <Text className="text-[10px] font-extrabold text-primary">
                  {isVi ? 'Đã lưu' : 'Saved'}
                </Text>
              </View>
            )}
          </View>

          {onDelete ? (
            <TouchableOpacity
              onPress={() => onDelete(deck)}
              disabled={isBusy}
              activeOpacity={0.75}
              className="w-8 h-8 rounded-xl bg-errorSoft border border-error/25 items-center justify-center"
            >
              <Trash2 size={14} color={colors.error} strokeWidth={2} />
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}
