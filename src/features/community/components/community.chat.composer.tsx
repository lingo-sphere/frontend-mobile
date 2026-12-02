// Thanh nhập tin nhắn, chọn ảnh và hiển thị trạng thái trả lời cho phòng chat cộng đồng di động
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useTranslation } from 'react-i18next'
import { ArrowUp, CornerUpLeft, ImagePlus, X } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { ChatMessage } from '@/features/community/types/community.types'

export interface CommunityChatComposerProps {
  inputText: string
  replyTo: ChatMessage | null
  typingUsers: string[]
  isUploadingImages: boolean
  isKeyboardVisible: boolean
  bottomInset: number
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
  onChangeText,
  onFocus,
  onSend,
  onOpenImagePicker,
  onClearReply,
}: CommunityChatComposerProps) {
  const { t } = useTranslation()
  const canSend = Boolean(inputText.trim()) && !isUploadingImages

  return (
    <View>
      {typingUsers.length > 0 && (
        <View className="px-4 pb-1.5 flex-row items-center gap-1.5">
          <View className="bg-white px-3 py-1 rounded-full border border-slate-200/80 flex-row items-center gap-1.5 shadow-2xs">
            <View className="w-1.5 h-1.5 rounded-full bg-primary" />
            <Text className="text-[11px] text-slate-500 font-semibold">
              {t('communityExtra.typingStatus', { users: typingUsers.join(', ') })}
            </Text>
          </View>
        </View>
      )}

      <View
        className="bg-white border-t border-slate-200/70 px-3.5 pt-2.5"
        style={{
          paddingBottom: isKeyboardVisible ? 10 : Math.max(bottomInset, 10),
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.04,
          shadowRadius: 8,
          elevation: 6,
        }}
      >
        {replyTo && (
          <View className="flex-row items-center justify-between px-3 py-2 mb-2 rounded-2xl bg-indigo-50/80 border border-indigo-200/70">
            <View className="flex-row items-center gap-2 flex-1 mr-2">
              <View className="w-6 h-6 rounded-lg bg-primary/15 items-center justify-center">
                <CornerUpLeft size={13} color={theme.colors.primary} strokeWidth={2.2} />
              </View>
              <View className="flex-1">
                <Text className="text-[11px] font-extrabold text-primary" numberOfLines={1}>
                  {t('communityExtra.replyingToUser')} {replyTo.sender_name}
                </Text>
                <Text className="text-xs text-slate-600" numberOfLines={1}>
                  {replyTo.content}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={onClearReply}
              className="w-7 h-7 rounded-full bg-white items-center justify-center border border-slate-200"
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <X size={14} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>
        )}

        {isUploadingImages && (
          <View className="flex-row items-center px-3 py-2 mb-2 rounded-2xl bg-indigo-50/80 border border-indigo-200/70 gap-2">
            <ActivityIndicator size="small" color={theme.colors.primary} />
            <Text className="text-xs text-primary font-bold">
              {t('communityExtra.uploadingImageServer')}
            </Text>
          </View>
        )}

        <View className="flex-row items-end gap-2">
          <TouchableOpacity
            onPress={onOpenImagePicker}
            disabled={isUploadingImages}
            className="w-10 h-10 rounded-full items-center justify-center bg-indigo-50 border border-indigo-100 active:bg-indigo-100 mb-0.5"
            activeOpacity={0.75}
            accessibilityLabel={t('communityExtra.chooseImageA11y')}
          >
            <ImagePlus size={19} color={theme.colors.primary} strokeWidth={2} />
          </TouchableOpacity>

          <View className="flex-1 bg-slate-100/90 border border-slate-200/80 rounded-[22px] px-4 py-1.5 min-h-[42px] justify-center">
            <TextInput
              style={{
                fontSize: 15,
                lineHeight: 20,
                color: '#0F172A',
                maxHeight: 112,
                paddingVertical: 4,
              }}
              placeholder={t('communityExtra.typeMessagePlaceholder')}
              placeholderTextColor="#94A3B8"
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
              backgroundColor: canSend ? theme.colors.primary : '#E2E8F0',
              shadowColor: canSend ? theme.colors.primary : 'transparent',
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: canSend ? 0.28 : 0,
              shadowRadius: 6,
              elevation: canSend ? 3 : 0,
            }}
            activeOpacity={0.82}
          >
            <ArrowUp
              size={20}
              color={canSend ? '#ffffff' : '#94A3B8'}
              strokeWidth={2.5}
            />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  )
}
