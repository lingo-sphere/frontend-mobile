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
      title: isEnglish ? 'Delete your account?' : 'Xóa tài khoản của bạn?',
      // Xóa mềm: dữ liệu được giữ lại, bộ phận hỗ trợ có thể khôi phục
      message: isEnglish
        ? 'Your account will be deactivated immediately and signed out on all devices. Your progress, exam history and certificates are kept — contact support if you want to restore it.'
        : 'Tài khoản sẽ bị vô hiệu hóa ngay và đăng xuất khỏi mọi thiết bị. Tiến độ học, lịch sử thi và chứng chỉ vẫn được lưu giữ — liên hệ bộ phận hỗ trợ nếu muốn khôi phục.',
      confirmText: isEnglish ? 'Delete account' : 'Xóa tài khoản',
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
