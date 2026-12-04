// Khung kết quả Writing toàn màn hình có vùng an toàn và nội dung cuộn giới hạn chiều rộng.
import type { ReactNode } from 'react'
import { Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { X } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'

interface Props {
  visible: boolean
  title?: string
  onClose: () => void
  children: ReactNode
}

export function WritingResultFrame({
  visible,
  title,
  onClose,
  children,
}: Props) {
  const { colors } = useTheme()
  const { i18n } = useTranslation()
  const vi = i18n.language.startsWith('vi')

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <SafeAreaProvider
        style={{ flex: 1, backgroundColor: colors.surfaceSubtle }}
      >
        <SafeAreaView
          style={{ flex: 1 }}
          edges={['top', 'right', 'bottom', 'left']}
        >
          <View className="bg-surface border-b border-border">
            <View
              style={{ width: '100%', maxWidth: 720, alignSelf: 'center' }}
              className="flex-row items-center gap-3 px-4 py-3"
            >
              <View className="flex-1 min-w-0 gap-1">
                <Text className="text-[10px] font-bold uppercase tracking-wider text-textSecondary">
                  {vi ? 'Kết quả chấm bài Writing' : 'Writing practice report'}
                </Text>
                <Text
                  numberOfLines={2}
                  className="text-sm font-extrabold leading-5 text-textPrimary"
                >
                  {title}
                </Text>
              </View>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={vi ? 'Đóng kết quả' : 'Close results'}
                onPress={onClose}
                className="h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surfaceSubtle"
              >
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              width: '100%',
              maxWidth: 720,
              alignSelf: 'center',
              padding: 16,
              paddingBottom: 32,
              gap: 12,
            }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            {children}
          </ScrollView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  )
}
