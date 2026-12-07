// Thanh nhập tin nhắn, chọn ảnh và hiển thị trạng thái trả lời / khóa chat cho phòng chat cộng đồng di động
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useTranslation } from 'react-i18next'
import { ArrowUp, CornerUpLeft, ImagePlus, Lock, ShieldAlert, X } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import type { ChatMessage, EligibilityResponse } from '@/features/community/types/community.types'

export interface CommunityChatComposerProps {
  inputText: string
  replyTo: ChatMessage | null
  typingUsers: string[]
  isUploadingImages: boolean
  isKeyboardVisible: boolean
  bottomInset: number
  isAuthenticated?: boolean
  eligibility?: EligibilityResponse | null
  isRoomLocked?: boolean
  isPrivileged?: boolean
  onChangeText: (text: string) => void
  onFocus: () => void
  onSend: () => void
  onOpenImagePicker: () => void
  onClearReply: () => void
}

export function CommunityChatComposer({
  inputText,
  replyTo,
  typingUsers,
  isUploadingImages,
  isKeyboardVisible,
  bottomInset,
  isAuthenticated = true,
  eligibility,
  isRoomLocked = false,
  isPrivileged = false,
  onChangeText,
  onFocus,
  onSend,
  onOpenImagePicker,
  onClearReply,
}: CommunityChatComposerProps) {
  const { t } = useTranslation()
  const { colors } = useTheme()

  const mutedUntil = eligibility?.muted_until || eligibility?.member?.muted_until
  const isMuted = Boolean(mutedUntil && new Date(mutedUntil).getTime() > Date.now())
  const isBanned = eligibility?.status === 'BANNED' || eligibility?.member?.is_banned
  const isKicked = eligibility?.status === 'KICKED'
  const isLockedForMe = Boolean(isRoomLocked && !isPrivileged)

  let lockMessage: string | null = null
  if (!isAuthenticated) {
    lockMessage = t('communityExtra.loginToChat', {
      defaultValue: 'Vui lòng đăng nhập để tham gia trò chuyện cùng cộng đồng.',
    })
  } else if (isBanned) {
    lockMessage = t('communityExtra.bannedNotice', {
      reason: eligibility?.banned_reason || t('communityExtra.communityViolation'),
    })
  } else if (isKicked) {
    lockMessage = t('communityExtra.kickedCooldown')
  } else if (isMuted && mutedUntil) {
    lockMessage = t('communityExtra.mutedNotice', {
      time: new Date(mutedUntil).toLocaleTimeString(),
    })
  } else if (isLockedForMe) {
    lockMessage = t('communityExtra.roomLockedNotice', {
      defaultValue: 'Phòng chat hiện đang tạm khóa bởi quản trị viên.',
    })
  }

  const isDisabled = Boolean(lockMessage)
  const canSend = !isDisabled && Boolean(inputText.trim()) && !isUploadingImages

  return (
    <View>
      {typingUsers.length > 0 && !isDisabled && (
        <View className="px-4 pb-1.5 flex-row items-center gap-1.5">
          <View className="bg-surface px-3 py-1 rounded-full border border-border flex-row items-center gap-1.5 shadow-2xs">
            <View className="w-1.5 h-1.5 rounded-full bg-primary" />
            <Text className="text-[11px] text-textSecondary font-semibold">
              {t('communityExtra.typingStatus', { users: typingUsers.join(', ') })}
            </Text>
          </View>
        </View>
      )}

      <View
        className="bg-surface border-t border-border px-3.5 pt-2.5"
        style={{
          paddingBottom: isKeyboardVisible ? 10 : Math.max(bottomInset, 10),
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.05,
          shadowRadius: 8,
          elevation: 6,
        }}
      >
        {isDisabled ? (
          <View className="flex-row items-center gap-2.5 px-3.5 py-3 rounded-2xl bg-errorSoft/70 border border-error/25">
            {isLockedForMe ? (
              <Lock size={16} color={colors.error} />
            ) : (
              <ShieldAlert size={16} color={colors.error} />
            )}
            <Text className="flex-1 text-xs font-semibold text-error leading-4">
              {lockMessage}
            </Text>
          </View>
        ) : (
          <>
            {replyTo && (
              <View className="flex-row items-center justify-between px-3 py-2 mb-2 rounded-2xl bg-primarySoft border border-primary/25">
                <View className="flex-row items-center gap-2 flex-1 mr-2">
                  <View className="w-6 h-6 rounded-lg bg-primary/15 items-center justify-center">
                    <CornerUpLeft size={13} color={colors.primary} strokeWidth={2.2} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-[11px] font-extrabold text-primary" numberOfLines={1}>
                      {t('communityExtra.replyingToUser')} {replyTo.sender_name}
                    </Text>
                    <Text className="text-xs text-textSecondary" numberOfLines={1}>
                      {replyTo.content}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={onClearReply}
                  className="w-7 h-7 rounded-full bg-surface items-center justify-center border border-border"
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                >
                  <X size={14} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            )}

            {isUploadingImages && (
              <View className="flex-row items-center px-3 py-2 mb-2 rounded-2xl bg-primarySoft border border-primary/25 gap-2">
                <ActivityIndicator size="small" color={colors.primary} />
                <Text className="text-xs text-primary font-bold">
                  {t('communityExtra.uploadingImageServer')}
                </Text>
              </View>
            )}

            <View className="flex-row items-end gap-2">
              <TouchableOpacity
                onPress={onOpenImagePicker}
                disabled={isUploadingImages}
                className="w-10 h-10 rounded-full items-center justify-center bg-primarySoft border border-primary/20 mb-0.5"
                activeOpacity={0.75}
                accessibilityLabel={t('communityExtra.chooseImageA11y')}
              >
                <ImagePlus size={19} color={colors.primary} strokeWidth={2} />
              </TouchableOpacity>

              <View className="flex-1 bg-surfaceSubtle border border-border rounded-[22px] px-4 py-1.5 min-h-[42px] justify-center">
                <TextInput
                  style={{
                    fontSize: 15,
                    lineHeight: 20,
                    color: colors.textPrimary,
                    maxHeight: 112,
                    paddingVertical: 4,
                  }}
                  placeholder={t('communityExtra.typeMessagePlaceholder')}
                  placeholderTextColor={colors.textDisabled}
                  value={inputText}
                  onChangeText={onChangeText}
                  onFocus={onFocus}
                  multiline
                  maxLength={1000}
                />
              </View>

              <TouchableOpacity
                onPress={onSend}
                disabled={!canSend}
                className="w-10 h-10 rounded-full items-center justify-center mb-0.5"
                style={{
                  backgroundColor: canSend ? colors.primary : colors.surfaceHover,
                  shadowColor: canSend ? colors.primary : 'transparent',
                  shadowOffset: { width: 0, height: 3 },
                  shadowOpacity: canSend ? 0.28 : 0,
                  shadowRadius: 6,
                  elevation: canSend ? 3 : 0,
                }}
                activeOpacity={0.82}
              >
                <ArrowUp
                  size={20}
                  color={canSend ? '#ffffff' : colors.textDisabled}
                  strokeWidth={2.5}
                />
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
    </View>
  )
}
