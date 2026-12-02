// Màn hình phòng chat cộng đồng học tập trực tuyến thời gian thực với giao diện hiện đại trên di động
import { useState, useRef, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  type GestureResponderEvent,
  type KeyboardEvent,
} from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { MessagesSquare } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useCommunityChat } from '@/features/community/hooks/use.community.chat'
import { communityService } from '@/features/community/services/community.service'
import type { ChatMessage } from '@/features/community/types/community.types'
import { showToast, showConfirm } from '@/components/ui/feedback/feedback.service'
import {
  ZaloImagePickerModal,
  type SelectedPhoto,
} from '@/features/community/components/zalo.image.picker.modal'
import { CommunityImageViewerModal } from '@/features/community/components/community.image.viewer.modal'
import { QuickReaction } from '@/features/community/components/quick.reaction.bar'
import { CommunityChatHeader } from '@/features/community/components/community.chat.header'
import { CommunityChatComposer } from '@/features/community/components/community.chat.composer'
import { CommunityMessageItem } from '@/features/community/components/community.message.item'

const GROUP_WINDOW_MS = 5 * 60 * 1000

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

function isSameSenderGroup(a: ChatMessage | null, b: ChatMessage | null): boolean {
  if (!a || !b) return false
  if (a.is_deleted || b.is_deleted) return false
  if (a.sender_id !== b.sender_id) return false
  const diff = Math.abs(new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
  return diff <= GROUP_WINDOW_MS
}

interface ActiveReactionState {
  messageId: string
  touchY: number
  align: 'left' | 'right'
  currentReaction?: string
}

export default function CommunityScreen() {
  const { t, i18n } = useTranslation()
  const { colors, isDark } = useTheme()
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
  const isKeyboardVisibleRef = useRef(false)
  const iosKeyboardHeight = useSharedValue(0)

  const iosKeyboardAnimatedStyle = useAnimatedStyle(() => ({
    paddingBottom: iosKeyboardHeight.value,
  }))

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
  const canDeleteOthers = currentUser?.role === 'ADMIN'
  const invertedMessages = useMemo(() => [...messages].reverse(), [messages])

  const scrollToLatest = (animated = true) => {
    if (invertedMessages.length > 0) {
      flatListRef.current?.scrollToOffset({ offset: 0, animated })
    }
  }

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'

    const handleShow = (event: KeyboardEvent) => {
      isKeyboardVisibleRef.current = true
      setIsKeyboardVisible(true)
      if (Platform.OS === 'ios') {
        const nextHeight = Math.max(0, event.endCoordinates?.height ?? 0)
        const duration = event.duration && event.duration > 0 ? event.duration : 240
        iosKeyboardHeight.value = withTiming(nextHeight, {
          duration,
          easing: Easing.out(Easing.cubic),
        })
      }
      setTimeout(() => {
        flatListRef.current?.scrollToOffset({ offset: 0, animated: true })
      }, 80)
    }

    const handleHide = (event: KeyboardEvent) => {
      isKeyboardVisibleRef.current = false
      setIsKeyboardVisible(false)
      if (Platform.OS === 'ios') {
        const duration = event.duration && event.duration > 0 ? event.duration : 200
        iosKeyboardHeight.value = withTiming(0, {
          duration,
          easing: Easing.out(Easing.cubic),
        })
      }
    }

    const showSub = Keyboard.addListener(showEvent, handleShow)
    const hideSub = Keyboard.addListener(hideEvent, handleHide)
    const frameSub =
      Platform.OS === 'ios'
        ? Keyboard.addListener('keyboardWillChangeFrame', (event: KeyboardEvent) => {
            const nextHeight = Math.max(0, event.endCoordinates?.height ?? 0)
            if (nextHeight > 0 && isKeyboardVisibleRef.current) {
              const duration = event.duration && event.duration > 0 ? event.duration : 180
              iosKeyboardHeight.value = withTiming(nextHeight, {
                duration,
                easing: Easing.out(Easing.cubic),
              })
            }
          })
        : null

    return () => {
      showSub.remove()
      hideSub.remove()
      frameSub?.remove()
    }
  }, [iosKeyboardHeight])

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
    sendTyping(text.length > 0)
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

  const handleOpenReactionPicker = (
    item: ChatMessage,
    e: GestureResponderEvent,
    align: 'left' | 'right',
  ) => {
    const userReaction = item.reactions?.find((r) => r.user_ids?.includes(myUserId || ''))?.emoji
    setActiveReaction({
      messageId: item._id,
      touchY: e.nativeEvent.pageY,
      align,
      currentReaction: userReaction,
    })
  }

  const renderMessageItem = ({ item, index }: { item: ChatMessage; index: number }) => {
    const olderItem = index < invertedMessages.length - 1 ? invertedMessages[index + 1] : null
    const newerItem = index > 0 ? invertedMessages[index - 1] : null

    const currentDay = formatMessageDate(item.created_at, t, locale)
    const olderDay = olderItem ? formatMessageDate(olderItem.created_at, t, locale) : null
    const newerDay = newerItem ? formatMessageDate(newerItem.created_at, t, locale) : null

    const dateLabel = !olderItem || currentDay !== olderDay ? currentDay : null
    const showSenderHeader = Boolean(dateLabel) || !isSameSenderGroup(item, olderItem)
    const isGroupedBelow = Boolean(
      newerItem && currentDay === newerDay && isSameSenderGroup(item, newerItem),
    )

    return (
      <CommunityMessageItem
        item={item}
        isMe={item.sender_id === myUserId}
        myUserId={myUserId}
        canDeleteOthers={canDeleteOthers}
        dateLabel={dateLabel}
        showSenderHeader={showSenderHeader}
        showAvatar={!isGroupedBelow}
        isGroupedBelow={isGroupedBelow}
        onReply={setReplyTo}
        onDelete={handleDeleteMessage}
        onQuickLike={handleQuickLike}
        onOpenReactionPicker={handleOpenReactionPicker}
        onOpenImageViewer={handleOpenImageViewer}
        onPressBubble={() => {
          if (activeReaction) setActiveReaction(null)
        }}
      />
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      <CommunityChatHeader
        room={room}
        isConnected={isConnected}
        onlineCount={onlineCount}
        pinnedMessages={pinnedMessages}
        errorBanner={errorBanner}
        onBack={() => router.back()}
        onRefresh={refreshData}
      />

      <Animated.View
        style={[
          { flex: 1, backgroundColor: isDark ? colors.background : '#F3F5FA' },
          Platform.OS === 'ios' ? iosKeyboardAnimatedStyle : undefined,
        ]}
      >
        {isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color={colors.primary} />
            <Text className="mt-3 text-xs font-semibold text-textSecondary">
              {t('communityExtra.loadingCommunityChat')}
            </Text>
          </View>
        ) : (
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'android' ? 'height' : undefined}
          >
            {invertedMessages.length === 0 ? (
              <View className="flex-1 items-center justify-center px-8 py-20">
                <View className="w-16 h-16 rounded-3xl bg-primarySoft items-center justify-center mb-3.5 border border-primary/20">
                  <MessagesSquare size={28} color={colors.primary} strokeWidth={2} />
                </View>
                <Text className="text-base font-black text-textPrimary text-center">
                  {t('communityExtra.welcomeCommunity')}
                </Text>
                <Text className="text-xs text-textSecondary text-center mt-1.5 leading-5">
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
                contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 14, paddingBottom: 16 }}
                onEndReached={loadMoreMessages}
                onEndReachedThreshold={0.2}
                keyboardShouldPersistTaps="handled"
                onScrollBeginDrag={() => {
                  if (activeReaction) setActiveReaction(null)
                }}
                ListFooterComponent={
                  isLoadingMore ? (
                    <View className="py-3 items-center">
                      <ActivityIndicator size="small" color={theme.colors.primary} />
                    </View>
                  ) : undefined
                }
              />
            )}

            <CommunityChatComposer
              inputText={inputText}
              replyTo={replyTo}
              typingUsers={typingUsers}
              isUploadingImages={isUploadingImages}
              isKeyboardVisible={isKeyboardVisible}
              bottomInset={insets.bottom}
              onChangeText={handleTextChange}
              onFocus={() => {
                setTimeout(() => {
                  scrollToLatest(true)
                }, 80)
              }}
              onSend={handleSendText}
              onOpenImagePicker={() => setIsPickerVisible(true)}
              onClearReply={() => setReplyTo(null)}
            />
          </KeyboardAvoidingView>
        )}
      </Animated.View>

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
                  activeReaction.touchY > insets.top + 96
                    ? activeReaction.touchY - 64
                    : activeReaction.touchY + 36,
                ),
                [activeReaction.align === 'right' ? 'right' : 'left']: 14,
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
