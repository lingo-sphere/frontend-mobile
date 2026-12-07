// Thanh tiêu đề hiện đại và banner tin nhắn ghim cho màn hình chat cộng đồng di động
import { View, Text, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, Info, MessagesSquare, Pin, RotateCw, X } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import type { ChatMessage, ChatRoom } from '@/features/community/types/community.types'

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
  const { colors } = useTheme()

  return (
    <View>
      <View
        className="flex-row items-center justify-between px-4 py-3 bg-surface border-b border-border"
        style={{
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.06,
          shadowRadius: 8,
          elevation: 2,
        }}
      >
        <View className="flex-row items-center gap-3 flex-1 mr-2">
          <TouchableOpacity
            onPress={onBack}
            className="w-9 h-9 rounded-full items-center justify-center bg-surfaceSubtle"
            activeOpacity={0.75}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <ChevronLeft size={21} color={colors.textPrimary} strokeWidth={2.2} />
          </TouchableOpacity>

          <View className="relative">
            <View
              className="w-10 h-10 rounded-2xl items-center justify-center"
              style={{
                backgroundColor: colors.primary,
                shadowColor: colors.primary,
                shadowOffset: { width: 0, height: 3 },
                shadowOpacity: 0.25,
                shadowRadius: 6,
                elevation: 3,
              }}
            >
              <MessagesSquare size={19} color="#ffffff" strokeWidth={2.1} />
            </View>
            <View
              className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-surface ${
                isConnected ? 'bg-emerald-500' : 'bg-amber-400'
              }`}
            />
          </View>

          <View className="flex-1">
            <Text className="text-[15px] font-black text-textPrimary tracking-tight" numberOfLines={1}>
              {room?.title || t('communityExtra.defaultCommunityRoom')}
            </Text>
            <View className="flex-row items-center gap-1.5 mt-0.5">
              <View
                className={`w-1.5 h-1.5 rounded-full ${
                  isConnected ? 'bg-emerald-500' : 'bg-amber-400'
                }`}
              />
              <Text className="text-[11px] text-textSecondary font-semibold" numberOfLines={1}>
                {isConnected
                  ? t('communityExtra.onlineStudents', { count: onlineCount })
                  : t('communityExtra.reconnecting')}
              </Text>
            </View>
          </View>
        </View>

        <View className="flex-row items-center gap-2">
          {onOpenRoomInfo ? (
            <TouchableOpacity
              onPress={onOpenRoomInfo}
              className="w-9 h-9 rounded-full bg-surfaceSubtle items-center justify-center"
              activeOpacity={0.75}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Info size={16} color={colors.textSecondary} strokeWidth={2.1} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            onPress={onRefresh}
            className="w-9 h-9 rounded-full bg-surfaceSubtle items-center justify-center"
            activeOpacity={0.75}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <RotateCw size={16} color={colors.textSecondary} strokeWidth={2.1} />
          </TouchableOpacity>
        </View>
      </View>

      {pinnedMessages.length > 0 && (
        <View className="mx-3 mt-2.5 bg-surface px-3.5 py-2.5 rounded-2xl border border-warning/30 flex-row items-center gap-2.5 shadow-2xs">
          <View className="w-7 h-7 rounded-xl bg-warningSoft items-center justify-center border border-warning/25">
            <Pin size={13} color="#D97706" strokeWidth={2.2} />
          </View>
          <View className="flex-1">
            <Text className="text-[11px] font-extrabold text-warning" numberOfLines={1}>
              {pinnedMessages[0]?.sender_name}
            </Text>
            <Text className="text-xs text-textSecondary font-medium" numberOfLines={1}>
              {pinnedMessages[0]?.content}
            </Text>
          </View>
          {canPin && onUnpin && pinnedMessages[0]?._id ? (
            <TouchableOpacity
              onPress={() => onUnpin(pinnedMessages[0]._id)}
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
