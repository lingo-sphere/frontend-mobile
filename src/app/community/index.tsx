// Màn hình phòng chat cộng đồng học tập trực tuyến thời gian thực trên ứng dụng di động
import React, { useState, useRef, useEffect } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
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
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useCommunityChat } from '@/features/community/hooks/use.community.chat'
import type { ChatMessage } from '@/features/community/types/community.types'

const QUICK_EMOJIS = ['👍', '❤️', '🔥', '🎉', '💡', '👏']

export default function CommunityScreen() {
  const currentUser = useAuthStore((s) => s.user)
  const [inputText, setInputText] = useState('')
  const [activeReactionMsgId, setActiveReactionMsgId] = useState<string | null>(null)
  const flatListRef = useRef<FlatList<ChatMessage>>(null)

  const {
    messages,
    pinnedMessages,
    room,
    eligibility,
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
          <View className="flex-row items-center bg-red-100 px-1.5 py-0.5 rounded gap-0.5">
            <Crown size={10} color="#dc2626" />
            <Text className="text-[10px] font-bold text-red-600">ADMIN</Text>
          </View>
        )
      case 'MODERATOR':
        return (
          <View className="flex-row items-center bg-blue-100 px-1.5 py-0.5 rounded gap-0.5">
            <Shield size={10} color="#2563eb" />
            <Text className="text-[10px] font-bold text-blue-600">MOD</Text>
          </View>
        )
      case 'PRO':
        return (
          <View className="flex-row items-center bg-amber-100 px-1.5 py-0.5 rounded gap-0.5">
            <Sparkles size={10} color="#d97706" />
            <Text className="text-[10px] font-bold text-amber-600">VIP PRO</Text>
          </View>
        )
      default:
        return (
          <View className="flex-row items-center bg-emerald-100 px-1.5 py-0.5 rounded gap-0.5">
            <Award size={10} color="#059669" />
            <Text className="text-[10px] font-bold text-emerald-700">Học viên</Text>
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
            <Text className="text-xs font-bold text-[#1e293b]">{item.sender_name}</Text>
            {renderBadge(item.sender_badge || item.sender_role)}
          </View>
        )}

        <View className="max-w-[85%]">
          {item.reply_to && (
            <View className="bg-slate-200/80 px-3 py-1.5 rounded-t-xl border-l-4 border-emerald-600 mb-0.5">
              <Text className="text-[11px] font-bold text-slate-700" numberOfLines={1}>
                {item.reply_to.sender_name}
              </Text>
              <Text className="text-[11px] text-slate-500" numberOfLines={1}>
                {item.reply_to.content}
              </Text>
            </View>
          )}

          <TouchableOpacity
            activeOpacity={0.9}
            onLongPress={() => {
              Alert.alert('Thao tác', 'Chọn hành động cho tin nhắn:', [
                { text: 'Trả lời', onPress: () => setReplyTo(item) },
                {
                  text: 'Bày tỏ cảm xúc',
                  onPress: () => setActiveReactionMsgId(isReactionActive ? null : item._id),
                },
                ...(isMe
                  ? [
                      {
                        text: 'Xóa tin nhắn',
                        style: 'destructive' as const,
                        onPress: () => deleteMessage(item._id),
                      },
                    ]
                  : []),
                { text: 'Hủy', style: 'cancel' },
              ])
            }}
            className={`p-3 rounded-2xl ${
              isMe ? 'bg-[#059669] rounded-tr-none' : 'bg-white rounded-tl-none border border-slate-200'
            }`}
          >
            {item.is_deleted ? (
              <Text className={`text-[13px] italic ${isMe ? 'text-emerald-100' : 'text-slate-400'}`}>
                Tin nhắn đã bị gỡ bỏ
              </Text>
            ) : (
              <Text className={`text-[14px] leading-5 ${isMe ? 'text-white' : 'text-[#0f172a]'}`}>
                {item.content}
              </Text>
            )}

            <View className={`flex-row items-center gap-1 mt-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
              <Text className={`text-[10px] ${isMe ? 'text-emerald-100' : 'text-slate-400'}`}>
                {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
              {item.is_pinned && <Pin size={10} color={isMe ? '#ffffff' : '#f59e0b'} />}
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
                      userReacted ? 'bg-emerald-50 border-emerald-400' : 'bg-white border-slate-200'
                    }`}
                  >
                    <Text className="text-xs">{r.emoji}</Text>
                    <Text className="text-[11px] font-bold text-slate-700 ml-1">{r.count}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          )}

          {isReactionActive && (
            <View className="flex-row items-center bg-white rounded-full p-1.5 shadow-md border border-slate-200 gap-1.5 mt-1 self-start">
              {QUICK_EMOJIS.map((emoji) => (
                <TouchableOpacity
                  key={emoji}
                  className="w-7 h-7 rounded-full items-center justify-center bg-slate-50"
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
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      <View className="flex-row items-center px-4 py-3 bg-white border-b border-slate-200 justify-between">
        <View className="flex-row items-center gap-2">
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-10 h-10 rounded-full items-center justify-center"
            activeOpacity={0.7}
          >
            <ArrowLeft size={22} color={theme.colors.textPrimary} />
          </TouchableOpacity>
          <View>
            <Text className="text-base font-bold text-[#0f172a]">{room?.title || 'Phòng học cộng đồng'}</Text>
            <View className="flex-row items-center gap-1.5 mt-0.5">
              <View className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-amber-400'}`} />
              <Text className="text-xs text-slate-500">
                {isConnected ? `${onlineCount} người trực tuyến` : 'Đang kết nối...'}
              </Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          onPress={refreshData}
          className="w-9 h-9 rounded-full bg-slate-100 items-center justify-center"
          activeOpacity={0.7}
        >
          <RefreshCw size={16} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {pinnedMessages.length > 0 && (
        <View className="bg-amber-50 px-4 py-2 border-b border-amber-200 flex-row items-center gap-2">
          <Pin size={14} color="#d97706" />
          <View className="flex-1">
            <Text className="text-xs font-bold text-amber-900" numberOfLines={1}>
              Ghim: {pinnedMessages[0]?.sender_name}
            </Text>
            <Text className="text-xs text-amber-800" numberOfLines={1}>
              {pinnedMessages[0]?.content}
            </Text>
          </View>
        </View>
      )}

      {errorBanner && (
        <View className="bg-red-50 px-4 py-2 border-b border-red-200">
          <Text className="text-xs font-semibold text-red-700">{errorBanner}</Text>
        </View>
      )}

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm text-slate-500">Đang tải tin nhắn phòng chat...</Text>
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
                <Smile size={48} color={theme.colors.textTertiary} />
                <Text className="text-base font-bold text-slate-800 mt-3">Chào mừng bạn đến với cộng đồng!</Text>
                <Text className="text-xs text-slate-500 text-center mt-1 px-8">
                  Hãy gửi lời chào đầu tiên để làm quen với các bạn cùng ôn thi TOEIC.
                </Text>
              </View>
            }
          />

          {typingUsers.length > 0 && (
            <View className="px-4 py-1">
              <Text className="text-[11px] italic text-slate-500">
                {typingUsers.join(', ')} đang soạn tin...
              </Text>
            </View>
          )}

          {replyTo && (
            <View className="flex-row items-center justify-between px-4 py-2 bg-slate-100 border-t border-slate-200">
              <View className="flex-row items-center gap-2 flex-1">
                <Reply size={14} color="#059669" />
                <Text className="text-xs text-slate-700 flex-1" numberOfLines={1}>
                  Trả lời <Text className="font-bold">{replyTo.sender_name}</Text>: {replyTo.content}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setReplyTo(null)} className="p-1">
                <X size={16} color={theme.colors.textTertiary} />
              </TouchableOpacity>
            </View>
          )}

          <View className="flex-row items-center px-4 py-3 bg-white border-t border-slate-200 gap-2">
            <TextInput
              className="flex-1 bg-slate-100 border border-slate-200 rounded-2xl px-4 py-2.5 text-sm text-slate-900"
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
              className={`w-11 h-11 rounded-full items-center justify-center ${
                inputText.trim() ? 'bg-[#059669]' : 'bg-slate-200'
              }`}
              activeOpacity={0.8}
            >
              <Send size={18} color={inputText.trim() ? '#ffffff' : '#94a3b8'} />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  )
}
