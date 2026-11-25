// Màn hình Cài đặt hệ thống tùy chọn thông báo mục tiêu học tập giao diện và bảo mật tài khoản
import { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Switch,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  Bell,
  Clock,
  Volume2,
  Lock,
  User,
  Shield,
  HelpCircle,
  ChevronRight,
  Info,
  LogOut,
  Sparkles,
  Moon,
  Globe,
  Trash2,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { authService } from '@/features/auth/services/auth.service'
import { ChangePasswordModal } from '@/features/user/components/change.password.modal'
import { showAlert, showConfirm, showToast } from '@/components/ui/feedback/feedback.service'
import { UserEditModal } from '@/features/user/components/user.edit.modal'
import { triggerManualUpdateCheck } from '@/components/ui/feedback/app.update.modal'
import { changeLanguage } from '@/i18n/i18n.config'

export default function SettingsScreen() {
  const { t, i18n } = useTranslation()
  const { colors, isDark, toggleTheme } = useTheme()
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)

  const isEnglish = Boolean(i18n.language && i18n.language.startsWith('en'))
  const handleToggleLanguage = async () => {
    await changeLanguage(isEnglish ? 'vi' : 'en')
  }

  const [dailyGoal, setDailyGoal] = useState<number>(20)
  const [studyReminder, setStudyReminder] = useState<boolean>(true)
  const [examNotification, setExamNotification] = useState<boolean>(true)
  const [autoPlayAudio, setAutoPlayAudio] = useState<boolean>(true)
  const [soundEffects, setSoundEffects] = useState<boolean>(true)

  const [showPasswordModal, setShowPasswordModal] = useState<boolean>(false)
  const [showEditProfileModal, setShowEditProfileModal] = useState<boolean>(false)

  const handleLogout = () => {
    showConfirm({
      title: t('profile.logoutConfirmTitle'),
      message: t('profile.logoutConfirmMessage'),
      confirmText: t('nav.logout'),
      cancelText: t('common.cancel'),
      variant: 'destructive',
      onConfirm: async () => {
        await logout()
        router.replace('/(auth)/login')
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
          showToast({
            type: 'success',
            message: isEnglish ? 'Your account has been deleted.' : 'Tài khoản của bạn đã được xóa thành công.',
          })
          router.replace('/(auth)/login')
        } catch {
          showAlert({
            type: 'error',
            title: t('common.error'),
            message: isEnglish ? 'Failed to delete account. Please try again later.' : 'Không thể xóa tài khoản. Vui lòng thử lại sau.',
          })
        }
      },
    })
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60 mr-2.5"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-base font-black text-textPrimary">{t('settings.title')}</Text>
          <Text className="text-[11px] text-textTertiary font-medium">{t('settings.subtitle')}</Text>
        </View>
        <View className="w-9" />
      </View>

      <ScrollView contentContainerClassName="p-4 gap-4 pb-12" showsVerticalScrollIndicator={false}>
        <View className="gap-2.5">
          <View className="flex-row items-center gap-1.5 px-1">
            <Moon size={15} color={colors.primary} />
            <Text className="text-xs font-extrabold text-textPrimary uppercase tracking-wide">{t('settings.appearanceSection')}</Text>
          </View>
          <View className="bg-surface rounded-3xl border border-border/80 shadow-sm overflow-hidden">
            <View className="flex-row justify-between items-center px-4 py-3.5">
              <View className="flex-1 mr-2.5">
                <Text className="text-xs font-bold text-textPrimary">{t('settings.themeModeTitle')}</Text>
                <Text className="text-[11px] text-textTertiary mt-0.5">{t('settings.themeModeDesc')}</Text>
              </View>
              <Switch
                value={isDark}
                onValueChange={toggleTheme}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>

            <View className="flex-row justify-between items-center px-4 py-3.5 border-t border-border/60">
              <View className="flex-1 mr-2.5">
                <Text className="text-xs font-bold text-textPrimary">{t('settings.languageTitle')}</Text>
                <Text className="text-[11px] text-textTertiary mt-0.5">{t('settings.languageDesc')}</Text>
              </View>
              <TouchableOpacity
                onPress={handleToggleLanguage}
                activeOpacity={0.7}
                className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-full bg-surfaceSubtle border border-border/80"
              >
                <Globe size={14} color={colors.primary} />
                <Text className="text-xs font-bold text-textPrimary">
                  {isEnglish ? 'English' : 'Tiếng Việt'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View className="gap-2.5">
          <View className="flex-row items-center gap-1.5 px-1">
            <Clock size={15} color={colors.primary} />
            <Text className="text-xs font-extrabold text-textPrimary uppercase tracking-wide">{t('settings.dailyGoalSection')}</Text>
          </View>
          <View className="flex-row gap-2">
            {[10, 20, 30, 45].map((mins) => (
              <TouchableOpacity
                key={mins}
                className={`flex-1 py-2.5 rounded-2xl border items-center shadow-sm ${
                  dailyGoal === mins ? 'bg-primary border-primary' : 'bg-surface border-border/80'
                }`}
                onPress={() => setDailyGoal(mins)}
                activeOpacity={0.7}
              >
                <Text
                  className={`text-xs ${
                    dailyGoal === mins ? 'text-primaryForeground font-black' : 'font-semibold text-textSecondary'
                  }`}
                >
                  {mins} {t('settings.minutesUnit')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View className="gap-2.5">
          <View className="flex-row items-center gap-1.5 px-1">
            <Bell size={15} color={colors.primary} />
            <Text className="text-xs font-extrabold text-textPrimary uppercase tracking-wide">{t('settings.notificationSection')}</Text>
          </View>
          <View className="bg-surface rounded-3xl border border-border/80 shadow-sm overflow-hidden">
            <View className="flex-row justify-between items-center px-4 py-3.5 border-b border-border/60">
              <View className="flex-1 mr-2.5">
                <Text className="text-xs font-bold text-textPrimary">{t('settings.dailyReminderTitle')}</Text>
                <Text className="text-[11px] text-textTertiary mt-0.5">{t('settings.dailyReminderDesc')}</Text>
              </View>
              <Switch
                value={studyReminder}
                onValueChange={setStudyReminder}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>

            <View className="flex-row justify-between items-center px-4 py-3.5">
              <View className="flex-1 mr-2.5">
                <Text className="text-xs font-bold text-textPrimary">{t('settings.examReminderTitle')}</Text>
                <Text className="text-[11px] text-textTertiary mt-0.5">{t('settings.examReminderDesc')}</Text>
              </View>
              <Switch
                value={examNotification}
                onValueChange={setExamNotification}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>
          </View>
        </View>

        <View className="gap-2.5">
          <View className="flex-row items-center gap-1.5 px-1">
            <Volume2 size={15} color={colors.primary} />
            <Text className="text-xs font-extrabold text-textPrimary uppercase tracking-wide">{t('settings.audioSection')}</Text>
          </View>
          <View className="bg-surface rounded-3xl border border-border/80 shadow-sm overflow-hidden">
            <View className="flex-row justify-between items-center px-4 py-3.5 border-b border-border/60">
              <View className="flex-1 mr-2.5">
                <Text className="text-xs font-bold text-textPrimary">{t('settings.autoPlayAudioTitle')}</Text>
                <Text className="text-[11px] text-textTertiary mt-0.5">{t('settings.autoPlayAudioDesc')}</Text>
              </View>
              <Switch
                value={autoPlayAudio}
                onValueChange={setAutoPlayAudio}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>

            <View className="flex-row justify-between items-center px-4 py-3.5">
              <View className="flex-1 mr-2.5">
                <Text className="text-xs font-bold text-textPrimary">{t('settings.soundEffectsTitle')}</Text>
                <Text className="text-[11px] text-textTertiary mt-0.5">{t('settings.soundEffectsDesc')}</Text>
              </View>
              <Switch
                value={soundEffects}
                onValueChange={setSoundEffects}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>
          </View>
        </View>

        <View className="gap-2.5">
          <View className="flex-row items-center gap-1.5 px-1">
            <Shield size={15} color={colors.primary} />
            <Text className="text-xs font-extrabold text-textPrimary uppercase tracking-wide">{t('settings.accountSection')}</Text>
          </View>
          <View className="bg-surface rounded-3xl border border-border/80 shadow-sm overflow-hidden">
            <TouchableOpacity
              className="flex-row justify-between items-center px-4 py-3.5 border-b border-border/60"
              onPress={() => setShowEditProfileModal(true)}
              activeOpacity={0.7}
            >
              <View className="flex-row items-center gap-2.5">
                <User size={16} color={colors.textSecondary} />
                <Text className="text-xs font-bold text-textPrimary">{t('settings.editProfile')}</Text>
              </View>
              <ChevronRight size={16} color={colors.textTertiary} />
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-row justify-between items-center px-4 py-3.5 border-b border-border/60"
              onPress={() => setShowPasswordModal(true)}
              activeOpacity={0.7}
            >
              <View className="flex-row items-center gap-2.5">
                <Lock size={16} color={colors.textSecondary} />
                <Text className="text-xs font-bold text-textPrimary">{t('settings.changePassword')}</Text>
              </View>
              <ChevronRight size={16} color={colors.textTertiary} />
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-row justify-between items-center px-4 py-3.5 border-b border-border/40"
              onPress={() => triggerManualUpdateCheck()}
              activeOpacity={0.7}
            >
              <View className="flex-row items-center gap-2.5">
                <Sparkles size={16} color={colors.primary} />
                <Text className="text-xs font-bold text-textPrimary">{t('settings.checkForUpdates')}</Text>
              </View>
              <ChevronRight size={16} color={colors.textTertiary} />
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-row justify-between items-center px-4 py-3.5"
              onPress={() =>
                showAlert({
                  title: t('settings.helpCenter'),
                  message: t('settings.helpCenterDesc'),
                  type: 'info',
                })
              }
              activeOpacity={0.7}
            >
              <View className="flex-row items-center gap-2.5">
                <HelpCircle size={16} color={colors.textSecondary} />
                <Text className="text-xs font-bold text-textPrimary">{t('settings.helpCenter')}</Text>
              </View>
              <ChevronRight size={16} color={colors.textTertiary} />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          className="flex-row items-center justify-center bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/40 py-3.5 rounded-2xl shadow-xs active:bg-rose-100"
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <LogOut size={16} color={colors.error} style={{ marginRight: 8 }} />
          <Text className="text-xs font-black text-rose-600 dark:text-rose-400">{t('profile.logoutButton')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          className="flex-row items-center justify-center bg-surfaceSubtle border border-rose-300/40 dark:border-rose-800/30 py-3 rounded-2xl active:bg-rose-50/40 dark:active:bg-rose-950/20"
          onPress={handleDeleteAccount}
          activeOpacity={0.8}
        >
          <Trash2 size={15} color={colors.error} style={{ marginRight: 8 }} />
          <Text className="text-xs font-bold text-rose-500 dark:text-rose-400">
            {isEnglish ? 'Delete Account' : 'Xóa tài khoản'}
          </Text>
        </TouchableOpacity>

        <View className="flex-row items-center justify-center gap-1.5 py-4">
          <Info size={14} color={colors.textTertiary} />
          <Text className="text-[11px] text-textTertiary font-medium">
            {t('settings.versionSubtitle')}
          </Text>
        </View>
      </ScrollView>

      {user && (
        <ChangePasswordModal
          visible={showPasswordModal}
          userId={user.user_id}
          onClose={() => setShowPasswordModal(false)}
        />
      )}

      <UserEditModal
        visible={showEditProfileModal}
        onClose={() => setShowEditProfileModal(false)}
      />
    </SafeAreaView>
  )
}
