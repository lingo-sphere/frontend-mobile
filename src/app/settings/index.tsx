// Màn hình cài đặt tài khoản, quyền thông báo, âm thanh và phiên bản ứng dụng.
import { useEffect } from 'react'
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  Linking,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Bell,
  CalendarClock,
  Check,
  ChevronRight,
  Clock,
  Mail,
  Megaphone,
  Music2,
  RefreshCw,
  SlidersHorizontal,
  Volume2,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { AnimatedSegmentedControl } from '@/components/ui/motion/animated.segmented.control'
import { AnimatedCollapsible } from '@/components/ui/motion/animated.collapsible'
import { AnimatedSkeleton } from '@/components/ui/motion/animated.skeleton'
import {
  useSettings,
  settingsStore,
} from '@/features/user/store/settings.store'
import { DAILY_GOAL_OPTIONS } from '@/features/user/lib/user.settings'
import {
  SettingsSection,
  SettingsRow,
  type SettingsBadgeTone,
} from '@/features/user/components/settings.section'
import { SettingsReminderSchedule } from '@/features/user/components/settings.reminder.schedule'
import {
  syncPushRegistration,
  usePushRegistration,
} from '@/features/notifications/store/push.registration'
import {
  triggerManualUpdateCheck,
  useLastUpdateResult,
  useUpdateChecking,
} from '@/components/ui/feedback/app.update.modal'
import { getAppVersion } from '@/lib/app.version'
import { showToast } from '@/components/ui/feedback/feedback.service'
import { SettingsLegacyImport } from '@/features/user/components/settings.legacy.import'

