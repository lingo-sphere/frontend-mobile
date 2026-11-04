/**
 * @file grammar-exit-modal.tsx
 * @description Modal xác nhận tạm dừng và thoát phiên luyện tập ngữ pháp trên Mobile
 */

import { View, Text, Modal, TouchableOpacity } from 'react-native'
import { AlertCircle, ArrowLeft, Play } from 'lucide-react-native'
import { theme } from '@/styles/theme'

interface GrammarExitModalProps {
  visible: boolean
  onClose: () => void
  onConfirmExit: () => void
}

export function GrammarExitModal({
  visible,
  onClose,
  onConfirmExit,
}: GrammarExitModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/60 items-center justify-center p-5">
        <View className="w-full max-w-sm bg-surface rounded-3xl p-6 border border-border shadow-2xl">
          <View className="w-12 h-12 rounded-2xl bg-amber-500/15 items-center justify-center mb-4 self-center border border-amber-500/25">
            <AlertCircle size={24} color={theme.colors.warning} />
          </View>

          <Text className="text-base font-black text-textPrimary text-center mb-1.5">
            Tạm dừng bài luyện tập?
          </Text>

          <Text className="text-xs text-textSecondary text-center leading-5 mb-5">
            Đồng hồ đếm thời gian đang được tạm ngưng. Bạn có chắc chắn muốn dừng phiên làm bài này không?
          </Text>

          <View className="gap-2.5">
            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.85}
              className="py-3.5 rounded-2xl bg-primary flex-row items-center justify-center gap-2 shadow-sm"
            >
              <Play size={16} color="#ffffff" />
              <Text className="text-xs font-black text-primaryForeground">
                Tiếp Tục Làm Bài
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onConfirmExit}
              activeOpacity={0.8}
              className="py-3.5 rounded-2xl bg-surfaceSubtle border border-border flex-row items-center justify-center gap-2"
            >
              <ArrowLeft size={16} color={theme.colors.textSecondary} />
              <Text className="text-xs font-bold text-textSecondary">
                Thoát Ra Danh Sách
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  )
}

