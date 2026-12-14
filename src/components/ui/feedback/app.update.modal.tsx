// Component modal thông báo và điều hướng cập nhật phiên bản ứng dụng di động LingoSphere hỗ trợ iOS và Android.
import { useEffect, useState, useSyncExternalStore } from 'react'
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  Animated,
  Easing,
  StyleSheet,
  Linking,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { isAxiosError } from 'axios'
import { Sparkles, ArrowRight, Check, AlertCircle } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'
import { getAppVersion } from '@/lib/app.version'
import { ApiRequestError, getErrorStatus } from '@/services/api.client'
import { systemService } from '@/services/system.service'
import { isUpdateAvailable, isMandatoryUpdate } from '@/lib/version.utils'
import { showToast } from '@/components/ui/feedback/feedback.service'
import {
  checkOtaUpdateManual,
  promptOtaRestart,
} from '@/components/ui/feedback/ota.update.checker'
import type { AppVersionInfo } from '@/types/api.types'

let hasCheckedUpdate = false
let dismissedInSession = false

export type LastUpdateCheckState = {
  status:
    | 'idle'
    | 'up-to-date'
    | 'native-available'
    | 'ota-ready'
    | 'unsupported'
    | 'error'
  message: string | null
}

type UpdateCheckListener = () => Promise<void>
const updateCheckListeners = new Set<UpdateCheckListener>()
const progressListeners = new Set<() => void>()
const resultListeners = new Set<() => void>()
let manualCheck: Promise<void> | null = null
let checking = false
let lastResult: LastUpdateCheckState = { status: 'idle', message: null }

const getChecking = () => checking
const subscribeChecking = (listener: () => void) => {
  progressListeners.add(listener)
  return () => {
    progressListeners.delete(listener)
  }
}
const getLastResult = () => lastResult
const subscribeResult = (listener: () => void) => {
  resultListeners.add(listener)
  return () => {
    resultListeners.delete(listener)
  }
}
const publishResult = (next: LastUpdateCheckState) => {
  lastResult = next
  resultListeners.forEach((listener) => listener())
}

export function useUpdateChecking() {
  return useSyncExternalStore(subscribeChecking, getChecking, getChecking)
}

export function useLastUpdateResult() {
  return useSyncExternalStore(subscribeResult, getLastResult, getLastResult)
}

export function triggerManualUpdateCheck(): Promise<void> {
  if (manualCheck) return manualCheck
  if (updateCheckListeners.size === 0) {
    return Promise.reject(new Error('Update checker unavailable'))
  }
  checking = true
  progressListeners.forEach((listener) => listener())
  manualCheck = Promise.all(
    [...updateCheckListeners].map((listener) => listener()),
  )
    .then(() => undefined)
    .finally(() => {
      manualCheck = null
      checking = false
      progressListeners.forEach((listener) => listener())
    })
  return manualCheck
}

function classifyUpdateError(
  error: unknown,
  phase: 'native' | 'ota',
): 'updateDenied' | 'updateNetworkError' | 'otaError' | 'versionApiError' {
  const status = getErrorStatus(error)
  if (status === 403) return 'updateDenied'
  if (
    (error instanceof ApiRequestError && error.status === undefined) ||
    (isAxiosError(error) && !error.response)
  ) {
    return 'updateNetworkError'
  }
  return phase === 'ota' ? 'otaError' : 'versionApiError'
}

