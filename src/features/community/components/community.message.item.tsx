// Tin nhắn cộng đồng: bong bóng gradient cho tin của mình, gom nhóm người gửi, reaction badge và thanh thao tác chỉ hiện khi chạm vào tin
import type { ReactNode } from 'react'
import { View, Text, TouchableOpacity, type GestureResponderEvent } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Image as ExpoImage } from 'expo-image'
import {
  CornerUpLeft,
  Crown,
  GraduationCap,
  Pin,
  ShieldCheck,
  SmilePlus,
  Sparkles,
  Trash2,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useTheme } from '@/contexts/theme.context'
import { resolveMediaUrl } from '@/lib/media.utils'
import type { ChatMessage } from '@/features/community/types/community.types'
import { CommunityImageGrid } from '@/features/community/components/community.image.grid'
import { GradientFill } from '@/components/ui/gradient.fill'

const MY_BUBBLE_GRADIENT = ['#4F46E5', '#6D28D9']

const AVATAR_GRADIENTS: [string, string][] = [
  ['#4F46E5', '#7C3AED'],
  ['#0284C7', '#06B6D4'],
  ['#D97706', '#F43F5E'],
  ['#E11D48', '#DB2777'],
  ['#0D9488', '#10B981'],
  ['#2563EB', '#4F46E5'],
  ['#7C3AED', '#C026D3'],
  ['#EA580C', '#F59E0B'],
]

function getAvatarGradient(key: string): [string, string] {
  let hash = 0
  for (let i = 0; i < key.length; i++) {
    hash = (hash << 5) - hash + key.charCodeAt(i)
  }
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length]
}

export interface CommunityMessageItemProps {
  item: ChatMessage
  isMe: boolean
  myUserId?: string
  canDeleteOthers: boolean
  canPin?: boolean
  dateLabel: string | null
  showSenderHeader: boolean
  showAvatar: boolean
  isGroupedBelow: boolean
  /** Tin đang được chọn: hiện thanh thao tác bên dưới bong bóng */
  isSelected?: boolean
  onReply: (item: ChatMessage) => void
  onDelete: (messageId: string) => void
  onPin?: (messageId: string) => void
  onUnpin?: (messageId: string) => void
  onQuickLike: (item: ChatMessage) => void
  onOpenReactionPicker: (item: ChatMessage, e: GestureResponderEvent, align: 'left' | 'right') => void
  onOpenReactionDetails?: (item: ChatMessage) => void
  onOpenImageViewer: (images: string[], index: number) => void
  onPressBubble: () => void
}

function SenderRoleBadge({ badge, studentLabel }: { badge: string; studentLabel: string }) {
  switch (badge) {
    case 'ADMIN':
      return (
        <View className="flex-row items-center bg-rose-50 px-1.5 py-0.5 rounded-md gap-1">
          <Crown size={9} color="#E11D48" strokeWidth={2.4} />
          <Text className="text-[9px] font-black text-rose-600 tracking-wider">ADMIN</Text>
        </View>
      )
    case 'MODERATOR':
      return (
        <View className="flex-row items-center bg-indigo-50 px-1.5 py-0.5 rounded-md gap-1">
          <ShieldCheck size={9} color="#4F46E5" strokeWidth={2.4} />
          <Text className="text-[9px] font-black text-indigo-600 tracking-wider">MOD</Text>
        </View>
      )
    case 'PRO':
      return (
        <View className="flex-row items-center bg-amber-50 px-1.5 py-0.5 rounded-md gap-1">
          <Sparkles size={9} color="#D97706" strokeWidth={2.4} />
          <Text className="text-[9px] font-black text-amber-700 tracking-wider">VIP PRO</Text>
        </View>
      )
    default:
      return (
        <View className="flex-row items-center px-1 gap-0.5">
          <GraduationCap size={10} color={theme.colors.textTertiary} strokeWidth={2.2} />
          <Text className="text-[10px] font-semibold text-textTertiary">{studentLabel}</Text>
        </View>
      )
  }
}

