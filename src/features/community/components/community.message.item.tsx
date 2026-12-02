// Component hiển thị từng tin nhắn cộng đồng có gom nhóm người gửi, reaction badge gọn gàng và các nút thao tác hiện đại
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
import { resolveMediaUrl } from '@/lib/media.utils'
import type { ChatMessage } from '@/features/community/types/community.types'
import { CommunityImageGrid } from '@/features/community/components/community.image.grid'

const AVATAR_PALETTE = [
  '#2B35CE',
  '#4F46E5',
  '#0284C7',
  '#7C3AED',
  '#D97706',
  '#E11D48',
  '#0D9488',
  '#2563EB',
]

function getAvatarBg(key: string): string {
  let hash = 0
  for (let i = 0; i < key.length; i++) {
    hash = (hash << 5) - hash + key.charCodeAt(i)
  }
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length]
}

export interface CommunityMessageItemProps {
  item: ChatMessage
  isMe: boolean
  myUserId?: string
  canDeleteOthers: boolean
  dateLabel: string | null
  showSenderHeader: boolean
  showAvatar: boolean
  isGroupedBelow: boolean
  onReply: (item: ChatMessage) => void
  onDelete: (messageId: string) => void
  onQuickLike: (item: ChatMessage) => void
  onOpenReactionPicker: (item: ChatMessage, e: GestureResponderEvent, align: 'left' | 'right') => void
  onOpenImageViewer: (images: string[], index: number) => void
  onPressBubble: () => void
}

function SenderRoleBadge({ badge, studentLabel }: { badge: string; studentLabel: string }) {
  switch (badge) {
    case 'ADMIN':
      return (
        <View className="flex-row items-center bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200/80 gap-1">
          <Crown size={10} color="#E11D48" strokeWidth={2.2} />
          <Text className="text-[10px] font-black text-rose-600 tracking-wide">ADMIN</Text>
        </View>
      )
    case 'MODERATOR':
      return (
        <View className="flex-row items-center bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200/80 gap-1">
          <ShieldCheck size={10} color="#4F46E5" strokeWidth={2.2} />
          <Text className="text-[10px] font-black text-indigo-600 tracking-wide">MOD</Text>
        </View>
      )
    case 'PRO':
      return (
        <View className="flex-row items-center bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200/80 gap-1">
          <Sparkles size={10} color="#D97706" strokeWidth={2.2} />
          <Text className="text-[10px] font-black text-amber-700 tracking-wide">VIP PRO</Text>
        </View>
      )
    default:
      return (
        <View className="flex-row items-center bg-indigo-50/80 px-2 py-0.5 rounded-full border border-indigo-100 gap-1">
          <GraduationCap size={10} color={theme.colors.primary} strokeWidth={2.2} />
          <Text className="text-[10px] font-bold text-primary">{studentLabel}</Text>
        </View>
      )
  }
}

