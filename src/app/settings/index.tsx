// Màn hình Cài đặt hệ thống quản lý mục tiêu hàng ngày, lịch nhắc học, kênh thông báo, âm thanh và tài khoản
import { useEffect, useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { userService } from '@/features/user/services/user.service'
import { notificationService } from '@/features/notifications/services/notification.service'
import {
  REMINDER_DAY_OPTIONS,
  settingsFromServer,
  settingsToServer,
  type SettingsUiState,
} from '@/features/user/lib/user.settings'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  Bell,
  Clock,
  Volume2,
  Shield,
  ChevronRight,
  Info,
  LogOut,
  Sparkles,
  Trash2,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { authService } from '@/features/auth/services/auth.service'
import { showConfirm, showToast } from '@/components/ui/feedback/feedback.service'
import { triggerManualUpdateCheck } from '@/components/ui/feedback/app.update.modal'
import { AnimatedSwitch } from '@/components/ui/motion/animated.switch'
import { AnimatedSegmentedControl } from '@/components/ui/motion/animated.segmented.control'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'

const LOCAL_SETTINGS_KEY = 'lingosphere_local_settings'
const REMINDER_TIME_PRESETS = ['07:00', '12:00', '19:00', '20:00', '21:30'] as const

export default function SettingsScreen() {
  const router = useRouter()
  const { t, i18n } = useTranslation()
  const { colors } = useTheme()
  const logout = useAuthStore((state) => state.logout)

  const isEnglish = Boolean(i18n.language && i18n.language.startsWith('en'))

  const [dailyGoal, setDailyGoal] = useState<number>(20)
  const [studyReminder, setStudyReminder] = useState<boolean>(true)
  const [reminderTime, setReminderTime] = useState<string>('20:00')
  const [reminderDays, setReminderDays] = useState<string[]>([...REMINDER_DAY_OPTIONS])
  const [pushEnabled, setPushEnabled] = useState<boolean>(true)
  const [emailEnabled, setEmailEnabled] = useState<boolean>(true)
  const [examNotification, setExamNotification] = useState<boolean>(true)
  const [autoPlayAudio, setAutoPlayAudio] = useState<boolean>(true)
  const [soundEffects, setSoundEffects] = useState<boolean>(true)

  // Mục tiêu học, lịch nhắc học & âm thanh lưu ở `/users/settings`; kênh push/email lưu ở `/notifications/preferences/my`.
  useEffect(() => {
    let alive = true
    void userService
      .getMySettings()
      .then((server) => {
        if (!alive) return
        const next = settingsFromServer(server)
        setDailyGoal(next.dailyGoal)
        setStudyReminder(next.studyReminder)
        setSoundEffects(next.soundEffects)
        setReminderTime(next.reminderTime)
        setReminderDays(next.reminderDays)
      })
      .catch(() => undefined)
    void notificationService
      .getPreferences()
      .then((prefs) => {
        if (!alive || !prefs) return
        if (typeof prefs.push_enabled === 'boolean') setPushEnabled(prefs.push_enabled)
        if (typeof prefs.email_enabled === 'boolean') setEmailEnabled(prefs.email_enabled)
      })
      .catch(() => undefined)
    void AsyncStorage.getItem(LOCAL_SETTINGS_KEY)
      .then((raw) => {
        if (!alive || !raw) return
        const local = JSON.parse(raw) as { examNotification?: boolean; autoPlayAudio?: boolean }
        if (typeof local.examNotification === 'boolean') setExamNotification(local.examNotification)
        if (typeof local.autoPlayAudio === 'boolean') setAutoPlayAudio(local.autoPlayAudio)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])

  const saveServerSetting = (patch: Partial<SettingsUiState>, rollback: () => void) => {
    void userService.updateMySettings(settingsToServer(patch)).catch(() => {
      rollback()
      showToast({
        type: 'error',
        title: t('common.error'),
        message: isEnglish ? 'Could not save this setting. Please try again.' : 'Chưa lưu được cài đặt này. Hãy thử lại.',
      })
    })
  }
  const changeDailyGoal = (value: number) => {
    const previous = dailyGoal
    setDailyGoal(value)
    saveServerSetting({ dailyGoal: value }, () => setDailyGoal(previous))
  }
  const changeStudyReminder = (value: boolean) => {
    const previous = studyReminder
    setStudyReminder(value)
    saveServerSetting({ studyReminder: value }, () => setStudyReminder(previous))
  }
  const changeReminderTime = (value: string) => {
    const previous = reminderTime
    setReminderTime(value)
    saveServerSetting({ reminderTime: value }, () => setReminderTime(previous))
  }
  const toggleReminderDay = (day: string) => {
    const previous = reminderDays
    const next = previous.includes(day)
      ? previous.length > 1
        ? previous.filter((d) => d !== day)
        : previous
      : [...previous, day]
    if (next === previous) return
    setReminderDays(next)
    saveServerSetting({ reminderDays: next }, () => setReminderDays(previous))
  }
  const changePushEnabled = (value: boolean) => {
    const previous = pushEnabled
    setPushEnabled(value)
    void notificationService.updatePreferences({ push_enabled: value }).catch(() => {
      setPushEnabled(previous)
      showToast({
        type: 'error',
        title: t('common.error'),
        message: isEnglish ? 'Could not save notification preference.' : 'Chưa lưu được tùy chọn thông báo.',
      })
    })
  }
  const changeEmailEnabled = (value: boolean) => {
    const previous = emailEnabled
    setEmailEnabled(value)
    void notificationService.updatePreferences({ email_enabled: value }).catch(() => {
      setEmailEnabled(previous)
      showToast({
        type: 'error',
        title: t('common.error'),
        message: isEnglish ? 'Could not save notification preference.' : 'Chưa lưu được tùy chọn thông báo.',
      })
    })
  }
  const changeSoundEffects = (value: boolean) => {
    const previous = soundEffects
    setSoundEffects(value)
    saveServerSetting({ soundEffects: value }, () => setSoundEffects(previous))
  }
  const saveLocalSetting = (patch: { examNotification?: boolean; autoPlayAudio?: boolean }) => {
    void AsyncStorage.getItem(LOCAL_SETTINGS_KEY)
      .then((raw) => AsyncStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify({ ...(raw ? JSON.parse(raw) : {}), ...patch })))
      .catch(() => undefined)
  }
  const changeExamNotification = (value: boolean) => {
    setExamNotification(value)
    saveLocalSetting({ examNotification: value })
  }
  const changeAutoPlayAudio = (value: boolean) => {
    setAutoPlayAudio(value)
    saveLocalSetting({ autoPlayAudio: value })
  }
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
    <SafeAreaView
      className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'}
      edges={['top']}
    >
      <View className="flex-row items-center px-4 py-2.5 bg-surface border-b border-borderLight">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border mr-2.5"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 min-w-0">
          <Text className="text-base font-black text-textPrimary" numberOfLines={1}>{t('settings.title')}</Text>
          <Text className="text-[11px] text-textTertiary font-medium" numberOfLines={1}>{t('settings.subtitle')}</Text>
        </View>
        <View className="w-9" />
      </View>

      <View className="flex-1 bg-background">
        <ScrollView contentContainerClassName="p-4 gap-4 pb-12" showsVerticalScrollIndicator={false}>
        <View className="gap-2.5">
          <View className="flex-row items-center gap-1.5 px-1">
            <Clock size={15} color={colors.primary} />
            <Text className="text-xs font-extrabold text-textPrimary uppercase tracking-wide">{t('settings.dailyGoalSection')}</Text>
          </View>
          <AnimatedSegmentedControl
            compact
            value={dailyGoal}
            onChange={changeDailyGoal}
            options={[10, 20, 30, 45].map((mins) => ({
              value: mins,
              label: `${mins} ${t('settings.minutesUnit')}`,
            }))}
          />
        </View>

        <View className="gap-2.5">
          <View className="flex-row items-center gap-1.5 px-1">
            <Bell size={15} color={colors.primary} />
            <Text className="text-xs font-extrabold text-textPrimary uppercase tracking-wide">{t('settings.notificationSection')}</Text>
          </View>
          <View className="bg-surface rounded-3xl border border-borderLight shadow-sm overflow-hidden">
            <View className="flex-row justify-between items-center px-4 py-3.5 border-b border-borderLight">
              <View className="flex-1 mr-2.5">
                <Text className="text-xs font-bold text-textPrimary">{t('settings.dailyReminderTitle')}</Text>
                <Text className="text-[11px] text-textTertiary mt-0.5">{t('settings.dailyReminderDesc')}</Text>
              </View>
              <AnimatedSwitch
                value={studyReminder}
                onValueChange={changeStudyReminder}
                accessibilityLabel={t('settings.dailyReminderTitle')}
              />
            </View>

            {studyReminder ? (
              <View className="px-4 py-3 border-b border-borderLight gap-2.5 bg-surfaceSubtle/40">
                <View className="gap-1.5">
                  <Text className="text-[11px] font-bold text-textSecondary">
                    {isEnglish ? 'Reminder time' : 'Giờ nhắc học'} ({reminderTime})
                  </Text>
                  <View className="flex-row flex-wrap gap-1.5">
                    {REMINDER_TIME_PRESETS.map((time) => (
                      <TouchableOpacity
                        key={time}
                        onPress={() => changeReminderTime(time)}
                        className={`px-2.5 py-1 rounded-lg border ${
                          reminderTime === time
                            ? 'bg-primary border-primary'
                            : 'bg-surface border-border'
                        }`}
                      >
                        <Text
                          className={`text-[11px] font-bold ${
                            reminderTime === time ? 'text-white' : 'text-textSecondary'
                          }`}
                        >
                          {time}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View className="gap-1.5">
                  <Text className="text-[11px] font-bold text-textSecondary">
                    {isEnglish ? 'Reminder days' : 'Các ngày trong tuần'}
                  </Text>
                  <View className="flex-row flex-wrap gap-1.5">
                    {REMINDER_DAY_OPTIONS.map((day) => {
                      const active = reminderDays.includes(day)
                      return (
                        <TouchableOpacity
                          key={day}
                          onPress={() => toggleReminderDay(day)}
                          className={`px-2.5 py-1 rounded-lg border ${
                            active ? 'bg-primarySoft border-primary' : 'bg-surface border-border'
                          }`}
                        >
                          <Text
                            className={`text-[11px] font-bold ${
                              active ? 'text-primary' : 'text-textSecondary'
                            }`}
                          >
                            {day}
                          </Text>
                        </TouchableOpacity>
                      )
                    })}
                  </View>
                </View>
              </View>
            ) : null}

            <View className="flex-row justify-between items-center px-4 py-3.5 border-b border-borderLight">
              <View className="flex-1 mr-2.5">
                <Text className="text-xs font-bold text-textPrimary">
                  {isEnglish ? 'Push notifications' : 'Thông báo đẩy (Push)'}
                </Text>
                <Text className="text-[11px] text-textTertiary mt-0.5">
                  {isEnglish
                    ? 'Receive streak, course, and exam alerts on this device'
                    : 'Nhận thông báo chuỗi streak, khóa học và lịch thi trên thiết bị'}
                </Text>
              </View>
              <AnimatedSwitch
                value={pushEnabled}
                onValueChange={changePushEnabled}
                accessibilityLabel={isEnglish ? 'Push notifications' : 'Thông báo đẩy'}
              />
            </View>

            <View className="flex-row justify-between items-center px-4 py-3.5 border-b border-borderLight">
              <View className="flex-1 mr-2.5">
                <Text className="text-xs font-bold text-textPrimary">
                  {isEnglish ? 'Email notifications' : 'Thông báo qua Email'}
                </Text>
                <Text className="text-[11px] text-textTertiary mt-0.5">
                  {isEnglish
                    ? 'Receive weekly study summaries and order updates via email'
                    : 'Nhận báo cáo học tập và cập nhật đơn hàng qua email'}
                </Text>
              </View>
              <AnimatedSwitch
                value={emailEnabled}
                onValueChange={changeEmailEnabled}
                accessibilityLabel={isEnglish ? 'Email notifications' : 'Thông báo qua Email'}
              />
            </View>

            <View className="flex-row justify-between items-center px-4 py-3.5">
              <View className="flex-1 mr-2.5">
                <Text className="text-xs font-bold text-textPrimary">{t('settings.examReminderTitle')}</Text>
                <Text className="text-[11px] text-textTertiary mt-0.5">{t('settings.examReminderDesc')}</Text>
              </View>
              <AnimatedSwitch
                value={examNotification}
                onValueChange={changeExamNotification}
                accessibilityLabel={t('settings.examReminderTitle')}
              />
            </View>
          </View>
        </View>

        <View className="gap-2.5">
          <View className="flex-row items-center gap-1.5 px-1">
            <Volume2 size={15} color={colors.primary} />
            <Text className="text-xs font-extrabold text-textPrimary uppercase tracking-wide">{t('settings.audioSection')}</Text>
          </View>
          <View className="bg-surface rounded-3xl border border-borderLight shadow-sm overflow-hidden">
            <View className="flex-row justify-between items-center px-4 py-3.5 border-b border-borderLight">
              <View className="flex-1 mr-2.5">
                <Text className="text-xs font-bold text-textPrimary">{t('settings.autoPlayAudioTitle')}</Text>
                <Text className="text-[11px] text-textTertiary mt-0.5">{t('settings.autoPlayAudioDesc')}</Text>
              </View>
              <AnimatedSwitch
                value={autoPlayAudio}
                onValueChange={changeAutoPlayAudio}
                accessibilityLabel={t('settings.autoPlayAudioTitle')}
              />
            </View>

            <View className="flex-row justify-between items-center px-4 py-3.5">
              <View className="flex-1 mr-2.5">
                <Text className="text-xs font-bold text-textPrimary">{t('settings.soundEffectsTitle')}</Text>
                <Text className="text-[11px] text-textTertiary mt-0.5">{t('settings.soundEffectsDesc')}</Text>
              </View>
              <AnimatedSwitch
                value={soundEffects}
                onValueChange={changeSoundEffects}
                accessibilityLabel={t('settings.soundEffectsTitle')}
              />
            </View>
          </View>
        </View>

        <View className="gap-2.5">
          <View className="flex-row items-center gap-1.5 px-1">
            <Shield size={15} color={colors.primary} />
            <Text className="text-xs font-extrabold text-textPrimary uppercase tracking-wide">
              {isEnglish ? 'App & Account' : 'Ứng dụng & Tài khoản'}
            </Text>
          </View>
          <View className="bg-surface rounded-3xl border border-borderLight shadow-sm overflow-hidden">
            <AnimatedPressable
              scaleTo={0.985}
              className="flex-row justify-between items-center px-4 py-3.5"
              onPress={() => triggerManualUpdateCheck()}
            >
              <View className="flex-row items-center gap-2.5 flex-1 mr-2">
                <Sparkles size={16} color={colors.primary} />
                <View className="flex-1">
                  <Text className="text-xs font-bold text-textPrimary">{t('settings.checkForUpdates')}</Text>
                  <Text className="text-[11px] text-textTertiary mt-0.5">{t('settings.checkForUpdatesDesc')}</Text>
                </View>
              </View>
              <ChevronRight size={16} color={colors.textTertiary} />
            </AnimatedPressable>
          </View>
        </View>

        <AnimatedPressable
          className="flex-row items-center justify-center bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/40 py-3.5 rounded-2xl shadow-xs"
          onPress={handleLogout}
        >
          <LogOut size={16} color={colors.error} style={{ marginRight: 8 }} />
          <Text className="text-xs font-black text-rose-600 dark:text-rose-400">{t('profile.logoutButton')}</Text>
        </AnimatedPressable>

        <AnimatedPressable
          className="flex-row items-center justify-center bg-surfaceSubtle border border-rose-300/40 dark:border-rose-800/30 py-3 rounded-2xl"
          onPress={handleDeleteAccount}
        >
          <Trash2 size={15} color={colors.error} style={{ marginRight: 8 }} />
          <Text className="text-xs font-bold text-rose-500 dark:text-rose-400">
            {isEnglish ? 'Delete Account' : 'Xóa tài khoản'}
          </Text>
        </AnimatedPressable>

        <View className="flex-row items-center justify-center gap-1.5 py-4">
          <Info size={14} color={colors.textTertiary} />
          <Text className="text-[11px] text-textTertiary font-medium">
            {t('settings.versionSubtitle')}
          </Text>
        </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  )
}
