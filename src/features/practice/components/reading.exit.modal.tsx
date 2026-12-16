// Modal xác nhận tạm dừng và thoát phiên luyện đọc trên Mobile
import { View, Text, Modal, TouchableOpacity } from 'react-native'
import { AlertCircle, ArrowLeft, Play } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'

interface ReadingExitModalProps {
  visible: boolean
  onClose: () => void
  onConfirmExit: () => void
}

export function ReadingExitModal({
  visible,
  onClose,
  onConfirmExit,
}: ReadingExitModalProps) {
  const { t, i18n } = useTranslation()
  const { colors } = useTheme()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')

  return (
    <Modal
      visible={visible}
      transparent statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/60 items-center justify-center p-5">
        <View className="w-full max-w-sm bg-surface rounded-3xl p-6 border border-border shadow-2xl">
          <View className="w-12 h-12 rounded-2xl bg-warningSoft items-center justify-center mb-4 self-center border border-warning/25">
            <AlertCircle size={24} color={colors.warning} />
          </View>

          <Text className="text-base font-black text-textPrimary text-center mb-1.5">
            {isVi ? 'Rời khỏi bài luyện đọc?' : 'Leave reading practice?'}
          </Text>

          <Text className="text-xs text-textSecondary text-center leading-5 mb-5">
            {t('practice.pauseReadingDesc')}
          </Text>

          <View className="gap-2.5">
            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.85}
              className="py-3.5 rounded-2xl bg-primary flex-row items-center justify-center gap-2 shadow-sm"
            >
              <Play size={16} color="#ffffff" />
              <Text className="text-xs font-black text-primaryForeground">
                {t('practice.continueReadingPractice')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onConfirmExit}
              activeOpacity={0.8}
              className="py-3.5 rounded-2xl bg-surfaceSubtle border border-border flex-row items-center justify-center gap-2"
            >
              <ArrowLeft size={16} color={colors.textSecondary} />
              <Text className="text-xs font-bold text-textSecondary">
                {isVi ? 'Thoát bài đọc' : 'Exit reading'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  )
}
