// Màn hình phòng chat cộng đồng học tập trực tuyến thời gian thực trên ứng dụng di động
import { useState, useRef, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  type GestureResponderEvent,
} from 'react-native'
import { Image as ExpoImage } from 'expo-image'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Send,
  Pin,
  RefreshCw,
  X,
  Reply,
  Shield,
  Award,
  Crown,
  Sparkles,
  Trash2,
  Image as ImageIcon,
  Users,
  ThumbsUp,
  Quote,
  Smile,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useCommunityChat } from '@/features/community/hooks/use.community.chat'
import { communityService } from '@/features/community/services/community.service'
import type { ChatMessage } from '@/features/community/types/community.types'
import { showToast, showConfirm } from '@/components/ui/feedback/feedback.service'
import { resolveMediaUrl } from '@/lib/media.utils'
import {
  ZaloImagePickerModal,
  type SelectedPhoto,
} from '@/features/community/components/zalo.image.picker.modal'
import { CommunityImageGrid } from '@/features/community/components/community.image.grid'
import { CommunityImageViewerModal } from '@/features/community/components/community.image.viewer.modal'
import { QuickReaction } from '@/features/community/components/quick.reaction.bar'

const AVATAR_COLORS = [
  'bg-emerald-500',
  'bg-blue-500',
  'bg-indigo-500',
  'bg-purple-500',
  'bg-amber-500',
  'bg-rose-500',
  'bg-teal-500',
  'bg-cyan-500',
]

