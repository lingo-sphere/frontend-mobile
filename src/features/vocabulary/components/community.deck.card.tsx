// Thẻ hiển thị bộ flashcard cá nhân & cộng đồng tinh gọn: bỏ lặp icon/pill trạng thái và gộp metadata một dòng sạch
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Globe, Lock, Bookmark, ChevronRight, Trash2 } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import type { Deck } from '@/features/vocabulary/schemas/vocabulary.schema'
import {
  formatDeckCreatedDate,
  formatDeckTitleNoOrphan,
} from '@/features/vocabulary/utils/deck.filter.utils'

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
  const isForkedDeck = Boolean(deck.forked_from_deck_id)
  const createdDateLabel = formatDeckCreatedDate(deck, isVi)
  const canToggleVisibility = isOwner && !isForkedDeck && Boolean(onToggleVisibility)
  const showSaveAction = !isOwner && Boolean(onSave) && !isEnrolled

  const metaItems: string[] = [
    isOwner ? (isVi ? 'Tôi tạo' : 'Mine') : authorName,
    `${cardCount} ${isVi ? 'thẻ' : 'cards'}`,
  ]
  if (learnersCount > 0) {
    metaItems.push(`${learnersCount} ${isVi ? 'người học' : 'learners'}`)
  }
  if (createdDateLabel) {
    metaItems.push(createdDateLabel)
  }

  const visibilityPillContent = (
    <>
      {isBusy ? (
        <ActivityIndicator size="small" color={colors.primary} style={{ transform: [{ scale: 0.68 }] }} />
      ) : isPrivate ? (
        <Lock size={11} color={colors.textSecondary} strokeWidth={2.2} />
      ) : (
        <Globe size={11} color={colors.primary} strokeWidth={2.2} />
      )}
      <Text
        style={{
          fontSize: 10.5,
          fontWeight: '700',
          color: isPrivate ? colors.textSecondary : colors.primary,
        }}
        numberOfLines={1}
      >
        {isPrivate ? (isVi ? 'Riêng tư' : 'Private') : isVi ? 'Công khai' : 'Public'}
      </Text>
    </>
  )

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: 18,
        borderCurve: 'continuous',
        padding: 14,
        borderWidth: 1,
        borderColor: isDark ? colors.border : '#E6EAF2',
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          marginBottom: 8,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, flex: 1, minWidth: 0 }}>
          {canToggleVisibility ? (
            <TouchableOpacity
              onPress={() => onToggleVisibility?.(deck)}
              disabled={isBusy}
              activeOpacity={0.75}
              hitSlop={6}
              accessibilityLabel={
                isPrivate
                  ? isVi
                    ? 'Chuyển sang Công khai'
                    : 'Switch to Public'
                  : isVi
                    ? 'Chuyển sang Riêng tư'
                    : 'Switch to Private'
              }
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 8,
                paddingVertical: 3.5,
                borderRadius: 8,
                backgroundColor: isPrivate ? colors.surfaceSubtle : colors.primarySoft,
              }}
            >
              {visibilityPillContent}
            </TouchableOpacity>
          ) : (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 8,
                paddingVertical: 3.5,
                borderRadius: 8,
                backgroundColor: isPrivate ? colors.surfaceSubtle : colors.primarySoft,
              }}
            >
              {visibilityPillContent}
            </View>
          )}

          {targetBand || deck.cefr_level ? (
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: colors.textTertiary,
                fontVariant: ['tabular-nums'],
              }}
              numberOfLines={1}
            >
              {targetBand ? `Band ${targetBand}` : deck.cefr_level}
            </Text>
          ) : null}

          {isEnrolled && typeof deck.progress_percent === 'number' ? (
            <Text
              style={{
                fontSize: 11,
                fontWeight: '800',
                color: '#059669',
                fontVariant: ['tabular-nums'],
              }}
              numberOfLines={1}
            >
              · {Math.round(deck.progress_percent)}%
            </Text>
          ) : !isOwner && isEnrolled ? (
            <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary }} numberOfLines={1}>
              · {isVi ? 'Đã lưu' : 'Saved'}
            </Text>
          ) : null}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {onDelete ? (
            <TouchableOpacity
              onPress={() => onDelete(deck)}
              disabled={isBusy}
              activeOpacity={0.75}
              hitSlop={8}
              style={{
                width: 30,
                height: 30,
                borderRadius: 10,
                backgroundColor: colors.errorSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Trash2 size={14} color={colors.error} strokeWidth={2} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            onPress={() => onPress(deckId)}
            activeOpacity={0.75}
            hitSlop={6}
            style={{ padding: 2 }}
          >
            <ChevronRight size={17} color={colors.textTertiary} strokeWidth={2} />
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity onPress={() => onPress(deckId)} activeOpacity={0.82}>
        <Text
          style={{
            fontSize: 15,
            fontWeight: '800',
            color: colors.textPrimary,
            lineHeight: 20,
            letterSpacing: -0.2,
          }}
          numberOfLines={2}
          textBreakStrategy="balanced"
        >
          {formatDeckTitleNoOrphan(title)}
        </Text>

        {description ? (
          <Text
            style={{
              fontSize: 12.5,
              color: colors.textSecondary,
              lineHeight: 18,
              marginTop: 3,
            }}
            numberOfLines={2}
          >
            {description}
          </Text>
        ) : null}

        <Text
          style={{
            fontSize: 11.5,
            fontWeight: '500',
            color: colors.textTertiary,
            marginTop: 8,
            fontVariant: ['tabular-nums'],
          }}
          numberOfLines={1}
        >
          {metaItems.join(' · ')}
        </Text>
      </TouchableOpacity>

      {showSaveAction && onSave ? (
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'flex-end',
            marginTop: 10,
            paddingTop: 10,
            borderTopWidth: 1,
            borderTopColor: colors.borderLight,
          }}
        >
          <TouchableOpacity
            onPress={() => onSave(deck)}
            disabled={isBusy}
            activeOpacity={0.78}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              paddingHorizontal: 12,
              paddingVertical: 6.5,
              borderRadius: 10,
              borderCurve: 'continuous',
              backgroundColor: colors.primarySoft,
            }}
          >
            {isBusy ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Bookmark size={13} color={colors.primary} strokeWidth={2.2} />
            )}
            <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary }}>
              {isVi ? 'Lưu bộ thẻ' : 'Save deck'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  )
}
