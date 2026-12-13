// Thanh tiêu đề hiện đại và banner tin nhắn ghim cho màn hình chat cộng đồng di động
import { View, Text, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, Info, MessagesSquare, Pin, RotateCw, X } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import type { ChatMessage, ChatRoom } from '@/features/community/types/community.types'
import { GradientFill } from '@/components/ui/gradient.fill'

export interface CommunityChatHeaderProps {
  room: ChatRoom | null
  isConnected: boolean
  onlineCount: number
  pinnedMessages: ChatMessage[]
  errorBanner: string | null
  canPin?: boolean
  onUnpin?: (messageId: string) => void
  onOpenRoomInfo?: () => void
  onBack: () => void
  onRefresh: () => void
}

export function CommunityChatHeader({
  room,
  isConnected,
  onlineCount,
  pinnedMessages,
  errorBanner,
  canPin = false,
  onUnpin,
  onOpenRoomInfo,
  onBack,
  onRefresh,
}: CommunityChatHeaderProps) {
  const { t } = useTranslation()
  const { colors, isDark } = useTheme()

  const statusColor = isConnected ? '#10B981' : '#F59E0B'

  // Tin ghim xếp theo thứ tự ghim (cũ → mới): hiện tin vừa ghim gần nhất
  const latestPinned = pinnedMessages.length > 0 ? pinnedMessages[pinnedMessages.length - 1] : null

  return (
    <View>
      <View
        className="flex-row items-center justify-between px-3.5 py-2.5 bg-surface"
        style={{
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: isDark ? 0.3 : 0.05,
          shadowRadius: 10,
          elevation: 3,
        }}
      >
        <View className="flex-row items-center gap-2.5 flex-1 mr-2">
          <TouchableOpacity
            onPress={onBack}
            className="w-9 h-9 rounded-full items-center justify-center"
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <ChevronLeft size={24} color={colors.textPrimary} strokeWidth={2.3} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={onOpenRoomInfo ? 0.75 : 1}
            onPress={onOpenRoomInfo}
            disabled={!onOpenRoomInfo}
            className="flex-row items-center gap-2.5 flex-1"
          >
            <View>
              <View
                className="w-11 h-11 rounded-full items-center justify-center overflow-hidden"
                style={{
                  shadowColor: '#4F46E5',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.3,
                  shadowRadius: 8,
                  elevation: 3,
                }}
              >
                <GradientFill colors={['#4F46E5', '#7C3AED', '#C026D3']} />
                <MessagesSquare size={20} color="#ffffff" strokeWidth={2.1} />
              </View>
              <View
                className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full"
                style={{ backgroundColor: statusColor, borderWidth: 2.5, borderColor: colors.surface }}
              />
            </View>

            <View className="flex-1">
              <Text
                className="text-[16px] font-black text-textPrimary"
                style={{ letterSpacing: -0.3 }}
                numberOfLines={1}
              >
                {room?.title || t('communityExtra.defaultCommunityRoom')}
              </Text>
              <View className="flex-row items-center gap-1 mt-0.5">
                <View
                  className="flex-row items-center gap-1 px-1.5 py-[1px] rounded-full"
                  style={{
                    backgroundColor: isConnected
                      ? isDark
                        ? 'rgba(16, 185, 129, 0.16)'
                        : '#ECFDF5'
                      : isDark
                        ? 'rgba(245, 158, 11, 0.16)'
                        : '#FFFBEB',
                  }}
                >
                  <View className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: statusColor }} />
                  <Text
                    className="text-[11px] font-bold"
                    style={{ color: isConnected ? '#059669' : '#D97706' }}
                    numberOfLines={1}
                  >
                    {isConnected
                      ? t('communityExtra.onlineStudents', { count: onlineCount })
                      : t('communityExtra.reconnecting')}
                  </Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        </View>

        <View className="flex-row items-center gap-1.5">
          {onOpenRoomInfo ? (
            <TouchableOpacity
              onPress={onOpenRoomInfo}
              className="w-9 h-9 rounded-full items-center justify-center"
              style={{ backgroundColor: colors.surfaceSubtle }}
              activeOpacity={0.75}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Info size={17} color={colors.textSecondary} strokeWidth={2.1} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            onPress={onRefresh}
            className="w-9 h-9 rounded-full items-center justify-center"
            style={{ backgroundColor: colors.surfaceSubtle }}
            activeOpacity={0.75}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <RotateCw size={16} color={colors.textSecondary} strokeWidth={2.1} />
          </TouchableOpacity>
        </View>
      </View>

      {latestPinned && (
        <View
          className="mx-3 mt-2.5 bg-surface pl-2 pr-3 py-2 rounded-2xl flex-row items-center gap-2.5"
          style={{
            shadowColor: '#0F172A',
            shadowOffset: { width: 0, height: 3 },
            shadowOpacity: isDark ? 0.3 : 0.06,
            shadowRadius: 8,
            elevation: 2,
          }}
        >
          <View className="w-1 self-stretch rounded-full bg-amber-400" />
          <View className="w-8 h-8 rounded-xl bg-warningSoft items-center justify-center">
            <Pin size={14} color="#D97706" strokeWidth={2.2} />
          </View>
          <View className="flex-1">
            <Text className="text-[11px] font-extrabold text-warning" numberOfLines={1}>
              {latestPinned.sender_name}
              {pinnedMessages.length > 1 ? ` · ${pinnedMessages.length}` : ''}
            </Text>
            <Text className="text-xs text-textSecondary font-medium" numberOfLines={1}>
              {latestPinned.content || (latestPinned.attachments?.length ? '📎' : '')}
            </Text>
          </View>
          {canPin && onUnpin && latestPinned._id ? (
            <TouchableOpacity
              onPress={() => onUnpin(latestPinned._id)}
              className="w-7 h-7 rounded-full bg-surfaceSubtle items-center justify-center border border-border"
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <X size={13} color={colors.textSecondary} />
            </TouchableOpacity>
          ) : null}
        </View>
      )}

      {errorBanner && (
        <View className="mx-3 mt-2 bg-errorSoft px-3.5 py-2 rounded-xl border border-error/30">
          <Text className="text-xs font-semibold text-error">{errorBanner}</Text>
        </View>
      )}
    </View>
  )
}