export default function SettingsScreen() {
  const router = useRouter()
  const { t } = useTranslation()
  const { colors } = useTheme()
  const { data, status, saving, refreshing, error } = useSettings()
  const push = usePushRegistration()
  const checking = useUpdateChecking()
  const lastUpdate = useLastUpdateResult()
  const version = getAppVersion()
  const disabled = status !== 'ready'

  useEffect(() => {
    const hasData = settingsStore.getSnapshot().data !== null
    void settingsStore.load({ background: hasData })
  }, [])

  const syncText = saving
    ? 'saving'
    : status === 'error'
      ? 'syncError'
      : status === 'ready'
        ? 'synced'
        : 'loading'

  const baseGoalValues: number[] = [...DAILY_GOAL_OPTIONS]
  const goalValues =
    data && !baseGoalValues.includes(data.dailyGoal)
      ? [...baseGoalValues, data.dailyGoal].sort((a, b) => a - b)
      : baseGoalValues
  const goals = goalValues.map((value) => ({
    value,
    label: t('systemSettings.minutes', { count: value }),
  }))

  const pushMessage = !data?.pushEnabled
    ? 'pushDisabled'
    : push.permission === 'unsupported'
      ? 'pushUnsupported'
      : push.permission !== 'granted'
        ? 'pushPermissionNeeded'
        : push.status === 'registered'
          ? 'pushRegistered'
          : push.status === 'error'
            ? 'pushError'
            : push.status === 'disabled'
              ? 'pushDisabled'
              : 'pushSyncing'

  const pushBadge: { label: string; tone: SettingsBadgeTone } | undefined =
    !data?.pushEnabled
      ? undefined
      : push.permission === 'unsupported'
        ? { label: t('systemSettings.pushBadgeUnsupported'), tone: 'neutral' }
        : push.permission !== 'granted'
          ? { label: t('systemSettings.pushBadgePermission'), tone: 'warning' }
          : push.status === 'registered'
            ? { label: t('systemSettings.pushBadgeRegistered'), tone: 'success' }
            : push.status === 'error'
              ? { label: t('systemSettings.pushBadgeError'), tone: 'error' }
              : { label: t('systemSettings.pushBadgeSyncing'), tone: 'primary' }

  const isErrorSync = status === 'error'

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'bottom']}>
      <View className="flex-row items-center px-4 py-3 bg-surface border-b border-borderLight gap-3">
        <AnimatedPressable
          accessibilityLabel={t('common.back')}
          onPress={() => router.back()}
          className="w-10 h-10 rounded-2xl bg-surfaceSubtle items-center justify-center"
        >
          <ArrowLeft size={20} color={colors.textPrimary} />
        </AnimatedPressable>
        <View className="flex-1 gap-0.5">
          <Text className="text-lg font-black text-textPrimary">
            {t('settings.title')}
          </Text>
          <Text className="text-xs text-textTertiary">
            {t('systemSettings.subtitle')}
          </Text>
        </View>
        <SlidersHorizontal size={20} color={colors.primary} />
      </View>
      <ScrollView
        contentContainerClassName="p-4 gap-6 pb-10"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <SettingsLegacyImport />
        <View
          className={`${isErrorSync ? 'bg-errorSoft' : 'bg-primarySoft'} border border-border rounded-3xl p-4 flex-row items-center gap-3`}
        >
          <View className="w-11 h-11 bg-surface rounded-2xl items-center justify-center">
            {saving || refreshing || status === 'loading' ? (
              <ActivityIndicator color={colors.primary} />
            ) : isErrorSync ? (
              <AlertCircle size={21} color={colors.error} />
            ) : (
              <Check size={21} color={colors.primary} />
            )}
          </View>
          <View className="flex-1 gap-1">
            <Text className="text-sm font-bold text-textPrimary">
              {t(`systemSettings.${syncText}`)}
            </Text>
            <Text className="text-xs text-textSecondary leading-5">
              {t('systemSettings.accountSync')}
            </Text>
          </View>
        </View>
        {error ? (
          <View
            accessibilityRole="alert"
            className="bg-errorSoft rounded-2xl border border-border p-4 gap-3"
          >
            <Text className="text-xs text-textPrimary leading-5">
              {t('systemSettings.saveError')}
            </Text>
            <AnimatedPressable
              onPress={() => void settingsStore.load()}
              className="self-start rounded-full bg-surface px-4 py-2"
            >
              <Text className="text-xs font-bold text-primary">
                {t('systemSettings.retry')}
              </Text>
            </AnimatedPressable>
          </View>
        ) : null}
        {!data && !error ? (
          <View className="gap-4">
            <AnimatedSkeleton height={116} borderRadius={24} />
            <AnimatedSkeleton height={220} borderRadius={24} />
            <AnimatedSkeleton height={140} borderRadius={24} />
          </View>
        ) : null}
        {data ? (
          <>
            <SettingsSection
              title={t('settings.dailyGoalSection')}
              subtitle={t('systemSettings.goalDescription')}
            >
              <View className="p-4 gap-4">
                <View className="flex-row items-center gap-2">
                  <Clock size={18} color={colors.primary} />
                  <Text className="text-sm font-bold text-textPrimary">
                    {t('systemSettings.dailyTarget', { count: data.dailyGoal })}
                  </Text>
                </View>
                <AnimatedSegmentedControl
                  value={data.dailyGoal}
                  onChange={(dailyGoal) => settingsStore.update({ dailyGoal })}
                  options={goals}
                  disabled={disabled}
                  compact
                />
              </View>
            </SettingsSection>
            <SettingsSection title={t('settings.notificationSection')}>
              {!data.allNotificationsEnabled ? (
                <View className="flex-row items-start gap-2.5 bg-warningSoft border-b border-borderLight p-4">
                  <AlertTriangle size={16} color={colors.warning} />
                  <Text className="flex-1 text-xs text-warning leading-5">
                    {t('systemSettings.masterDisabled')}
                  </Text>
                </View>
              ) : null}
              <SettingsRow
                icon={CalendarClock}
                title={t('settings.dailyReminderTitle')}
                description={t('settings.dailyReminderDesc')}
                value={data.studyReminder}
                disabled={disabled}
                onChange={(studyReminder) =>
                  settingsStore.update({ studyReminder })
                }
              >
                <AnimatedCollapsible expanded={data.studyReminder}>
                  <SettingsReminderSchedule
                    key={`${data.reminderTime}:${data.reminderTimezone}`}
                    data={data}
                    disabled={disabled}
                    update={settingsStore.update}
                  />
                </AnimatedCollapsible>
              </SettingsRow>
              <SettingsRow
                icon={Bell}
                title={t('systemSettings.pushTitle')}
                description={t(`systemSettings.${pushMessage}`)}
                statusBadge={pushBadge}
                value={data.pushEnabled}
                disabled={disabled}
                onChange={(pushEnabled) => {
                  settingsStore.update({ pushEnabled })
                  if (pushEnabled) void syncPushRegistration(true)
                }}
              >
                {data.pushEnabled &&
                push.permission !== 'granted' &&
                push.permission !== 'unsupported' ? (
                  <AnimatedPressable
                    disabled={disabled}
                    onPress={() => {
                      if (push.canAskAgain) void syncPushRegistration(true)
                      else
                        void Linking.openSettings().catch(() =>
                          showToast({
                            type: 'error',
                            message: t('systemSettings.retryHint'),
                            title: t('systemSettings.openSettingsError'),
                          }),
                        )
                    }}
                    className="self-start rounded-full bg-primarySoft px-4 py-2"
                  >
                    <Text className="text-xs font-bold text-primary">
                      {t(
                        push.canAskAgain
                          ? 'systemSettings.grantPermission'
                          : 'systemSettings.openDeviceSettings',
                      )}
                    </Text>
                  </AnimatedPressable>
                ) : null}
                {data.pushEnabled &&
                push.status === 'error' &&
                push.permission === 'granted' ? (
                  <AnimatedPressable
                    onPress={() => void syncPushRegistration()}
                    className="self-start rounded-full bg-primarySoft px-4 py-2"
                  >
                    <Text className="text-xs font-bold text-primary">
                      {t('systemSettings.retryRegistration')}
                    </Text>
                  </AnimatedPressable>
                ) : null}
              </SettingsRow>
              <SettingsRow
                icon={Mail}
                title={t('systemSettings.emailTitle')}
                description={t('systemSettings.emailDescription')}
                value={data.emailEnabled}
                disabled={disabled}
                onChange={(emailEnabled) =>
                  settingsStore.update({ emailEnabled })
                }
              />
              <SettingsRow
                icon={Megaphone}
                title={t('settings.examReminderTitle')}
                description={t('systemSettings.examDescription')}
                value={data.examNotification}
                disabled={disabled}
                isLast
                onChange={(examNotification) =>
                  settingsStore.update({ examNotification })
                }
              />
            </SettingsSection>
            <SettingsSection title={t('settings.audioSection')}>
              <SettingsRow
                icon={Volume2}
                title={t('settings.autoPlayAudioTitle')}
                description={t('settings.autoPlayAudioDesc')}
                value={data.autoPlayAudio}
                disabled={disabled}
                onChange={(autoPlayAudio) =>
                  settingsStore.update({ autoPlayAudio })
                }
              />
              <SettingsRow
                icon={Music2}
                title={t('settings.soundEffectsTitle')}
                description={t('systemSettings.effectsDescription')}
                value={data.soundEffects}
                disabled={disabled}
                isLast
                onChange={(soundEffects) =>
                  settingsStore.update({ soundEffects })
                }
              />
            </SettingsSection>
          </>
        ) : null}
        <SettingsSection title={t('systemSettings.application')}>
          <AnimatedPressable
            disabled={checking}
            onPress={() => {
              void triggerManualUpdateCheck().catch(() =>
                showToast({
                  type: 'error',
                  message: t('systemSettings.retryHint'),
                  title: t('systemSettings.versionApiError'),
                }),
              )
            }}
            className="p-4 flex-row items-center gap-3 border-b border-borderLight"
          >
            <View className="w-10 h-10 bg-primarySoft rounded-2xl items-center justify-center">
              {checking ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <RefreshCw size={19} color={colors.primary} />
              )}
            </View>
            <View className="flex-1 gap-1">
              <Text className="text-sm font-bold text-textPrimary">
                {t(
                  checking
                    ? 'systemSettings.checkingUpdate'
                    : 'settings.checkForUpdates',
                )}
              </Text>
              <Text className="text-xs text-textTertiary">
                {lastUpdate.message ?? t('systemSettings.updateDescription')}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textTertiary} />
          </AnimatedPressable>
          <View className="p-4 gap-2">
            <Text className="text-xs font-bold text-textPrimary">
              {version.name}
            </Text>
            <Text className="text-xs text-textTertiary">
              {t('systemSettings.version', {
                version: version.version ?? t('systemSettings.unknown'),
                build: version.build ?? '—',
              })}
            </Text>
          </View>
        </SettingsSection>
      </ScrollView>
    </SafeAreaView>
  )
}
