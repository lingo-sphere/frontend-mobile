// Thanh tiêu đề hiện đại và banner tin nhắn ghim cho màn hình chat cộng đồng di động
import { View, Text, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, MessagesSquare, Pin, RotateCw } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { ChatMessage, ChatRoom } from '@/features/community/types/community.types'

export interface CommunityChatHeaderProps {
  room: ChatRoom | null
  isConnected: boolean
  onlineCount: number
  pinnedMessages: ChatMessage[]
  errorBanner: string | null
  onBack: () => void
  onRefresh: () => void
}

export function CommunityChatHeader({
  room,
  isConnected,
  onlineCount,
  pinnedMessages,
  errorBanner,
  onBack,
  onRefresh,
}: CommunityChatHeaderProps) {
  const { t } = useTranslation()

  return (
    <View>
      <View
        className="flex-row items-center justify-between px-4 py-3 bg-white border-b border-slate-200/70"
        style={{
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.04,
          shadowRadius: 8,
          elevation: 2,
        }}
      >
        <View className="flex-row items-center gap-3 flex-1 mr-2">
          <TouchableOpacity
            onPress={onBack}
            className="w-9 h-9 rounded-full items-center justify-center bg-slate-100 active:bg-slate-200"
            activeOpacity={0.75}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <ChevronLeft size={21} color={theme.colors.textPrimary} strokeWidth={2.2} />
          </TouchableOpacity>

          <View className="relative">
            <View
              className="w-10 h-10 rounded-2xl items-center justify-center"
              style={{
                backgroundColor: theme.colors.primary,
                shadowColor: theme.colors.primary,
                shadowOffset: { width: 0, height: 3 },
                shadowOpacity: 0.25,
                shadowRadius: 6,
                elevation: 3,
              }}
            >
              <MessagesSquare size={19} color="#ffffff" strokeWidth={2.1} />
            </View>
            <View
              className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${
                isConnected ? 'bg-emerald-500' : 'bg-amber-400'
              }`}
            />
          </View>

          <View className="flex-1">
            <Text className="text-[15px] font-black text-slate-900 tracking-tight" numberOfLines={1}>
              {room?.title || t('communityExtra.defaultCommunityRoom')}
            </Text>
            <View className="flex-row items-center gap-1.5 mt-0.5">
              <View
                className={`w-1.5 h-1.5 rounded-full ${
                  isConnected ? 'bg-emerald-500' : 'bg-amber-400'
                }`}
              />
              <Text className="text-[11px] text-slate-500 font-semibold" numberOfLines={1}>
                {isConnected
                  ? t('communityExtra.onlineStudents', { count: onlineCount })
                  : t('communityExtra.reconnecting')}
              </Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          onPress={onRefresh}
          className="w-9 h-9 rounded-full bg-slate-100 items-center justify-center active:bg-slate-200"
          activeOpacity={0.75}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <RotateCw size={16} color={theme.colors.textSecondary} strokeWidth={2.1} />
        </TouchableOpacity>
      </View>

      {pinnedMessages.length > 0 && (
        <View className="mx-3 mt-2.5 bg-white px-3.5 py-2.5 rounded-2xl border border-amber-200/80 flex-row items-center gap-2.5 shadow-2xs">
          <View className="w-7 h-7 rounded-xl bg-amber-50 items-center justify-center border border-amber-200/70">
            <Pin size={13} color="#D97706" strokeWidth={2.2} />
          </View>
          <View className="flex-1">
            <Text className="text-[11px] font-extrabold text-amber-800" numberOfLines={1}>
              {pinnedMessages[0]?.sender_name}
            </Text>
            <Text className="text-xs text-slate-600 font-medium" numberOfLines={1}>
              {pinnedMessages[0]?.content}
            </Text>
          </View>
        </View>
      )}

      {errorBanner && (
        <View className="mx-3 mt-2 bg-rose-50 px-3.5 py-2 rounded-xl border border-rose-200">
          <Text className="text-xs font-semibold text-rose-600">{errorBanner}</Text>
        </View>
      )}
    </View>
  )
}