export function CommunityMessageItem({
  item,
  isMe,
  myUserId,
  canDeleteOthers,
  dateLabel,
  showSenderHeader,
  showAvatar,
  isGroupedBelow,
  onReply,
  onDelete,
  onQuickLike,
  onOpenReactionPicker,
  onOpenImageViewer,
  onPressBubble,
}: CommunityMessageItemProps) {
  const { t } = useTranslation()

  const avatarInitial = item.sender_name ? item.sender_name.charAt(0).toUpperCase() : 'U'
  const avatarBg = getAvatarBg(item.sender_id || item.sender_name)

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

  const bubbleRadius = isMe
    ? showSenderHeader
      ? 'rounded-[22px] rounded-br-md'
      : 'rounded-[22px] rounded-tr-md rounded-br-md'
    : showSenderHeader
      ? 'rounded-[22px] rounded-bl-md'
      : 'rounded-[22px] rounded-tl-md rounded-bl-md'

  const actionButtons = !item.is_deleted ? (
    <View className="flex-row items-center gap-1 self-center">
      <TouchableOpacity
        onPress={(e) => onOpenReactionPicker(item, e, align)}
        className="w-7 h-7 rounded-full bg-white/90 items-center justify-center border border-slate-200/70 active:bg-slate-100"
        hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
        activeOpacity={0.7}
      >
        <SmilePlus size={13} color="#64748B" strokeWidth={2} />
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => onReply(item)}
        className="w-7 h-7 rounded-full bg-white/90 items-center justify-center border border-slate-200/70 active:bg-slate-100"
        hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
        activeOpacity={0.7}
        accessibilityLabel={t('communityExtra.replyA11y')}
      >
        <CornerUpLeft size={13} color="#64748B" strokeWidth={2.1} />
      </TouchableOpacity>

      {canDelete ? (
        <TouchableOpacity
          onPress={() => onDelete(item._id)}
          className="w-7 h-7 rounded-full bg-white/90 items-center justify-center border border-slate-200/70 active:bg-rose-50"
          hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
          activeOpacity={0.7}
          accessibilityLabel={t('communityExtra.deleteA11y')}
        >
          <Trash2 size={13} color="#E11D48" strokeWidth={2} />
        </TouchableOpacity>
      ) : null}
    </View>
  ) : null

  return (
    <View className={hasReactions ? 'mb-5' : isGroupedBelow ? 'mb-1.5' : 'mb-3.5'}>
      {dateLabel ? (
        <View className="flex-row items-center my-4 px-2 gap-3">
          <View className="flex-1 h-[1px] bg-slate-200/80" />
          <View className="bg-white px-3 py-1 rounded-full border border-slate-200/80 shadow-2xs">
            <Text className="text-[11px] font-bold text-slate-500">{dateLabel}</Text>
          </View>
          <View className="flex-1 h-[1px] bg-slate-200/80" />
        </View>
      ) : null}

      <View className={`flex-row items-end ${isMe ? 'justify-end' : 'justify-start'}`}>
        {!isMe ? (
          <View className="w-8 mr-2">
            {showAvatar ? (
              <View className="w-8 h-8 rounded-full overflow-hidden border border-white shadow-2xs">
                {item.sender_avatar ? (
                  <ExpoImage
                    source={{ uri: resolveMediaUrl(item.sender_avatar) }}
                    style={{ width: '100%', height: '100%' }}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                  />
                ) : (
                  <View
                    className="w-full h-full items-center justify-center"
                    style={{ backgroundColor: avatarBg }}
                  >
                    <Text className="text-xs font-black text-white">{avatarInitial}</Text>
                  </View>
                )}
              </View>
            ) : null}
          </View>
        ) : null}

        <View className={`flex-1 ${isMe ? 'items-end' : 'items-start'}`}>
          {!isMe && showSenderHeader ? (
            <View className="flex-row items-center gap-1.5 mb-1.5 ml-1">
              <Text className="text-xs font-extrabold text-slate-800 tracking-tight">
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
              className={`max-w-[78%] px-3 py-1.5 rounded-2xl mb-1 border-l-[3px] flex-row items-center gap-1.5 ${
                isMe
                  ? 'bg-indigo-50 border-primary self-end'
                  : 'bg-slate-100 border-slate-400 self-start'
              }`}
            >
              <CornerUpLeft size={11} color={isMe ? theme.colors.primary : '#64748B'} />
              <View className="flex-1">
                <Text
                  className={`text-[11px] font-extrabold ${
                    isMe ? 'text-primary' : 'text-slate-700'
                  }`}
                  numberOfLines={1}
                >
                  {item.reply_to.sender_name}
                </Text>
                <Text className="text-[11px] text-slate-500" numberOfLines={1}>
                  {item.reply_to.content}
                </Text>
              </View>
            </View>
          ) : null}

          <View
            className={`flex-row items-center gap-2 ${
              isMe ? 'justify-end' : 'justify-start'
            }`}
          >
            {isMe ? actionButtons : null}

            <View className="relative max-w-[76%]">
              {item.is_deleted ? (
                <View className="px-3.5 py-2.5 bg-slate-100 rounded-2xl border border-slate-200/80">
                  <Text className="text-xs italic text-slate-400">
                    {t('communityExtra.messageRemoved')}
                  </Text>
                </View>
              ) : isImageOnly ? (
                <View className="relative overflow-hidden rounded-2xl border border-slate-200/60 shadow-xs">
                  <CommunityImageGrid
                    attachments={item.attachments || []}
                    onPressImage={(imgIdx) => onOpenImageViewer(item.attachments || [], imgIdx)}
                    onLongPress={(e) => onOpenReactionPicker(item, e, align)}
                  />
                  <View className="absolute bottom-2 right-2 bg-black/55 px-2 py-0.5 rounded-full flex-row items-center gap-1">
                    <Text className="text-[10px] text-white font-semibold">{timeText}</Text>
                    {item.is_pinned ? <Pin size={9} color="#FBBF24" /> : null}
                  </View>
                </View>
              ) : hasAttachments && hasContent ? (
                <TouchableOpacity
                  activeOpacity={0.92}
                  delayLongPress={260}
                  onLongPress={(e) => onOpenReactionPicker(item, e, align)}
                  onPress={onPressBubble}
                  className={`overflow-hidden ${bubbleRadius} ${
                    isMe ? 'bg-primary' : 'bg-white border border-slate-200/75'
                  }`}
                  style={
                    isMe
                      ? {
                          shadowColor: theme.colors.primary,
                          shadowOffset: { width: 0, height: 3 },
                          shadowOpacity: 0.18,
                          shadowRadius: 8,
                          elevation: 2,
                        }
                      : {
                          shadowColor: '#0F172A',
                          shadowOffset: { width: 0, height: 1 },
                          shadowOpacity: 0.05,
                          shadowRadius: 4,
                          elevation: 1,
                        }
                  }
                >
                  <View className="px-3.5 pt-3 pb-2">
                    <Text
                      className={`text-[15px] leading-[22px] ${
                        isMe ? 'text-white' : 'text-slate-800'
                      }`}
                    >
                      {item.content}
                    </Text>
                  </View>

                  <View className="px-2 pb-2">
                    <CommunityImageGrid
                      attachments={item.attachments || []}
                      onPressImage={(imgIdx) => onOpenImageViewer(item.attachments || [], imgIdx)}
                      onLongPress={(e) => onOpenReactionPicker(item, e, align)}
                    />
                  </View>

                  <View
                    className={`flex-row items-center gap-1 px-3.5 pb-2.5 ${
                      isMe ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <Text className={`text-[10px] font-medium ${isMe ? 'text-indigo-200' : 'text-slate-400'}`}>
                      {timeText}
                    </Text>
                    {item.is_pinned ? (
                      <Pin size={10} color={isMe ? '#FDE68A' : '#D97706'} />
                    ) : null}
                  </View>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.92}
                  delayLongPress={260}
                  onLongPress={(e) => onOpenReactionPicker(item, e, align)}
                  onPress={onPressBubble}
                  className={`px-4 py-2.5 min-w-[68px] ${bubbleRadius} ${
                    isMe ? 'bg-primary' : 'bg-white border border-slate-200/75'
                  }`}
                  style={
                    isMe
                      ? {
                          shadowColor: theme.colors.primary,
                          shadowOffset: { width: 0, height: 3 },
                          shadowOpacity: 0.18,
                          shadowRadius: 8,
                          elevation: 2,
                        }
                      : {
                          shadowColor: '#0F172A',
                          shadowOffset: { width: 0, height: 1 },
                          shadowOpacity: 0.05,
                          shadowRadius: 4,
                          elevation: 1,
                        }
                  }
                >
                  <Text
                    className={`text-[15px] leading-[22px] ${
                      isMe ? 'text-white' : 'text-slate-800'
                    }`}
                  >
                    {item.content}
                  </Text>

                  <View
                    className={`flex-row items-center gap-1 mt-1 ${
                      isMe ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <Text className={`text-[10px] font-medium ${isMe ? 'text-indigo-200' : 'text-slate-400'}`}>
                      {timeText}
                    </Text>
                    {item.is_pinned ? (
                      <Pin size={10} color={isMe ? '#FDE68A' : '#D97706'} />
                    ) : null}
                  </View>
                </TouchableOpacity>
              )}

              {!item.is_deleted && hasReactions ? (
                <TouchableOpacity
                  onPress={() => onQuickLike(item)}
                  onLongPress={(e) => onOpenReactionPicker(item, e, align)}
                  delayLongPress={240}
                  activeOpacity={0.8}
                  hitSlop={{ top: 6, bottom: 8, left: 6, right: 6 }}
                  className={`absolute -bottom-3.5 ${
                    isMe ? 'right-2' : 'left-2'
                  } rounded-full px-2 py-0.5 border flex-row items-center gap-1 z-20 ${
                    userReaction
                      ? 'bg-indigo-50 border-indigo-300'
                      : 'bg-white border-slate-200'
                  }`}
                  style={{
                    shadowColor: '#0F172A',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.08,
                    shadowRadius: 4,
                    elevation: 2,
                  }}
                >
                  <View className="flex-row items-center">
                    {topEmojis.map((emoji) => (
                      <Text
                        key={emoji}
                        style={{ fontSize: 13, lineHeight: 18, includeFontPadding: false }}
                      >
                        {emoji}
                      </Text>
                    ))}
                  </View>
                  <Text
                    className={`text-[11px] font-extrabold ${
                      userReaction ? 'text-primary' : 'text-slate-700'
                    }`}
                  >
                    {totalReactionCount}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {!isMe ? actionButtons : null}
          </View>
        </View>
      </View>
    </View>
  )
}