function ActionChip({
  icon,
  label,
  tone = 'default',
  onPress,
}: {
  icon: ReactNode
  label: string
  tone?: 'default' | 'danger' | 'warning'
  onPress: (e: GestureResponderEvent) => void
}) {
  const textClass =
    tone === 'danger' ? 'text-rose-600' : tone === 'warning' ? 'text-amber-600' : 'text-textSecondary'
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityLabel={label}
      hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }}
      className="flex-row items-center gap-1 px-2.5 py-1.5 rounded-full"
    >
      {icon}
      <Text className={`text-[11px] font-bold ${textClass}`}>{label}</Text>
    </TouchableOpacity>
  )
}

export function CommunityMessageItem({
  item,
  isMe,
  myUserId,
  canDeleteOthers,
  canPin = false,
  dateLabel,
  showSenderHeader,
  showAvatar,
  isGroupedBelow,
  isSelected = false,
  onReply,
  onDelete,
  onPin,
  onUnpin,
  onQuickLike,
  onOpenReactionPicker,
  onOpenReactionDetails,
  onOpenImageViewer,
  onPressBubble,
}: CommunityMessageItemProps) {
  const { t } = useTranslation()
  const { colors, isDark } = useTheme()

  const avatarInitial = item.sender_name ? item.sender_name.charAt(0).toUpperCase() : 'U'
  const avatarGradient = getAvatarGradient(item.sender_id || item.sender_name || 'U')

  const hasAttachments = Boolean(item.attachments && item.attachments.length > 0)
  const hasContent = Boolean(item.content && item.content.trim())
  const isImageOnly = hasAttachments && !hasContent

  const reactions = (item.reactions || []).filter((r) => r.count > 0)
  const totalReactionCount = reactions.reduce((sum, r) => sum + r.count, 0)
  const topEmojis = reactions.slice(0, 3).map((r) => r.emoji)
  const userReaction = reactions.find((r) => r.user_ids?.includes(myUserId || ''))?.emoji
  const hasReactions = totalReactionCount > 0

  const timeText = new Date(item.created_at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })

  const canDelete = !item.is_deleted && (isMe || canDeleteOthers)
  const align: 'left' | 'right' = isMe ? 'right' : 'left'

  // Bo góc kiểu iMessage: góc phía người gửi nhỏ lại khi tin nằm giữa nhóm
  const big = 22
  const small = 6
  const bubbleShape = isMe
    ? {
        borderTopLeftRadius: big,
        borderBottomLeftRadius: big,
        borderTopRightRadius: showSenderHeader ? big : small,
        borderBottomRightRadius: isGroupedBelow ? small : big,
      }
    : {
        borderTopRightRadius: big,
        borderBottomRightRadius: big,
        borderTopLeftRadius: showSenderHeader ? big : small,
        borderBottomLeftRadius: isGroupedBelow ? small : big,
      }

  const bubbleShadow = isMe
    ? {
        shadowColor: '#4F46E5',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: isDark ? 0.4 : 0.22,
        shadowRadius: 10,
        elevation: 3,
      }
    : {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: isDark ? 0.3 : 0.06,
        shadowRadius: 6,
        elevation: 1,
      }

  const bubbleBg = isMe ? undefined : isDark ? colors.surface : '#FFFFFF'
  const timeColor = isMe ? 'rgba(255, 255, 255, 0.72)' : colors.textTertiary

  const timeRow = (
    <View className={`flex-row items-center gap-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
      {item.is_pinned ? <Pin size={10} color={isMe ? '#FDE68A' : '#D97706'} /> : null}
      <Text style={{ fontSize: 10, fontWeight: '600', color: timeColor }}>{timeText}</Text>
    </View>
  )

  const actionBar =
    isSelected && !item.is_deleted ? (
      <View
        className={`flex-row items-center mt-1.5 rounded-full border border-border ${isMe ? 'self-end' : 'self-start'}`}
        style={{
          backgroundColor: isDark ? colors.surface : '#FFFFFF',
          paddingHorizontal: 2,
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: isDark ? 0.3 : 0.08,
          shadowRadius: 8,
          elevation: 3,
        }}
      >
        <ActionChip
          icon={<SmilePlus size={13} color={colors.textSecondary} strokeWidth={2.1} />}
          label={t('communityExtra.actionReact')}
          onPress={(e) => onOpenReactionPicker(item, e, align)}
        />
        <ActionChip
          icon={<CornerUpLeft size={13} color={colors.textSecondary} strokeWidth={2.1} />}
          label={t('communityExtra.actionReply')}
          onPress={() => {
            onReply(item)
            onPressBubble()
          }}
        />
        {canPin && (onPin || onUnpin) ? (
          <ActionChip
            icon={<Pin size={13} color="#D97706" strokeWidth={2.1} />}
            label={item.is_pinned ? t('communityExtra.actionUnpin') : t('communityExtra.actionPin')}
            tone="warning"
            onPress={() => {
              if (item.is_pinned) onUnpin?.(item._id)
              else onPin?.(item._id)
              onPressBubble()
            }}
          />
        ) : null}
        {canDelete ? (
          <ActionChip
            icon={<Trash2 size={13} color="#E11D48" strokeWidth={2.1} />}
            label={t('communityExtra.actionDelete')}
            tone="danger"
            onPress={() => {
              onDelete(item._id)
              onPressBubble()
            }}
          />
        ) : null}
      </View>
    ) : null

  const renderBubbleBody = () => {
    if (item.is_deleted) {
      return (
        <View
          className="px-3.5 py-2.5 border border-dashed border-border"
          style={{ borderRadius: big, backgroundColor: 'transparent' }}
        >
          <Text className="text-xs italic text-textTertiary">{t('communityExtra.messageRemoved')}</Text>
        </View>
      )
    }

    if (isImageOnly) {
      return (
        <View
          className="overflow-hidden"
          style={[{ borderRadius: 20, opacity: isSelected ? 0.9 : 1 }, bubbleShadow]}
        >
          <CommunityImageGrid
            attachments={item.attachments || []}
            onPressImage={(imgIdx) => onOpenImageViewer(item.attachments || [], imgIdx)}
            onLongPress={(e) => onOpenReactionPicker(item, e, align)}
          />
          <TouchableOpacity
            onPress={onPressBubble}
            activeOpacity={0.8}
            className="absolute bottom-2 right-2 bg-black/55 px-2 py-0.5 rounded-full flex-row items-center gap-1"
          >
            {item.is_pinned ? <Pin size={9} color="#FBBF24" /> : null}
            <Text className="text-[10px] text-white font-semibold">{timeText}</Text>
          </TouchableOpacity>
        </View>
      )
    }

    return (
      <View style={[bubbleShape, bubbleShadow, { backgroundColor: bubbleBg }]}>
        <TouchableOpacity
          activeOpacity={0.9}
          delayLongPress={260}
          onLongPress={(e) => onOpenReactionPicker(item, e, align)}
          onPress={onPressBubble}
          style={[
            bubbleShape,
            {
              overflow: 'hidden',
              minWidth: 64,
              borderWidth: !isMe && isSelected ? 1.5 : 0,
              borderColor: colors.primary,
            },
          ]}
        >
          {isMe ? (
            <GradientFill colors={isSelected ? ['#4338CA', '#5B21B6'] : MY_BUBBLE_GRADIENT} />
          ) : null}

          {hasAttachments ? (
            <>
              <View className="px-3.5 pt-2.5 pb-1.5">
                <Text
                  style={{
                    fontSize: 15,
                    lineHeight: 21,
                    color: isMe ? '#FFFFFF' : colors.textPrimary,
                  }}
                >
                  {item.content}
                </Text>
              </View>
              <View className="px-1.5">
                <CommunityImageGrid
                  attachments={item.attachments || []}
                  onPressImage={(imgIdx) => onOpenImageViewer(item.attachments || [], imgIdx)}
                  onLongPress={(e) => onOpenReactionPicker(item, e, align)}
                />
              </View>
              <View className="px-3.5 pt-1 pb-2">{timeRow}</View>
            </>
          ) : (
            <View className="px-3.5 pt-2 pb-1.5">
              <Text
                style={{
                  fontSize: 15,
                  lineHeight: 21,
                  color: isMe ? '#FFFFFF' : colors.textPrimary,
                }}
              >
                {item.content}
              </Text>
              <View className="mt-0.5">{timeRow}</View>
            </View>
          )}
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View className={hasReactions ? 'mb-5' : isGroupedBelow ? 'mb-1' : 'mb-3'}>
      {dateLabel ? (
        <View className="items-center my-4">
          <View
            className="px-3 py-1 rounded-full"
            style={{ backgroundColor: isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.06)' }}
          >
            <Text className="text-[11px] font-bold text-textSecondary tracking-wide">{dateLabel}</Text>
          </View>
        </View>
      ) : null}

      <View className={`flex-row items-end ${isMe ? 'justify-end' : 'justify-start'}`}>
        {!isMe ? (
          <View className="w-8 mr-2" style={{ marginBottom: hasReactions ? 0 : 1 }}>
            {showAvatar ? (
              <View className="w-8 h-8 rounded-full overflow-hidden items-center justify-center">
                {item.sender_avatar ? (
                  <ExpoImage
                    source={{ uri: resolveMediaUrl(item.sender_avatar) }}
                    style={{ width: '100%', height: '100%' }}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                  />
                ) : (
                  <>
                    <GradientFill colors={avatarGradient} />
                    <Text className="text-xs font-black text-white">{avatarInitial}</Text>
                  </>
                )}
              </View>
            ) : null}
          </View>
        ) : null}

        <View className={`flex-1 ${isMe ? 'items-end' : 'items-start'}`}>
          {!isMe && showSenderHeader ? (
            <View className="flex-row items-center gap-1.5 mb-1 ml-2">
              <Text className="text-[12px] font-extrabold text-textPrimary tracking-tight">
                {item.sender_name}
              </Text>
              <SenderRoleBadge
                badge={item.sender_badge || item.sender_role}
                studentLabel={t('communityExtra.studentBadge')}
              />
            </View>
          ) : null}

          {item.reply_to ? (
            <View
              className={`max-w-[78%] flex-row items-stretch gap-2 mb-1 px-3 py-1.5 rounded-2xl ${
                isMe ? 'self-end' : 'self-start'
              }`}
              style={{ backgroundColor: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(79, 70, 229, 0.07)' }}
            >
              <View className="w-[3px] rounded-full" style={{ backgroundColor: colors.primary }} />
              <View className="flex-shrink">
                <View className="flex-row items-center gap-1">
                  <CornerUpLeft size={10} color={colors.primary} strokeWidth={2.4} />
                  <Text className="text-[11px] font-extrabold text-primary" numberOfLines={1}>
                    {item.reply_to.sender_name}
                  </Text>
                </View>
                <Text className="text-[11.5px] text-textSecondary" numberOfLines={1}>
                  {item.reply_to.content}
                </Text>
              </View>
            </View>
          ) : null}

          <View className="relative max-w-[78%]">
            {renderBubbleBody()}

            {!item.is_deleted && hasReactions ? (
              <TouchableOpacity
                onPress={() => (onOpenReactionDetails ? onOpenReactionDetails(item) : onQuickLike(item))}
                onLongPress={(e) => onOpenReactionPicker(item, e, align)}
                delayLongPress={240}
                activeOpacity={0.8}
                hitSlop={{ top: 6, bottom: 8, left: 6, right: 6 }}
                className={`absolute -bottom-3.5 ${isMe ? 'right-3' : 'left-3'} rounded-full px-1.5 py-0.5 flex-row items-center gap-1 z-20`}
                style={{
                  backgroundColor: userReaction
                    ? isDark
                      ? '#312E81'
                      : '#EEF2FF'
                    : isDark
                      ? colors.surface
                      : '#FFFFFF',
                  borderWidth: 2,
                  borderColor: isDark ? colors.background : '#F3F5FA',
                  shadowColor: '#000000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.1,
                  shadowRadius: 4,
                  elevation: 2,
                }}
              >
                <View className="flex-row items-center">
                  {topEmojis.map((emoji) => (
                    <Text key={emoji} style={{ fontSize: 13, lineHeight: 18, includeFontPadding: false }}>
                      {emoji}
                    </Text>
                  ))}
                </View>
                <Text
                  className={`text-[11px] font-extrabold ${userReaction ? 'text-primary' : 'text-textSecondary'}`}
                >
                  {totalReactionCount}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {actionBar ? <View className={hasReactions ? 'mt-3' : ''}>{actionBar}</View> : null}
        </View>
      </View>
    </View>
  )
}