function getAvatarColor(key: string): string {
  let hash = 0
  for (let i = 0; i < key.length; i++) {
    hash = (hash << 5) - hash + key.charCodeAt(i)
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}

function formatMessageDate(dateStr: string, t: (k: string) => string, locale: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear()
  if (isToday) return t('communityExtra.today')

  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear()
  if (isYesterday) return t('communityExtra.yesterday')

  return date.toLocaleDateString(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

interface ActiveReactionState {
  messageId: string
  touchY: number
  align: 'left' | 'right'
  currentReaction?: string
}

export default function CommunityScreen() {
  const { t, i18n } = useTranslation()
  const locale = i18n.language === 'en' ? 'en-US' : 'vi-VN'
  const insets = useSafeAreaInsets()
  const currentUser = useAuthStore((s) => s.user)
  const [inputText, setInputText] = useState('')
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false)
  const [activeReaction, setActiveReaction] = useState<ActiveReactionState | null>(null)

  const [isPickerVisible, setIsPickerVisible] = useState(false)
  const [isUploadingImages, setIsUploadingImages] = useState(false)

  const [viewerImages, setViewerImages] = useState<string[]>([])
  const [viewerIndex, setViewerIndex] = useState(0)
  const [isViewerVisible, setIsViewerVisible] = useState(false)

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
  const invertedMessages = useMemo(() => [...messages].reverse(), [messages])

  const scrollToLatest = (animated = true) => {
    if (invertedMessages.length > 0) {
      flatListRef.current?.scrollToOffset({ offset: 0, animated })
    }
  }

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'

    const showSub = Keyboard.addListener(showEvent, () => {
      setIsKeyboardVisible(true)
      setTimeout(() => {
        flatListRef.current?.scrollToOffset({ offset: 0, animated: true })
      }, 80)
    })
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setIsKeyboardVisible(false)
    })

    return () => {
      showSub.remove()
      hideSub.remove()
    }
  }, [])

  const handleSendText = () => {
    const trimmed = inputText.trim()
    if (!trimmed || isUploadingImages) return

    sendMessage(trimmed, [])
    setInputText('')
    sendTyping(false)
    setTimeout(() => {
      scrollToLatest(true)
    }, 80)
  }

  const handleSendPhotosFromPicker = async (photos: SelectedPhoto[]) => {
    if (photos.length === 0) return
    setIsUploadingImages(true)
    try {
      const uploadPayload = photos.map((photo) => ({
        uri: photo.uri,
        mimeType: photo.mimeType || 'image/jpeg',
      }))

      const uploadedKeys = await communityService.uploadMultipleChatImages(uploadPayload)
      const validKeys = uploadedKeys.filter((key) => Boolean(key))

      if (validKeys.length > 0) {
        sendMessage(inputText.trim(), validKeys)
        setInputText('')
        sendTyping(false)
        setTimeout(() => {
          scrollToLatest(true)
        }, 80)
      } else {
        showToast({
          type: 'error',
          title: t('communityExtra.uploadFailedTitle'),
          message: t('communityExtra.uploadFailedMsg'),
        })
      }
    } catch (err: unknown) {
      showToast({
        type: 'error',
        title: t('communityExtra.uploadErrorTitle'),
        message: err instanceof Error ? err.message : t('communityExtra.uploadErrorMsg'),
      })
    } finally {
      setIsUploadingImages(false)
    }
  }

  const handleTextChange = (text: string) => {
    setInputText(text)
    if (text.length > 0) {
      sendTyping(true)
    } else {
      sendTyping(false)
    }
  }

  const handleOpenImageViewer = (images: string[], index: number) => {
    setViewerImages(images)
    setViewerIndex(index)
    setIsViewerVisible(true)
  }

  const handleDeleteMessage = (messageId: string) => {
    showConfirm({
      title: t('communityExtra.deleteMessageTitle'),
      message: t('communityExtra.deleteMessageConfirm'),
      confirmText: t('common.delete'),
      cancelText: t('common.cancel'),
      variant: 'destructive',
      onConfirm: () => {
        deleteMessage(messageId)
        showToast({
          type: 'info',
          title: t('common.deleted', { defaultValue: 'Deleted' }),
          message: t('communityExtra.deletedMsgNotice'),
        })
      },
    })
  }

  const handleQuickLike = (item: ChatMessage) => {
    const userReaction = item.reactions?.find((r) => r.user_ids?.includes(myUserId || ''))?.emoji
    if (userReaction) {
      reactToMessage(item._id, userReaction, 'remove')
    } else {
      reactToMessage(item._id, '👍', 'add')
    }
  }

  const handleLongPressReaction = (
    item: ChatMessage,
    e: GestureResponderEvent,
    align: 'left' | 'right'
  ) => {
    const userReaction = item.reactions?.find((r) => r.user_ids?.includes(myUserId || ''))?.emoji
    setActiveReaction({
      messageId: item._id,
      touchY: e.nativeEvent.pageY,
      align,
      currentReaction: userReaction,
    })
  }

  const renderBadge = (badge: string) => {
    switch (badge) {
      case 'ADMIN':
        return (
          <View className="flex-row items-center bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/20 gap-1">
            <Crown size={11} color="#f43f5e" />
            <Text className="text-[10px] font-black text-rose-500">ADMIN</Text>
          </View>
        )
      case 'MODERATOR':
        return (
          <View className="flex-row items-center bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20 gap-1">
            <Shield size={11} color="#6366f1" />
            <Text className="text-[10px] font-black text-indigo-500">MOD</Text>
          </View>
        )
      case 'PRO':
        return (
          <View className="flex-row items-center bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20 gap-1">
            <Sparkles size={11} color="#d97706" />
            <Text className="text-[10px] font-black text-amber-600">VIP PRO</Text>
          </View>
        )
      default:
        return (
          <View className="flex-row items-center bg-emerald-500/10 px-1.5 py-0.5 rounded-full border border-emerald-500/20 gap-0.5">
            <Award size={10} color="#059669" />
            <Text className="text-[10px] font-bold text-emerald-600">{t('communityExtra.studentBadge')}</Text>
          </View>
        )
    }
  }

  const renderMessageItem = ({ item, index }: { item: ChatMessage; index: number }) => {
    const isMe = item.sender_id === myUserId
    const olderItem = index < invertedMessages.length - 1 ? invertedMessages[index + 1] : null
    const showDateSeparator =
      !olderItem || formatMessageDate(item.created_at, t, locale) !== formatMessageDate(olderItem.created_at, t, locale)

    const avatarInitial = item.sender_name ? item.sender_name.charAt(0).toUpperCase() : 'U'
    const avatarColor = getAvatarColor(item.sender_id || item.sender_name)

    const hasAttachments = Boolean(item.attachments && item.attachments.length > 0)
    const hasContent = Boolean(item.content && item.content.trim())
    const isImageOnly = hasAttachments && !hasContent

    const userReaction = item.reactions?.find((r) => r.user_ids?.includes(myUserId || ''))?.emoji
    const firstReaction = item.reactions?.[0]?.emoji
    const displayReaction = userReaction || firstReaction
    const canDeleteOthers = currentUser?.role === 'ADMIN'

    return (
      <View className="mb-4">
        {showDateSeparator && (
          <View className="items-center my-3">
            <View className="bg-surfaceSubtle px-3 py-1 rounded-full border border-border/60">
              <Text className="text-[11px] font-semibold text-textTertiary">
                {formatMessageDate(item.created_at, t, locale)}
              </Text>
            </View>
          </View>
        )}

        <View className={`flex-row ${isMe ? 'justify-end items-center gap-1.5' : 'justify-start items-center gap-2'}`}>
          {!isMe && (
            <View className="w-8 h-8 rounded-full overflow-hidden self-end mb-1">
              {item.sender_avatar ? (
                <ExpoImage
                  source={{ uri: resolveMediaUrl(item.sender_avatar) }}
                  style={{ width: '100%', height: '100%' }}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                />
              ) : (
                <View className={`w-full h-full ${avatarColor} items-center justify-center`}>
                  <Text className="text-xs font-black text-white">{avatarInitial}</Text>
                </View>
              )}
            </View>
          )}

          {isMe && !item.is_deleted && (
            <View className="flex-row items-center gap-1.5 mr-1.5 self-center">
              <TouchableOpacity
                onPress={() => setReplyTo(item)}
                className="w-7 h-7 rounded-full bg-white items-center justify-center border border-slate-200/90 shadow-xs active:bg-slate-100"
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                accessibilityLabel={t('communityExtra.replyA11y')}
              >
                <Quote size={12} color="#475569" fill="#475569" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleDeleteMessage(item._id)}
                className="w-7 h-7 rounded-full bg-white items-center justify-center border border-slate-200/90 shadow-xs active:bg-rose-50"
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                accessibilityLabel={t('communityExtra.deleteA11y')}
              >
                <Trash2 size={13} color="#e11d48" />
              </TouchableOpacity>
            </View>
          )}

          <View className={`max-w-[76%] ${isMe ? 'items-end' : 'items-start'}`}>
            {!isMe && (
              <View className="flex-row items-center gap-1.5 mb-1 ml-1">
                <Text className="text-xs font-bold text-textPrimary tracking-tight">
                  {item.sender_name}
                </Text>
                {renderBadge(item.sender_badge || item.sender_role)}
              </View>
            )}

            {item.reply_to && (
              <View
                className={`px-3 py-1.5 rounded-t-xl mb-0.5 border-l-4 ${
                  isMe
                    ? 'bg-primary/20 border-white self-end'
                    : 'bg-surfaceSubtle border-primary self-start'
                }`}
              >
                <Text
                  className={`text-[11px] font-bold ${isMe ? 'text-white' : 'text-textPrimary'}`}
                  numberOfLines={1}
                >
                  {item.reply_to.sender_name}
                </Text>
                <Text
                  className={`text-[11px] ${isMe ? 'text-white/80' : 'text-textSecondary'}`}
                  numberOfLines={1}
                >
                  {item.reply_to.content}
                </Text>
              </View>
            )}

            <View className="relative z-10">
              {item.is_deleted ? (
                <View className="p-3 bg-surfaceSubtle rounded-2xl border border-border/80">
                  <Text className="text-xs italic text-textDisabled">{t('communityExtra.messageRemoved')}</Text>
                </View>
              ) : isImageOnly ? (
                <View className="relative overflow-hidden rounded-2xl shadow-xs">
                  <CommunityImageGrid
                    attachments={item.attachments || []}
                    onPressImage={(imgIdx) => handleOpenImageViewer(item.attachments || [], imgIdx)}
                    onLongPress={(e) => handleLongPressReaction(item, e, isMe ? 'right' : 'left')}
                  />
                  <View className="absolute bottom-2 right-2 bg-black/60 px-2 py-0.5 rounded-full flex-row items-center gap-1">
                    <Text className="text-[10px] text-white font-medium">
                      {new Date(item.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                    {item.is_pinned && <Pin size={9} color="#fbbf24" />}
                  </View>
                </View>
              ) : hasAttachments && hasContent ? (
                <TouchableOpacity
                  activeOpacity={0.92}
                  delayLongPress={280}
                  onLongPress={(e) => handleLongPressReaction(item, e, isMe ? 'right' : 'left')}
                  onPress={() => {
                    if (activeReaction) setActiveReaction(null)
                  }}
                  className={`overflow-hidden rounded-3xl shadow-xs ${
                    isMe
                      ? 'bg-primary rounded-br-sm'
                      : 'bg-surface rounded-bl-sm border border-border/80'
                  }`}
                >
                  <View className="p-3.5 pb-2">
                    <Text
                      className={`text-[15px] leading-relaxed ${
                        isMe ? 'text-white font-normal' : 'text-textPrimary font-normal'
                      }`}
                    >
                      {item.content}
                    </Text>
                  </View>

                  <View className="px-2 pb-2">
                    <CommunityImageGrid
                      attachments={item.attachments || []}
                      onPressImage={(imgIdx) => handleOpenImageViewer(item.attachments || [], imgIdx)}
                      onLongPress={(e) => handleLongPressReaction(item, e, isMe ? 'right' : 'left')}
                    />
                  </View>

                  <View
                    className={`flex-row items-center gap-1 px-3.5 pb-2 ${
                      isMe ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <Text className={`text-[10px] ${isMe ? 'text-white/75' : 'text-textDisabled'}`}>
                      {new Date(item.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                    {item.is_pinned && (
                      <Pin size={10} color={isMe ? theme.colors.white : theme.colors.warning} />
                    )}
                  </View>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.92}
                  delayLongPress={280}
                  onLongPress={(e) => handleLongPressReaction(item, e, isMe ? 'right' : 'left')}
                  onPress={() => {
                    if (activeReaction) setActiveReaction(null)
                  }}
                  className={`p-3.5 shadow-xs ${
                    isMe
                      ? 'bg-primary rounded-3xl rounded-br-sm'
                      : 'bg-surface rounded-3xl rounded-bl-sm border border-border/80'
                  }`}
                >
                  <Text
                    className={`text-[15px] leading-relaxed ${
                      isMe ? 'text-white font-normal' : 'text-textPrimary font-normal'
                    }`}
                  >
                    {item.content}
                  </Text>

                  <View
                    className={`flex-row items-center gap-1 mt-1.5 ${
                      isMe ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <Text className={`text-[10px] ${isMe ? 'text-white/75' : 'text-textDisabled'}`}>
                      {new Date(item.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                    {item.is_pinned && (
                      <Pin size={10} color={isMe ? theme.colors.white : theme.colors.warning} />
                    )}
                  </View>
                </TouchableOpacity>
              )}

              {!item.is_deleted && (
                <TouchableOpacity
                  onPress={() => handleQuickLike(item)}
                  onLongPress={(e) => handleLongPressReaction(item, e, isMe ? 'right' : 'left')}
                  delayLongPress={280}
                  activeOpacity={0.75}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  className={`absolute -bottom-2.5 right-2 rounded-full px-2 py-0.5 border shadow-xs flex-row items-center gap-1 z-20 min-h-6 justify-center active:scale-105 ${
                    userReaction
                      ? 'bg-emerald-50 border-emerald-300'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  {displayReaction ? (
                    <Text style={{ fontSize: 13, lineHeight: 18, includeFontPadding: false }}>
                      {displayReaction}
                    </Text>
                  ) : (
                    <ThumbsUp size={11} color="#64748b" />
                  )}
                  {item.reactions && item.reactions.length > 0 && (
                    <Text className={`text-[10px] font-bold leading-none ${userReaction ? 'text-emerald-700' : 'text-slate-700'}`}>
                      {item.reactions.reduce((sum, r) => sum + r.count, 0)}
                    </Text>
                  )}
                </TouchableOpacity>
              )}
            </View>
          </View>

          {!isMe && !item.is_deleted && (
            <View className="flex-row items-center gap-1.5 ml-1.5 self-center">
              <TouchableOpacity
                onPress={() => setReplyTo(item)}
                className="w-7 h-7 rounded-full bg-white items-center justify-center border border-slate-200/90 shadow-xs active:bg-slate-100"
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                accessibilityLabel={t('communityExtra.replyA11y')}
              >
                <Quote size={12} color="#475569" fill="#475569" />
              </TouchableOpacity>

              {canDeleteOthers && (
                <TouchableOpacity
                  onPress={() => handleDeleteMessage(item._id)}
                  className="w-7 h-7 rounded-full bg-white items-center justify-center border border-slate-200/90 shadow-xs active:bg-rose-50"
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  accessibilityLabel={t('communityExtra.deleteA11y')}
                >
                  <Trash2 size={13} color="#e11d48" />
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </View>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-3 bg-surface border-b border-border/80 justify-between shadow-xs">
        <View className="flex-row items-center gap-3">
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-9 h-9 rounded-full items-center justify-center bg-surfaceSubtle border border-border/80"
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <ArrowLeft size={18} color={theme.colors.textPrimary} />
          </TouchableOpacity>

          <View className="relative">
            <View className="w-10 h-10 rounded-full bg-primary/10 items-center justify-center border border-primary/20">
              <Users size={20} color={theme.colors.primary} />
            </View>
            {isConnected && (
              <View className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-surface" />
            )}
          </View>

          <View>
            <Text className="text-base font-bold text-textPrimary tracking-tight" numberOfLines={1}>
              {room?.title || t('communityExtra.defaultCommunityRoom')}
            </Text>
            <View className="flex-row items-center gap-1.5 mt-0.5">
              <View
                className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <Text className="text-xs text-textSecondary font-medium">
                {isConnected ? t('communityExtra.onlineStudents', { count: onlineCount }) : t('communityExtra.reconnecting')}
              </Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          onPress={refreshData}
          className="w-9 h-9 rounded-full bg-surfaceSubtle border border-border/80 items-center justify-center"
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <RefreshCw size={15} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {pinnedMessages.length > 0 && (
        <View className="bg-amber-500/10 px-4 py-2 border-b border-amber-500/20 flex-row items-center gap-2.5">
          <Pin size={15} color="#d97706" />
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
        <View className="bg-rose-500/10 px-4 py-2 border-b border-rose-500/20">
          <Text className="text-xs font-semibold text-rose-600">{errorBanner}</Text>
        </View>
      )}

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm font-medium text-textSecondary">
            {t('communityExtra.loadingCommunityChat')}
          </Text>
        </View>
      ) : (
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {invertedMessages.length === 0 ? (
            <View className="flex-1 items-center justify-center py-20">
              <View className="w-16 h-16 rounded-full bg-emerald-500/10 items-center justify-center mb-3 border border-emerald-500/20">
                <Smile size={32} color={theme.colors.primary} />
              </View>
              <Text className="text-base font-bold text-textPrimary">
                {t('communityExtra.welcomeCommunity')}
              </Text>
              <Text className="text-xs text-textSecondary text-center mt-1 px-8 leading-relaxed">
                {t('communityExtra.welcomeCommunityDesc')}
              </Text>
            </View>
          ) : (
            <FlatList
              ref={flatListRef}
              data={invertedMessages}
              inverted
              keyExtractor={(item) => item._id}
              renderItem={renderMessageItem}
              contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 18, paddingBottom: 16 }}
              onEndReached={loadMoreMessages}
              onEndReachedThreshold={0.2}
              keyboardShouldPersistTaps="handled"
              onScrollBeginDrag={() => {
                if (activeReaction) setActiveReaction(null)
              }}
              ListFooterComponent={
                isLoadingMore ? (
                  <View className="py-2 items-center">
                    <ActivityIndicator size="small" color={theme.colors.primary} />
                  </View>
                ) : undefined
              }
            />
          )}

          {typingUsers.length > 0 && (
            <View className="px-4 py-1">
              <Text className="text-[11px] italic text-textSecondary font-medium">
                {t('communityExtra.typingStatus', { users: typingUsers.join(', ') })}
              </Text>
            </View>
          )}

          {replyTo && (
            <View className="flex-row items-center justify-between px-4 py-2 bg-surfaceSubtle border-t border-border/80">
              <View className="flex-row items-center gap-2 flex-1">
                <Reply size={14} color={theme.colors.primary} />
                <Text className="text-xs text-textPrimary flex-1" numberOfLines={1}>
                  {t('communityExtra.replyingToUser')} <Text className="font-bold">{replyTo.sender_name}</Text>: {replyTo.content}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setReplyTo(null)} className="p-1">
                <X size={16} color={theme.colors.textDisabled} />
              </TouchableOpacity>
            </View>
          )}

          {isUploadingImages && (
            <View className="flex-row items-center px-4 py-2 bg-surfaceSubtle border-t border-border/80 gap-2">
              <ActivityIndicator size="small" color={theme.colors.primary} />
              <Text className="text-xs text-primary font-bold">{t('communityExtra.uploadingImageServer')}</Text>
            </View>
          )}

          <View
            className="flex-row items-center px-3.5 py-2.5 bg-surface border-t border-border/80 gap-2.5"
            style={{ paddingBottom: isKeyboardVisible ? 8 : Math.max(insets.bottom, 8) }}
          >
            <TouchableOpacity
              onPress={() => setIsPickerVisible(true)}
              disabled={isUploadingImages}
              className="w-10 h-10 rounded-full items-center justify-center bg-surfaceSubtle border border-border/80 active:opacity-70"
              activeOpacity={0.7}
              accessibilityLabel={t("communityExtra.chooseImageA11y")}
            >
              <ImageIcon size={20} color={theme.colors.primary} />
            </TouchableOpacity>

            <TextInput
              className="flex-1 bg-surfaceSubtle border border-border/80 rounded-2xl px-4 py-2.5 text-[15px] text-textPrimary max-h-28"
              placeholder={t('communityExtra.typeMessagePlaceholder')}
              placeholderTextColor={theme.colors.textDisabled}
              value={inputText}
              onChangeText={handleTextChange}
              onFocus={() => {
                setTimeout(() => {
                  scrollToLatest(true)
                }, 80)
              }}
              multiline
              maxLength={1000}
            />

            <TouchableOpacity
              onPress={handleSendText}
              disabled={!inputText.trim() || isUploadingImages}
              className={`w-10 h-10 rounded-full items-center justify-center shadow-xs ${
                inputText.trim() && !isUploadingImages ? 'bg-primary' : 'bg-primary/25'
              }`}
              activeOpacity={0.8}
            >
              <Send size={18} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}

      <ZaloImagePickerModal
        visible={isPickerVisible}
        onClose={() => setIsPickerVisible(false)}
        onSend={handleSendPhotosFromPicker}
        maxSelection={4}
        isUploading={isUploadingImages}
      />

      <CommunityImageViewerModal
        visible={isViewerVisible}
        images={viewerImages}
        initialIndex={viewerIndex}
        onClose={() => setIsViewerVisible(false)}
      />

      <Modal
        visible={Boolean(activeReaction)}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={() => setActiveReaction(null)}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setActiveReaction(null)}
          className="bg-black/15"
        >
          {activeReaction && (
            <View
              style={{
                position: 'absolute',
                top: Math.max(
                  insets.top + 12,
                  activeReaction.touchY > insets.top + 90
                    ? activeReaction.touchY - 60
                    : activeReaction.touchY + 36
                ),
                [activeReaction.align === 'right' ? 'right' : 'left']: 16,
              }}
              onStartShouldSetResponder={() => true}
              onTouchEnd={(e) => e.stopPropagation()}
            >
              <QuickReaction
                visible={true}
                isFloatingOverlay={true}
                align={activeReaction.align}
                currentReaction={activeReaction.currentReaction}
                onSelect={(emoji, action) => {
                  reactToMessage(activeReaction.messageId, emoji, action)
                  setActiveReaction(null)
                }}
              />
            </View>
          )}
        </Pressable>
      </Modal>
    </SafeAreaView>
  )
}
