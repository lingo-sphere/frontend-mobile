// Component modal thông báo và điều hướng cập nhật phiên bản ứng dụng di động LingoSphere hỗ trợ cả iOS và Android
import { useEffect, useState } from 'react'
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
import Constants from 'expo-constants'
import { Sparkles, ArrowRight, Check, AlertCircle } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { theme } from '@/styles/theme'
import { systemService } from '@/services/system.service'
import { isUpdateAvailable, isMandatoryUpdate } from '@/lib/version.utils'
import { showAlert } from '@/components/ui/feedback/feedback.service'
import { checkOtaUpdateManual } from '@/components/ui/feedback/ota.update.checker'
import type { AppVersionInfo } from '@/types/api.types'

let hasCheckedUpdate = false
let dismissedInSession = false

type UpdateCheckListener = () => void
const updateCheckListeners = new Set<UpdateCheckListener>()

export function triggerManualUpdateCheck(): void {
  updateCheckListeners.forEach((listener) => listener())
}

export function AppUpdateModal() {
  const { i18n } = useTranslation()
  const [versionInfo, setVersionInfo] = useState<AppVersionInfo | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [isMandatory, setIsMandatory] = useState(false)

  const [fadeAnim] = useState(() => new Animated.Value(0))
  const [scaleAnim] = useState(() => new Animated.Value(0.92))
  const [translateYAnim] = useState(() => new Animated.Value(15))

  const currentVersion = Constants.expoConfig?.version || '1.0.0'
  const isIos = Platform.OS === 'ios'

  useEffect(() => {
    if (hasCheckedUpdate) return
    hasCheckedUpdate = true

    async function checkVersion() {
      try {
        const info = await systemService.getMobileAppVersion(Platform.OS)
        if (!info || !info.latest_version) return

        const needsUpdate = isUpdateAvailable(currentVersion, info.latest_version)
        if (!needsUpdate) return

        const mandatory = isMandatoryUpdate(currentVersion, info.min_version, info.force_update)
        setIsMandatory(mandatory)
        setVersionInfo(info)

        if (mandatory || !dismissedInSession) {
          setIsOpen(true)
        }
      } catch {
        return
      }
    }

    checkVersion()
  }, [currentVersion])

  useEffect(() => {
    const handleManual = async () => {
      try {
        let needsNativeUpdate = false
        let info: AppVersionInfo | null = null

        try {
          info = await systemService.getMobileAppVersion(Platform.OS)
          if (info && info.latest_version) {
            needsNativeUpdate = isUpdateAvailable(currentVersion, info.latest_version)
          }
        } catch {
          // Backend API Gateway chua co endpoint app-version, tiep tuc kiem tra OTA
        }

        if (needsNativeUpdate && info) {
          const mandatory = isMandatoryUpdate(currentVersion, info.min_version, info.force_update)
          setIsMandatory(mandatory)
          setVersionInfo(info)
          setIsOpen(true)
          return
        }

        const hasOta = await checkOtaUpdateManual()
        if (!hasOta) {
          showAlert({
            title: i18n.language?.startsWith('en') ? 'Latest Version' : 'Phiên bản mới nhất',
            message: i18n.language?.startsWith('en')
              ? `You are using the latest version of LingoSphere on ${isIos ? 'iOS' : 'Android'} (v${currentVersion}).`
              : `Bạn đang sử dụng phiên bản mới nhất của LingoSphere trên ${isIos ? 'iOS' : 'Android'} (v${currentVersion}).`,
            type: 'success',
          })
        }
      } catch {
        showAlert({
          title: i18n.language?.startsWith('en') ? 'Network Error' : 'Lỗi kết nối',
          message: i18n.language?.startsWith('en')
            ? 'Unable to check for updates. Please try again later.'
            : 'Không thể kiểm tra bản cập nhật lúc này. Vui lòng thử lại sau.',
          type: 'error',
        })
      }
    }

    updateCheckListeners.add(handleManual)
    return () => {
      updateCheckListeners.delete(handleManual)
    }
  }, [currentVersion, i18n.language, isIos])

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

  const targetDownloadUrl = isIos
    ? versionInfo.store_urls?.ios || versionInfo.download_url
    : versionInfo.store_urls?.android || versionInfo.download_url

  const fallbackUrl = isIos
    ? 'https://testflight.apple.com'
    : 'https://github.com/lingo-sphere/backend/releases'

  const handleUpdateNow = async () => {
    try {
      const supported = await Linking.canOpenURL(targetDownloadUrl)
      if (supported) {
        await Linking.openURL(targetDownloadUrl)
      } else {
        await Linking.openURL(fallbackUrl)
      }
    } catch {
      await Linking.openURL(fallbackUrl)
    }
  }

  const handleDismiss = () => {
    if (isMandatory) return

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 160,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 0.94,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start(() => {
      dismissedInSession = true
      setIsOpen(false)
    })
  }

  const currentLang = (i18n.language || 'vi').toLowerCase().startsWith('en') ? 'en' : 'vi'
  const releaseNotes = versionInfo.release_notes?.[currentLang] || versionInfo.release_notes?.vi || []

  const updateButtonText = isIos
    ? currentLang === 'vi' ? 'Cập nhật qua App Store' : 'Update on App Store'
    : currentLang === 'vi' ? 'Cập nhật ngay (APK)' : 'Update Now (APK)'

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="none"
      onRequestClose={isMandatory ? () => {} : handleDismiss}
    >
      <View className="flex-1 justify-center items-center p-4">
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
              backgroundColor: theme.colors.surface,
              borderRadius: 28,
              paddingTop: 24,
              paddingBottom: 20,
              paddingHorizontal: 22,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: theme.colors.border,
              shadowColor: '#0f172a',
              shadowOffset: { width: 0, height: 16 },
              shadowOpacity: 0.18,
              shadowRadius: 28,
              elevation: 16,
            },
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }, { translateY: translateYAnim }],
            },
          ]}
        >
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: isMandatory ? 'rgba(239, 68, 68, 0.12)' : 'rgba(32, 138, 239, 0.12)',
              borderWidth: 1.5,
              borderColor: isMandatory ? 'rgba(239, 68, 68, 0.28)' : 'rgba(32, 138, 239, 0.28)',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 14,
            }}
          >
            {isMandatory ? (
              <AlertCircle size={30} color={theme.colors.error} />
            ) : (
              <Sparkles size={30} color={theme.colors.primary} />
            )}
          </View>

          <View className="items-center mb-1">
            <View
              className="px-2.5 py-1 rounded-full mb-2 flex-row items-center gap-1.5"
              style={{
                backgroundColor: isMandatory ? 'rgba(239, 68, 68, 0.1)' : 'rgba(32, 138, 239, 0.1)',
              }}
            >
              <Text
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: isMandatory ? theme.colors.error : theme.colors.primary }}
              >
                {isMandatory
                  ? currentLang === 'vi' ? 'Bắt buộc cập nhật' : 'Mandatory Update'
                  : currentLang === 'vi' ? 'Có bản cập nhật mới' : 'Update Available'}
              </Text>
              <View className="px-1.5 py-0.5 rounded bg-white/70">
                <Text className="text-[10px] font-black text-slate-700">
                  {isIos ? 'iOS' : 'Android'}
                </Text>
              </View>
            </View>

            <Text className="text-[19px] font-black text-textPrimary text-center">
              {currentLang === 'vi' ? 'Nâng cấp LingoSphere' : 'Update LingoSphere'}
            </Text>
          </View>

          <View className="flex-row items-center justify-center gap-2 my-2.5 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200/80">
            <Text className="text-[12px] font-semibold text-slate-500">
              v{currentVersion}
            </Text>
            <ArrowRight size={13} color="#64748b" />
            <Text
              className="text-[13px] font-black"
              style={{ color: theme.colors.primary }}
            >
              v{versionInfo.latest_version}
            </Text>
          </View>

          <Text className="text-[12px] text-textSecondary text-center mb-3">
            {currentLang === 'vi'
              ? 'Trải nghiệm những tính năng mới nhất và cải thiện hiệu suất học tập của bạn.'
              : 'Enjoy new features, bug fixes, and improved learning performance.'}
          </Text>

          {releaseNotes.length > 0 ? (
            <View className="w-full bg-slate-50 border border-slate-200/70 rounded-2xl p-3 mb-4">
              <Text className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-2">
                {currentLang === 'vi' ? 'Nội dung cập nhật:' : "What's new:"}
              </Text>
              <ScrollView style={{ maxHeight: 110 }} showsVerticalScrollIndicator={false}>
                {releaseNotes.map((note, idx) => (
                  <View key={idx} className="flex-row items-start gap-2 mb-1.5">
                    <View className="mt-1 w-3.5 h-3.5 rounded-full bg-primary/10 items-center justify-center">
                      <Check size={9} color={theme.colors.primary} />
                    </View>
                    <Text className="text-[12px] text-slate-600 flex-1 leading-snug">
                      {note}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            </View>
          ) : null}

          <View className="w-full gap-2">
            <TouchableOpacity
              className="w-full h-12 rounded-2xl items-center justify-center shadow-xs"
              style={{ backgroundColor: theme.colors.primary }}
              onPress={handleUpdateNow}
              activeOpacity={0.85}
            >
              <Text className="text-sm font-bold text-white">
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
                  {currentLang === 'vi' ? 'Để sau' : 'Maybe Later'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </Animated.View>
      </View>
    </Modal>
  )
}
