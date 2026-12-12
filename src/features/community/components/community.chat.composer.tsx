// Thanh nhập tin nhắn, chọn ảnh và hiển thị trạng thái trả lời / khóa chat cho phòng chat cộng đồng di động
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { CornerUpLeft, ImagePlus, Lock, SendHorizontal, ShieldAlert, X } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import type { ChatMessage, EligibilityResponse } from '@/features/community/types/community.types'
import { GradientFill } from '@/components/ui/gradient.fill'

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
  const { colors, isDark } = useTheme()
  const [isFocused, setIsFocused] = useState(false)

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
            <View className="flex-row items-center gap-[3px]">
              <View className="w-1.5 h-1.5 rounded-full bg-primary" />
              <View className="w-1.5 h-1.5 rounded-full bg-primary/70" />
              <View className="w-1.5 h-1.5 rounded-full bg-primary/40" />
            </View>
            <Text className="text-[11px] text-textSecondary font-semibold">
              {t('communityExtra.typingStatus', { users: typingUsers.join(', ') })}
            </Text>
          </View>
        </View>
      )}

      <View
        className="bg-surface px-3 pt-2.5"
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
              <View
                className="flex-1 flex-row items-end rounded-[24px] pl-1.5 pr-3"
                style={{
                  minHeight: 46,
                  backgroundColor: colors.surfaceSubtle,
                  borderWidth: 1.5,
                  borderColor: isFocused ? colors.primary : 'transparent',
                }}
              >
                <TouchableOpacity
                  onPress={onOpenImagePicker}
                  disabled={isUploadingImages}
                  className="w-9 h-9 rounded-full items-center justify-center mb-[3px]"
                  style={{ backgroundColor: isDark ? 'rgba(99, 102, 241, 0.2)' : '#EEF2FF' }}
                  activeOpacity={0.75}
                  accessibilityLabel={t('communityExtra.chooseImageA11y')}
                >
                  <ImagePlus size={18} color={colors.primary} strokeWidth={2.1} />
                </TouchableOpacity>

                <TextInput
                  style={{
                    flex: 1,
                    fontSize: 15,
                    lineHeight: 20,
                    color: colors.textPrimary,
                    maxHeight: 112,
                    paddingTop: 12,
                    paddingBottom: 12,
                    paddingHorizontal: 10,
                  }}
                  placeholder={t('communityExtra.typeMessagePlaceholder')}
                  placeholderTextColor={colors.textDisabled}
                  value={inputText}
                  onChangeText={onChangeText}
                  onFocus={() => {
                    setIsFocused(true)
                    onFocus()
                  }}
                  onBlur={() => setIsFocused(false)}
                  multiline
                  maxLength={1000}
                />
              </View>

              <TouchableOpacity
                onPress={onSend}
                disabled={!canSend}
                className="w-[46px] h-[46px] rounded-full items-center justify-center overflow-hidden"
                style={{
                  backgroundColor: canSend ? undefined : colors.surfaceSubtle,
                  shadowColor: '#4F46E5',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: canSend ? 0.32 : 0,
                  shadowRadius: 8,
                  elevation: canSend ? 4 : 0,
                }}
                activeOpacity={0.82}
                accessibilityLabel={t('communityExtra.sendA11y', { defaultValue: 'Gửi' })}
              >
                {canSend ? <GradientFill colors={['#4F46E5', '#7C3AED']} /> : null}
                <SendHorizontal
                  size={20}
                  color={canSend ? '#ffffff' : colors.textDisabled}
                  strokeWidth={2.3}
                  style={{ marginLeft: 2 }}
                />
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
    </View>
  )
}
