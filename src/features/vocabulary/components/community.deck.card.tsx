// Thẻ hiển thị bộ flashcard cá nhân và cộng đồng hỗ trợ đổi Công khai/Riêng tư, lưu và xóa/hủy lưu trên di động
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
import { theme } from '@/styles/theme'
import type { Deck } from '@/features/vocabulary/schemas/vocabulary.schema'
import { formatDeckCreatedDate } from '@/features/vocabulary/utils/deck.filter.utils'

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

  return (
    <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs">
      <TouchableOpacity onPress={() => onPress(deckId)} activeOpacity={0.85}>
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
                <View
                  className={`px-2 py-0.5 rounded-md border ${
                    isPrivate
                      ? 'bg-slate-100 border-slate-200'
                      : 'bg-indigo-50 border-indigo-200'
                  }`}
                >
                  <Text
                    className={`text-[10px] font-bold ${
                      isPrivate ? 'text-slate-600' : 'text-indigo-700'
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

        <View className="flex-row items-center flex-wrap gap-x-3 gap-y-1.5 mb-3">
          <View className="flex-row items-center gap-1">
            <UserIcon size={12} color={theme.colors.textTertiary} />
            <Text className="text-[11px] font-semibold text-textSecondary" numberOfLines={1}>
              {isOwner ? (isVi ? 'Tôi tạo' : 'Created by me') : authorName}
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

          {createdDateLabel ? (
            <View className="flex-row items-center gap-1">
              <Calendar size={11} color={theme.colors.textTertiary} />
              <Text className="text-[11px] font-medium text-textTertiary">{createdDateLabel}</Text>
            </View>
          ) : null}
        </View>
      </TouchableOpacity>

      <View className="flex-row items-center justify-between gap-2 pt-3 border-t border-border/60">
        <View className="flex-row items-center gap-2 flex-1">
          {isOwner && onToggleVisibility ? (
            <View className="flex-row items-center bg-surfaceSubtle p-0.5 rounded-xl border border-border/80">
              <TouchableOpacity
                onPress={() => {
                  if (!isPrivate) onToggleVisibility(deck)
                }}
                disabled={isBusy || isPrivate}
                activeOpacity={0.78}
                className={`flex-row items-center gap-1 px-2.5 py-1.5 rounded-[10px] ${
                  isPrivate ? 'bg-slate-700' : 'bg-transparent'
                }`}
              >
                <Lock size={11} color={isPrivate ? '#ffffff' : '#64748B'} strokeWidth={2.2} />
                <Text
                  className={`text-[11px] font-extrabold ${
                    isPrivate ? 'text-white' : 'text-textSecondary'
                  }`}
                >
                  {isVi ? 'Riêng tư' : 'Private'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  if (isPrivate) onToggleVisibility(deck)
                }}
                disabled={isBusy || !isPrivate}
                activeOpacity={0.78}
                className={`flex-row items-center gap-1 px-2.5 py-1.5 rounded-[10px] ${
                  !isPrivate ? 'bg-primary' : 'bg-transparent'
                }`}
              >
                <Globe size={11} color={!isPrivate ? '#ffffff' : '#64748B'} strokeWidth={2.2} />
                <Text
                  className={`text-[11px] font-extrabold ${
                    !isPrivate ? 'text-white' : 'text-textSecondary'
                  }`}
                >
                  {isVi ? 'Công khai' : 'Public'}
                </Text>
              </TouchableOpacity>

              {isBusy ? (
                <ActivityIndicator
                  size="small"
                  color={theme.colors.primary}
                  style={{ marginHorizontal: 6 }}
                />
              ) : null}
            </View>
          ) : onSave && !isOwner ? (
            <TouchableOpacity
              onPress={() => onSave(deck)}
              disabled={isBusy || isEnrolled}
              activeOpacity={0.78}
              className={`flex-row items-center gap-1 px-3 py-1.5 rounded-xl border ${
                isEnrolled ? 'bg-primarySoft border-primary/25' : 'bg-primary border-primary'
              }`}
            >
              {isBusy ? (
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
          ) : (
            <View className="flex-row items-center gap-1 px-2.5 py-1 rounded-xl bg-primarySoft border border-primary/20">
              <Check size={11} color={theme.colors.primary} strokeWidth={2.5} />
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
            className="w-8 h-8 rounded-xl bg-rose-50 border border-rose-200 items-center justify-center"
          >
            <Trash2 size={14} color="#E11D48" strokeWidth={2} />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  )
}
