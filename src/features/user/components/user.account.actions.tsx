// Profile account actions preserve the existing logout and permanent deletion confirmations.
import { View, Text } from 'react-native'
import { LogOut, Trash2 } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { authService } from '@/features/auth/services/auth.service'
import { showConfirm, showToast } from '@/components/ui/feedback/feedback.service'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'

export function UserAccountActions() {
  const { t, i18n } = useTranslation()
  const { colors } = useTheme()
  const logout = useAuthStore((state) => state.logout)
  const isEnglish = Boolean(i18n.language && i18n.language.startsWith('en'))

  const handleLogout = () => {
    showConfirm({
      title: t('profile.logoutConfirmTitle'),
      message: t('profile.logoutConfirmMessage'),
      confirmText: t('nav.logout'),
      cancelText: t('common.cancel'),
      variant: 'destructive',
      onConfirm: async () => {
        await logout()
      },
    })
  }

  const handleDeleteAccount = () => {
    showConfirm({
      title: isEnglish ? 'Delete Account' : 'Xóa vĩnh viễn tài khoản',
      message: isEnglish
        ? 'Are you sure you want to delete your account? All your study progress, exams history, streak and certificates will be permanently erased. This action cannot be undone.'
        : 'Bạn có chắc chắn muốn xóa tài khoản này không? Toàn bộ tiến độ học tập, lịch sử thi thử, chuỗi streak và chứng chỉ của bạn sẽ bị xóa vĩnh viễn và không thể khôi phục.',
      confirmText: isEnglish ? 'Delete Permanently' : 'Xóa vĩnh viễn',
      cancelText: t('common.cancel'),
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await authService.deleteAccount()
          await logout()
        } catch {
          showToast({
            type: 'error',
            title: t('common.error'),
            message: isEnglish ? 'Failed to delete account. Please try again later.' : 'Không thể xóa tài khoản. Vui lòng thử lại sau.',
          })
        }
      },
    })
  }

  return (
    <View className="flex-row gap-2.5">
      <AnimatedPressable
        className="flex-1 flex-row items-center justify-center bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/40 py-3 rounded-2xl shadow-xs"
        onPress={handleLogout}
      >
        <LogOut size={16} color={colors.error} style={{ marginRight: 8 }} />
        <Text className="text-xs font-black text-rose-600 dark:text-rose-400">{t('profile.logoutButton')}</Text>
      </AnimatedPressable>

      <AnimatedPressable
        className="flex-1 flex-row items-center justify-center bg-surfaceSubtle border border-rose-300/40 dark:border-rose-800/30 py-3 rounded-2xl"
        onPress={handleDeleteAccount}
      >
        <Trash2 size={15} color={colors.error} style={{ marginRight: 8 }} />
        <Text className="text-xs font-bold text-rose-500 dark:text-rose-400">
          {isEnglish ? 'Delete Account' : 'Xóa tài khoản'}
        </Text>
      </AnimatedPressable>
    </View>
  )
}
