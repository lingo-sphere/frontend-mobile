/**
 * @file writing-exit-modal.tsx
 * @description Modal xác nhận tạm dừng và thoát phiên luyện viết (Writing Practice) trên Mobile
 */

import { View, Text, Modal, TouchableOpacity } from 'react-native'
import { AlertCircle, ArrowLeft, PenTool } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useTranslation } from 'react-i18next'

interface WritingExitModalProps {
  storageWarning?: boolean
  visible: boolean
  onClose: () => void
  onConfirmExit: () => void
}

export function WritingExitModal({
  storageWarning,
  visible,
  onClose,
  onConfirmExit,
}: WritingExitModalProps) {
  const { i18n } = useTranslation()
  const vi = i18n.language.startsWith('vi')
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/60 items-center justify-center p-5">
        <View className="w-full max-w-sm bg-surface rounded-3xl p-6 border border-border shadow-2xl">
          <View className="w-12 h-12 rounded-2xl bg-orange-500/15 items-center justify-center mb-4 self-center border border-orange-500/25">
            <AlertCircle size={24} color="#ea580c" />
          </View>

          <Text className="text-base font-black text-textPrimary text-center mb-1.5">
            {vi ? 'Tạm dừng bài luyện viết?' : 'Pause your writing?'}
          </Text>

          <Text className="text-xs text-textSecondary text-center leading-5 mb-5">
            {vi
              ? storageWarning
                ? 'Bản nháp chưa lưu được trên thiết bị. Thoát lúc này có thể làm mất nội dung chưa lưu; hãy sao chép hoặc tiếp tục viết.'
                : 'Đồng hồ đang tạm dừng. Bản nháp được lưu trên thiết bị theo tài khoản để bạn có thể tiếp tục sau.'
              : storageWarning
              ? 'Your draft could not be saved on this device. Copy your writing or continue before leaving.'
              : 'The timer is paused. Your draft is saved on this device for your account so you can continue later.'}
          </Text>

          <View className="gap-2.5">
            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.85}
              className="py-3.5 rounded-2xl bg-orange-600 flex-row items-center justify-center gap-2 shadow-sm"
            >
              <PenTool size={16} color="#ffffff" />
              <Text className="text-xs font-black text-white">
                {vi ? 'Tiếp tục viết bài' : 'Continue writing'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onConfirmExit}
              activeOpacity={0.8}
              className="py-3.5 rounded-2xl bg-surfaceSubtle border border-border flex-row items-center justify-center gap-2"
            >
              <ArrowLeft size={16} color={theme.colors.textSecondary} />
              <Text className="text-xs font-bold text-textSecondary">
                {vi ? 'Thoát ra danh sách' : 'Return to list'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  )
}