export function AppUpdateModal() {
  const { t, i18n } = useTranslation()
  const { colors } = useTheme()
  const [versionInfo, setVersionInfo] = useState<AppVersionInfo | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [isMandatory, setIsMandatory] = useState(false)

  const [fadeAnim] = useState(() => new Animated.Value(0))
  const [scaleAnim] = useState(() => new Animated.Value(0.92))
  const [translateYAnim] = useState(() => new Animated.Value(15))

  const currentVersion = getAppVersion().version
  const isIos = Platform.OS === 'ios'

  useEffect(() => {
    if (hasCheckedUpdate || !currentVersion) return
    hasCheckedUpdate = true

    async function checkVersion() {
      if (!currentVersion) return
      try {
        const info = await systemService.getMobileAppVersion(Platform.OS)
        if (!info || !info.latest_version || !info.min_version) return

        const needsUpdate =
          isUpdateAvailable(currentVersion, info.latest_version) ||
          isUpdateAvailable(currentVersion, info.min_version)
        if (!needsUpdate) return

        const mandatory = isMandatoryUpdate(
          currentVersion,
          info.min_version,
          info.force_update,
        )
        setIsMandatory(mandatory)
        setVersionInfo(info)

        if (mandatory || !dismissedInSession) {
          setIsOpen(true)
        }
      } catch {
        return
      }
    }

    void checkVersion()
  }, [currentVersion])

  useEffect(() => {
    const handleManual = async () => {
      let phase: 'native' | 'ota' = 'native'
      try {
        if (!currentVersion) {
          const title = t('systemSettings.updateUnsupported')
          publishResult({ status: 'unsupported', message: title })
          showToast({
            type: 'info',
            message: t('systemSettings.nativeChecked'),
            title,
          })
          return
        }
        const info = await systemService.getMobileAppVersion(Platform.OS)
        if (!info?.latest_version || !info.min_version) {
          throw new Error('Invalid version response')
        }
        if (
          isUpdateAvailable(currentVersion, info.latest_version) ||
          isUpdateAvailable(currentVersion, info.min_version)
        ) {
          const mandatory = isMandatoryUpdate(
            currentVersion,
            info.min_version,
            info.force_update,
          )
          setIsMandatory(mandatory)
          setVersionInfo(info)
          setIsOpen(true)
          publishResult({
            status: 'native-available',
            message: `v${info.latest_version}`,
          })
          return
        }
        phase = 'ota'
        const ota = await checkOtaUpdateManual()
        if (ota.status === 'error') throw ota.error
        if (ota.status === 'unsupported') {
          const title = t('systemSettings.updateUnsupported')
          publishResult({ status: 'unsupported', message: title })
          showToast({
            type: 'info',
            title,
            message: t('systemSettings.nativeChecked'),
          })
        } else if (ota.status === 'downloaded') {
          const title = t('ota.updateReadyTitle')
          publishResult({ status: 'ota-ready', message: title })
          promptOtaRestart()
        } else {
          const title = i18n.t('appUpdate.latestVersionTitle')
          publishResult({ status: 'up-to-date', message: title })
          showToast({
            type: 'success',
            title,
            message: i18n.t('appUpdate.latestVersionMsg', {
              platform: isIos ? 'iOS' : 'Android',
              version: currentVersion,
            }),
          })
        }
      } catch (error) {
        const key = classifyUpdateError(error, phase)
        const title = t(`systemSettings.${key}`)
        publishResult({ status: 'error', message: title })
        showToast({
          type: 'error',
          title,
          message: t('systemSettings.retryHint'),
        })
      }
    }

    updateCheckListeners.add(handleManual)
    return () => {
      updateCheckListeners.delete(handleManual)
    }
  }, [currentVersion, i18n, isIos, t])

  useEffect(() => {
    if (isOpen) {
      fadeAnim.setValue(0)
      scaleAnim.setValue(0.92)
      translateYAnim.setValue(15)

      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 70,
          useNativeDriver: true,
        }),
        Animated.spring(translateYAnim, {
          toValue: 0,
          friction: 8,
          tension: 70,
          useNativeDriver: true,
        }),
      ]).start()
    }
  }, [isOpen, fadeAnim, scaleAnim, translateYAnim])

  if (!isOpen || !versionInfo) return null

  const handleDismiss = () => {
    if (isMandatory) return
    dismissedInSession = true
    setIsOpen(false)
  }

  const handleUpdateNow = async () => {
    const url = versionInfo.download_url
    const validScheme =
      typeof url === 'string' &&
      /^(https:\/\/|market:\/\/|itms-apps:\/\/)/i.test(url)
    if (!validScheme) {
      showToast({
        type: 'error',
        title: t('systemSettings.versionApiError'),
        message: t('systemSettings.storeUnavailable'),
      })
      return
    }
    try {
      const supported = await Linking.canOpenURL(url)
      if (!supported) throw new Error('Unsupported store URL')
      await Linking.openURL(url)
    } catch {
      showToast({
        type: 'error',
        title: t('systemSettings.versionApiError'),
        message: t('systemSettings.storeUnavailable'),
      })
    }
  }

  const currentLang = (i18n.language || 'vi').toLowerCase().startsWith('en')
    ? 'en'
    : 'vi'
  const releaseNotes =
    versionInfo.release_notes?.[currentLang] ||
    versionInfo.release_notes?.vi ||
    []

  const updateButtonText = isIos
    ? t('appUpdate.updateAppStore')
    : t('appUpdate.updateApk')

  return (
    <Modal
      visible={isOpen}
      transparent statusBarTranslucent
      animationType="none"
      onRequestClose={isMandatory ? () => {} : handleDismiss}
    >
      <SafeAreaView className="flex-1 justify-center items-center p-4">
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: 'rgba(15, 23, 42, 0.72)',
              opacity: fadeAnim,
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={isMandatory ? undefined : handleDismiss}
            className="flex-1"
          />
        </Animated.View>

        <Animated.View
          style={[
            {
              width: '100%',
              maxWidth: 360,
              backgroundColor: colors.surface,
              borderRadius: 28,
              paddingTop: 24,
              paddingBottom: 20,
              paddingHorizontal: 22,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: colors.border,
              shadowColor: colors.textPrimary,
              shadowOffset: { width: 0, height: 16 },
              shadowOpacity: 0.18,
              shadowRadius: 28,
              elevation: 16,
            },
            {
              opacity: fadeAnim,
              transform: [
                { scale: scaleAnim },
                { translateY: translateYAnim },
              ],
            },
          ]}
        >
          <View
            className={`w-16 h-16 rounded-full items-center justify-center mb-3.5 border ${
              isMandatory
                ? 'bg-errorSoft border-error/30'
                : 'bg-primarySoft border-primary/30'
            }`}
          >
            {isMandatory ? (
              <AlertCircle size={30} color={colors.error} />
            ) : (
              <Sparkles size={30} color={colors.primary} />
            )}
          </View>

          <View className="items-center mb-1">
            <View
              className={`px-2.5 py-1 rounded-full mb-2 flex-row items-center gap-1.5 ${
                isMandatory ? 'bg-errorSoft' : 'bg-primarySoft'
              }`}
            >
              <Text
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: isMandatory ? colors.error : colors.primary }}
              >
                {isMandatory
                  ? t('appUpdate.mandatoryUpdate')
                  : t('appUpdate.updateAvailable')}
              </Text>
              <View className="px-1.5 py-0.5 rounded bg-surface">
                <Text className="text-[10px] font-black text-textPrimary">
                  {isIos ? 'iOS' : 'Android'}
                </Text>
              </View>
            </View>

            <Text className="text-[19px] font-black text-textPrimary text-center">
              {t('appUpdate.upgradeTitle')}
            </Text>
          </View>

          <View className="flex-row items-center justify-center gap-2 my-2.5 px-3 py-1.5 rounded-xl bg-surfaceSubtle border border-border">
            <Text className="text-[12px] font-semibold text-textSecondary">
              v{currentVersion}
            </Text>
            <ArrowRight size={13} color={colors.textTertiary} />
            <Text className="text-[13px] font-black text-primary">
              v{versionInfo.latest_version}
            </Text>
          </View>

          <Text className="text-[12px] text-textSecondary text-center mb-3">
            {t('appUpdate.upgradeDesc')}
          </Text>

          {releaseNotes.length > 0 ? (
            <View className="w-full bg-surfaceSubtle border border-border rounded-2xl p-3 mb-4">
              <Text className="text-[11px] font-bold text-textPrimary uppercase tracking-wider mb-2">
                {t('appUpdate.whatsNew')}
              </Text>
              <ScrollView
                style={{ maxHeight: 110 }}
                showsVerticalScrollIndicator={false}
              >
                {releaseNotes.map((note, idx) => (
                  <View key={idx} className="flex-row items-start gap-2 mb-1.5">
                    <View className="mt-1 w-3.5 h-3.5 rounded-full bg-primarySoft items-center justify-center">
                      <Check size={9} color={colors.primary} />
                    </View>
                    <Text className="text-[12px] text-textSecondary flex-1 leading-snug">
                      {note}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            </View>
          ) : null}

          <View className="w-full gap-2">
            <TouchableOpacity
              className="w-full h-12 rounded-2xl items-center justify-center bg-primary"
              onPress={() => void handleUpdateNow()}
              activeOpacity={0.85}
            >
              <Text className="text-sm font-bold text-primaryForeground">
                {updateButtonText}
              </Text>
            </TouchableOpacity>

            {!isMandatory ? (
              <TouchableOpacity
                className="w-full h-11 rounded-2xl items-center justify-center bg-transparent"
                onPress={handleDismiss}
                activeOpacity={0.7}
              >
                <Text className="text-xs font-semibold text-textTertiary">
                  {t('appUpdate.maybeLater')}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </Animated.View>
      </SafeAreaView>
    </Modal>
  )
}
