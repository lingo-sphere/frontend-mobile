// Màn hình phòng chat cộng đồng học tập trực tuyến thời gian thực trên ứng dụng di động
import React, { useState, useRef, useEffect } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Send,
  Pin,
  Smile,
  RefreshCw,
  X,
  Reply,
  Shield,
  Award,
  Crown,
  Sparkles,
  Trash2,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useCommunityChat } from '@/features/community/hooks/use.community.chat'
import type { ChatMessage } from '@/features/community/types/community.types'
import { AppBottomSheet } from '@/components/ui/modal/app.bottom.sheet'
import { showToast, showConfirm } from '@/components/ui/feedback/feedback.service'
import { resolveMediaUrl } from '@/lib/media.utils'

const QUICK_EMOJIS = ['👍', '❤️', '🔥', '🎉', '💡', '👏']

export default function CommunityScreen() {
  const currentUser = useAuthStore((s) => s.user)
  const [inputText, setInputText] = useState('')
  const [activeReactionMsgId, setActiveReactionMsgId] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState<ChatMessage | null>(null)
  const flatListRef = useRef<FlatList<ChatMessage>>(null)

  const {
    messages,
    pinnedMessages,
    room,
    isLoading,
    isConnected,
    onlineCount,
    typingUsers,
    replyTo,
    setReplyTo,
    errorBanner,
    isLoadingMore,
    loadMoreMessages,
    refreshData,
    sendMessage,
    deleteMessage,
    reactToMessage,
    sendTyping,
  } = useCommunityChat()

  const myUserId = currentUser?.user_id

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true })
      }, 100)
    }
  }, [messages.length])

  const handleSend = () => {
    const trimmed = inputText.trim()
    if (!trimmed) return
    sendMessage(trimmed)
    setInputText('')
    sendTyping(false)
  }

  const handleTextChange = (text: string) => {
    setInputText(text)
    if (text.length > 0) {
      sendTyping(true)
    } else {
      sendTyping(false)
    }
  }

  const renderBadge = (badge: string) => {
    switch (badge) {
      case 'ADMIN':
        return (
          <View className="flex-row items-center bg-error/10 px-1.5 py-0.5 rounded-md gap-1">
            <Crown size={10} color={theme.colors.error} />
            <Text className="text-[10px] font-black text-error">ADMIN</Text>
          </View>
        )
      case 'MODERATOR':
        return (
          <View className="flex-row items-center bg-primarySoft px-1.5 py-0.5 rounded-md gap-1">
            <Shield size={10} color={theme.colors.primary} />
            <Text className="text-[10px] font-black text-primary">MOD</Text>
          </View>
        )
      case 'PRO':
        return (
          <View className="flex-row items-center bg-warningSoft px-1.5 py-0.5 rounded-md gap-1">
            <Sparkles size={10} color={theme.colors.warning} />
            <Text className="text-[10px] font-black text-warning">VIP PRO</Text>
          </View>
        )
      default:
        return (
          <View className="flex-row items-center bg-primarySoft px-1.5 py-0.5 rounded-md gap-1">
            <Award size={10} color={theme.colors.primary} />
            <Text className="text-[10px] font-bold text-primary">Học viên</Text>
          </View>
        )
    }
  }

  const renderMessageItem = ({ item }: { item: ChatMessage }) => {
    const isMe = item.sender_id === myUserId
    const isReactionActive = activeReactionMsgId === item._id

    return (
      <View className={`mb-3.5 ${isMe ? 'items-end' : 'items-start'}`}>
        {!isMe && (
          <View className="flex-row items-center gap-1.5 mb-1 ml-1">
            <Text className="text-xs font-bold text-textPrimary">{item.sender_name}</Text>
            {renderBadge(item.sender_badge || item.sender_role)}
          </View>
        )}

        <View className="max-w-[85%]">
          {item.reply_to && (
            <View className="bg-primarySoft/60 px-3 py-1.5 rounded-t-2xl border-l-4 border-primary mb-0.5">
              <Text className="text-[11px] font-bold text-textPrimary" numberOfLines={1}>
                {item.reply_to.sender_name}
              </Text>
              <Text className="text-[11px] text-textSecondary" numberOfLines={1}>
                {item.reply_to.content}
              </Text>
            </View>
          )}

          <TouchableOpacity
            activeOpacity={0.9}
            onLongPress={() => setActionMessage(item)}
            className={`p-3.5 rounded-2xl shadow-sm ${
              isMe ? 'bg-primary rounded-tr-none' : 'bg-surface rounded-tl-none border border-primary/10'
            }`}
          >
            {item.is_deleted ? (
              <Text className={`text-xs italic ${isMe ? 'text-white/80' : 'text-textDisabled'}`}>
                Tin nhắn đã bị gỡ bỏ
              </Text>
            ) : (
              <>
                <Text className={`text-sm leading-snug ${isMe ? 'text-white font-medium' : 'text-textPrimary'}`}>
                  {item.content}
                </Text>
                {item.attachments && item.attachments.length > 0 ? (
                  <View className="mt-2 gap-1.5">
                    {item.attachments.map((att, attIdx) => (
                      <Image
                        key={attIdx}
                        source={{ uri: resolveMediaUrl(att) }}
                        className="w-48 h-36 rounded-xl bg-surfaceSubtle"
                        resizeMode="cover"
                      />
                    ))}
                  </View>
                ) : null}
              </>
            )}

            <View className={`flex-row items-center gap-1 mt-1.5 ${isMe ? 'justify-end' : 'justify-start'}`}>
              <Text className={`text-[10px] ${isMe ? 'text-white/70' : 'text-textDisabled'}`}>
                {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
              {item.is_pinned && <Pin size={10} color={isMe ? theme.colors.white : theme.colors.warning} />}
            </View>
          </TouchableOpacity>

          {item.reactions && item.reactions.length > 0 && (
            <View className="flex-row flex-wrap gap-1 mt-1">
              {item.reactions.map((r, rIdx) => {
                const userReacted = r.user_ids?.includes(myUserId || '')
                return (
                  <TouchableOpacity
                    key={`${r.emoji}-${rIdx}`}
                    onPress={() => reactToMessage(item._id, r.emoji, userReacted ? 'remove' : 'add')}
                    className={`flex-row items-center px-2 py-0.5 rounded-full border ${
                      userReacted ? 'bg-primarySoft border-primary/40' : 'bg-surface border-primary/10'
                    }`}
                  >
                    <Text className="text-xs">{r.emoji}</Text>
                    <Text className="text-[11px] font-bold text-textPrimary ml-1">{r.count}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          )}

          {isReactionActive && (
            <View className="flex-row items-center bg-surface rounded-full p-1.5 shadow-md border border-primary/10 gap-1 mt-1.5 self-start">
              {QUICK_EMOJIS.map((emoji) => (
                <TouchableOpacity
                  key={emoji}
                  className="w-7 h-7 rounded-full items-center justify-center bg-surfaceSubtle"
                  onPress={() => {
                    reactToMessage(item._id, emoji, 'add')
                    setActiveReactionMsgId(null)
                  }}
                >
                  <Text className="text-base">{emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </View>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-3.5 bg-surface border-b border-primary/10 justify-between">
        <View className="flex-row items-center gap-2.5">
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-10 h-10 rounded-full items-center justify-center bg-surfaceSubtle border border-primary/10"
            activeOpacity={0.7}
          >
            <ArrowLeft size={20} color={theme.colors.textPrimary} />
          </TouchableOpacity>
          <View>
            <Text className="text-base font-bold text-textPrimary">{room?.title || 'Phòng học cộng đồng'}</Text>
            <View className="flex-row items-center gap-1.5 mt-0.5">
              <View className={`w-2 h-2 rounded-full ${isConnected ? 'bg-primary' : 'bg-warning'}`} />
              <Text className="text-xs text-textSecondary font-medium">
                {isConnected ? `${onlineCount} người trực tuyến` : 'Đang kết nối...'}
              </Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          onPress={refreshData}
          className="w-9 h-9 rounded-full bg-surfaceSubtle border border-primary/10 items-center justify-center"
          activeOpacity={0.7}
        >
          <RefreshCw size={15} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {pinnedMessages.length > 0 && (
        <View className="bg-warningSoft px-4 py-2 border-b border-warning/30 flex-row items-center gap-2">
          <Pin size={14} color={theme.colors.warning} />
          <View className="flex-1">
            <Text className="text-xs font-bold text-textPrimary" numberOfLines={1}>
              Ghim: {pinnedMessages[0]?.sender_name}
            </Text>
            <Text className="text-xs text-textSecondary" numberOfLines={1}>
              {pinnedMessages[0]?.content}
            </Text>
          </View>
        </View>
      )}

      {errorBanner && (
        <View className="bg-error/10 px-4 py-2 border-b border-error/20">
          <Text className="text-xs font-semibold text-error">{errorBanner}</Text>
        </View>
      )}

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm font-medium text-textSecondary">Đang tải tin nhắn phòng chat...</Text>
        </View>
      ) : (
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
        >
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item._id}
            renderItem={renderMessageItem}
            contentContainerClassName="p-4"
            onStartReached={loadMoreMessages}
            onStartReachedThreshold={0.1}
            ListHeaderComponent={
              isLoadingMore ? (
                <View className="py-2 items-center">
                  <ActivityIndicator size="small" color={theme.colors.primary} />
                </View>
              ) : null
            }
            ListEmptyComponent={
              <View className="items-center justify-center py-16">
                <View className="w-16 h-16 rounded-full bg-primarySoft items-center justify-center mb-3">
                  <Smile size={32} color={theme.colors.primary} />
                </View>
                <Text className="text-base font-bold text-textPrimary">Chào mừng bạn đến với cộng đồng!</Text>
                <Text className="text-xs text-textSecondary text-center mt-1 px-8 leading-relaxed">
                  Hãy gửi lời chào đầu tiên để làm quen với các bạn cùng ôn thi TOEIC.
                </Text>
              </View>
            }
          />

          {typingUsers.length > 0 && (
            <View className="px-4 py-1">
              <Text className="text-[11px] italic text-textSecondary font-medium">
                {typingUsers.join(', ')} đang soạn tin...
              </Text>
            </View>
          )}

          {replyTo && (
            <View className="flex-row items-center justify-between px-4 py-2 bg-surfaceSubtle border-t border-primary/10">
              <View className="flex-row items-center gap-2 flex-1">
                <Reply size={14} color={theme.colors.primary} />
                <Text className="text-xs text-textPrimary flex-1" numberOfLines={1}>
                  Trả lời <Text className="font-bold">{replyTo.sender_name}</Text>: {replyTo.content}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setReplyTo(null)} className="p-1">
                <X size={16} color={theme.colors.textDisabled} />
              </TouchableOpacity>
            </View>
          )}

          <View className="flex-row items-center px-4 py-3 bg-surface border-t border-primary/10 gap-2.5">
            <TextInput
              className="flex-1 bg-surfaceSubtle border border-primary/15 rounded-2xl px-4 py-2.5 text-sm text-textPrimary"
              placeholder="Nhập tin nhắn trao đổi bài tập, từ vựng..."
              placeholderTextColor={theme.colors.textDisabled}
              value={inputText}
              onChangeText={handleTextChange}
              multiline
              maxLength={1000}
            />
            <TouchableOpacity
              onPress={handleSend}
              disabled={!inputText.trim()}
              className={`w-11 h-11 rounded-2xl items-center justify-center shadow-sm ${
                inputText.trim() ? 'bg-primary' : 'bg-primary/20'
              }`}
              activeOpacity={0.8}
            >
              <Send size={18} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}

      <AppBottomSheet
        visible={Boolean(actionMessage)}
        onClose={() => setActionMessage(null)}
        title="Thao tác tin nhắn"
      >
        {actionMessage ? (
          <View className="py-2 gap-2">
            <TouchableOpacity
              className="flex-row items-center gap-3 p-3.5 rounded-2xl bg-surfaceSubtle border border-border"
              onPress={() => {
                const target = actionMessage
                setActionMessage(null)
                setReplyTo(target)
              }}
              activeOpacity={0.7}
            >
              <View className="w-9 h-9 rounded-xl bg-primarySoft items-center justify-center">
                <Reply size={18} color={theme.colors.primary} />
              </View>
              <Text className="text-sm font-bold text-textPrimary">Trả lời tin nhắn</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-row items-center gap-3 p-3.5 rounded-2xl bg-surfaceSubtle border border-border"
              onPress={() => {
                const targetId = actionMessage._id
                setActionMessage(null)
                setActiveReactionMsgId(activeReactionMsgId === targetId ? null : targetId)
              }}
              activeOpacity={0.7}
            >
              <View className="w-9 h-9 rounded-xl bg-warningSoft items-center justify-center">
                <Smile size={18} color={theme.colors.warning} />
              </View>
              <Text className="text-sm font-bold text-textPrimary">Bày tỏ cảm xúc</Text>
            </TouchableOpacity>

            {actionMessage.sender_id === myUserId && !actionMessage.is_deleted ? (
              <TouchableOpacity
                className="flex-row items-center gap-3 p-3.5 rounded-2xl bg-error/10 border border-error/20"
                onPress={() => {
                  const targetId = actionMessage._id
                  setActionMessage(null)
                  showConfirm({
                    title: 'Xóa tin nhắn',
                    message: 'Bạn có chắc chắn muốn xóa tin nhắn này không?',
                    confirmText: 'Xóa',
                    cancelText: 'Hủy',
                    variant: 'destructive',
                    onConfirm: () => {
                      deleteMessage(targetId)
                      showToast({
                        type: 'info',
                        title: 'Đã xóa',
                        message: 'Tin nhắn đã được gỡ bỏ.',
                      })
                    },
                  })
                }}
                activeOpacity={0.7}
              >
                <View className="w-9 h-9 rounded-xl bg-error/15 items-center justify-center">
                  <Trash2 size={18} color={theme.colors.error} />
                </View>
                <Text className="text-sm font-bold text-error">Xóa tin nhắn</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
      </AppBottomSheet>
    </SafeAreaView>
  )
}
