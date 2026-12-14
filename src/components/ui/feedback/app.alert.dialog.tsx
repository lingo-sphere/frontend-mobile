// Hộp thoại xác nhận và thông báo tùy chỉnh chạy trên UI thread Reanimated và hỗ trợ Dark Mode
import type React from 'react'
import { useCallback, useEffect, useState } from 'react'
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native'
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  HelpCircle,
  Trash2,
  LogOut,
} from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'
import type { ThemeColors } from '@/styles/theme'
import {
  feedbackService,
  type AlertPayload,
} from '@/components/ui/feedback/feedback.service'
import {
  MOTION_DURATION,
  MOTION_EASING,
  MOTION_SPRING,
  useMotionReduced,
} from '@/components/ui/motion/motion.tokens'

interface AlertVisuals {
  icon: React.ReactNode
  outerRingBg: string
  innerCircleBg: string
  borderColor: string
  confirmBtnBg: string
}

function resolveAlertVisuals(alert: AlertPayload, colors: ThemeColors): AlertVisuals {
  if (alert.icon) {
    const isDestructive = alert.variant === 'destructive'
    return {
      icon: alert.icon,
      outerRingBg: isDestructive ? 'rgba(225, 29, 72, 0.12)' : 'rgba(5, 150, 105, 0.12)',
      innerCircleBg: isDestructive ? 'rgba(225, 29, 72, 0.20)' : 'rgba(5, 150, 105, 0.20)',
      borderColor: isDestructive ? 'rgba(225, 29, 72, 0.28)' : 'rgba(5, 150, 105, 0.28)',
      confirmBtnBg: isDestructive ? colors.error : colors.primary,
    }
  }

  const title = (alert.title || '').toLowerCase()
  const message = (alert.message || '').toLowerCase()
  const text = `${title} ${message}`
  const isDestructive = alert.variant === 'destructive'

  const isExit =
    text.includes('rời') ||
    text.includes('thoát') ||
    text.includes('đăng xuất') ||
    text.includes('exit') ||
    text.includes('leave') ||
    text.includes('logout')

  const isDelete =
    text.includes('xóa') ||
    text.includes('delete') ||
    text.includes('remove') ||
    text.includes('bỏ lưu') ||
    text.includes('gỡ')

  if (isExit || isDelete || isDestructive) {
    return {
      icon: isExit ? (
        <LogOut size={26} color={colors.error} />
      ) : isDelete ? (
        <Trash2 size={26} color={colors.error} />
      ) : (
        <AlertTriangle size={26} color={colors.error} />
      ),
      outerRingBg: 'rgba(225, 29, 72, 0.10)',
      innerCircleBg: 'rgba(225, 29, 72, 0.18)',
      borderColor: 'rgba(225, 29, 72, 0.28)',
      confirmBtnBg: colors.error,
    }
  }

  if (alert.type === 'success') {
    return {
      icon: <CheckCircle2 size={26} color={colors.success} />,
      outerRingBg: 'rgba(16, 185, 129, 0.10)',
      innerCircleBg: 'rgba(16, 185, 129, 0.18)',
      borderColor: 'rgba(16, 185, 129, 0.28)',
      confirmBtnBg: colors.success,
    }
  }

  if (alert.type === 'error') {
    return {
      icon: <AlertCircle size={26} color={colors.error} />,
      outerRingBg: 'rgba(225, 29, 72, 0.10)',
      innerCircleBg: 'rgba(225, 29, 72, 0.18)',
      borderColor: 'rgba(225, 29, 72, 0.28)',
      confirmBtnBg: colors.error,
    }
  }

  if (alert.type === 'warning') {
    return {
      icon: <AlertTriangle size={26} color={colors.warning} />,
      outerRingBg: 'rgba(217, 119, 6, 0.10)',
      innerCircleBg: 'rgba(217, 119, 6, 0.18)',
      borderColor: 'rgba(217, 119, 6, 0.28)',
      confirmBtnBg: colors.warning,
    }
  }

  if (alert.type === 'info') {
    return {
      icon: <Info size={26} color={colors.info} />,
      outerRingBg: 'rgba(2, 132, 199, 0.10)',
      innerCircleBg: 'rgba(2, 132, 199, 0.18)',
      borderColor: 'rgba(2, 132, 199, 0.28)',
      confirmBtnBg: colors.primary,
    }
  }

  return {
    icon: <HelpCircle size={26} color={colors.primary} />,
    outerRingBg: 'rgba(79, 70, 229, 0.10)',
    innerCircleBg: 'rgba(79, 70, 229, 0.18)',
    borderColor: 'rgba(79, 70, 229, 0.25)',
    confirmBtnBg: colors.primary,
  }
}

export function AppAlertDialog() {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const reducedMotion = useMotionReduced()

  const [currentAlert, setCurrentAlert] = useState<AlertPayload | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)

  const opacity = useSharedValue(0)
  const scale = useSharedValue(0.92)
  const translateY = useSharedValue(12)

  const clearAlertState = useCallback(() => {
    setCurrentAlert(null)
    setIsProcessing(false)
  }, [])

  const dismiss = useCallback(() => {
    if (reducedMotion) {
      opacity.set(0)
      clearAlertState()
      return
    }
    scale.set(
      withTiming(0.94, {
        duration: MOTION_DURATION.fast,
        easing: MOTION_EASING.exit,
      }),
    )
    opacity.set(
      withTiming(
        0,
        {
          duration: MOTION_DURATION.fast,
          easing: MOTION_EASING.exit,
        },
        (finished) => {
          if (finished) {
            runOnJS(clearAlertState)()
          }
        },
      ),
    )
  }, [reducedMotion, opacity, scale, clearAlertState])

  useEffect(() => {
    const unsubscribe = feedbackService.subscribeAlert((alert) => {
      if (!alert) {
        dismiss()
        return
      }

      setCurrentAlert(alert)
      setIsProcessing(false)

      if (reducedMotion) {
        opacity.set(1)
        scale.set(1)
        translateY.set(0)
        return
      }

      opacity.set(0)
      scale.set(0.92)
      translateY.set(12)
      opacity.set(
        withTiming(1, {
          duration: MOTION_DURATION.normal,
          easing: MOTION_EASING.enter,
        }),
      )
      scale.set(withSpring(1, MOTION_SPRING.gentle))
      translateY.set(withSpring(0, MOTION_SPRING.gentle))
    })

    return () => {
      unsubscribe()
    }
  }, [dismiss, reducedMotion, opacity, scale, translateY])

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }))

  const dialogStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }, { translateY: translateY.value }],
  }))

  if (!currentAlert) return null

  const alertType = currentAlert.type || 'info'
  const isConfirm = alertType === 'confirm'
  const visuals = resolveAlertVisuals(currentAlert, colors)
  const isStacked = currentAlert.buttonLayout === 'column'

  const handleConfirmPress = async () => {
    if (currentAlert.onConfirm) {
      try {
        setIsProcessing(true)
        await currentAlert.onConfirm()
      } finally {
        dismiss()
      }
      return
    }
    dismiss()
  }

  const handleCancelPress = () => {
    if (currentAlert.onCancel) {
      currentAlert.onCancel()
    }
    dismiss()
  }

  return (
    <Modal
      visible={Boolean(currentAlert)}
      transparent statusBarTranslucent
      animationType="none"
      onRequestClose={handleCancelPress}
    >
      <View className="flex-1 justify-center items-center p-5">
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: 'rgba(15, 23, 42, 0.62)' },
            backdropStyle,
          ]}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={isConfirm ? undefined : handleCancelPress}
            className="flex-1"
          />
        </Animated.View>

        <Animated.View
          style={[
            {
              width: '90%',
              maxWidth: 348,
              backgroundColor: colors.surface,
              borderRadius: 28,
              paddingTop: 28,
              paddingBottom: 22,
              paddingHorizontal: 20,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: colors.border,
              shadowColor: '#0f172a',
              shadowOffset: { width: 0, height: 16 },
              shadowOpacity: 0.16,
              shadowRadius: 28,
              elevation: 16,
            },
            dialogStyle,
          ]}
        >
          <View
            style={{
              width: 66,
              height: 66,
              borderRadius: 33,
              backgroundColor: visuals.outerRingBg,
              borderWidth: 1.5,
              borderColor: visuals.borderColor,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
            }}
          >
            <View
              style={{
                width: 46,
                height: 46,
                borderRadius: 23,
                backgroundColor: visuals.innerCircleBg,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {visuals.icon}
            </View>
          </View>

          <Text
            className="text-[17px] font-black text-textPrimary text-center mb-2 tracking-tight px-1"
            style={{ letterSpacing: -0.3 }}
          >
            {currentAlert.title}
          </Text>

          {currentAlert.message ? (
            <Text className="text-[13px] text-textSecondary text-center leading-relaxed mb-6 px-1 font-medium">
              {currentAlert.message}
            </Text>
          ) : (
            <View className="h-3" />
          )}

          {currentAlert.link && (
            <TouchableOpacity
              accessibilityRole="link"
              accessibilityLabel={currentAlert.link.label}
              onPress={() => void currentAlert.link?.onPress()}
              className="mb-5 min-h-11 w-full items-center justify-center rounded-xl bg-primarySoft px-3 py-2"
            >
              <Text className="text-center text-sm font-semibold text-primary underline">
                {currentAlert.link.label}
              </Text>
            </TouchableOpacity>
          )}
          {isConfirm ? (
            isStacked ? (
              <View className="w-full gap-2.5">
                <TouchableOpacity
                  className="w-full h-12 rounded-2xl items-center justify-center shadow-xs active:opacity-85"
                  style={{ backgroundColor: visuals.confirmBtnBg }}
                  onPress={handleConfirmPress}
                  disabled={isProcessing}
                  activeOpacity={0.85}
                >
                  {isProcessing ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text className="text-sm font-bold text-white">
                      {currentAlert.confirmText || t('common.confirm')}
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  className="w-full h-11 rounded-2xl bg-surfaceSubtle border border-border items-center justify-center active:opacity-70"
                  onPress={handleCancelPress}
                  disabled={isProcessing}
                  activeOpacity={0.7}
                >
                  <Text className="text-sm font-bold text-textPrimary">
                    {currentAlert.cancelText || t('common.cancel')}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View className="flex-row items-center gap-2.5 w-full">
                <TouchableOpacity
                  className="flex-1 h-12 rounded-2xl border border-border bg-surfaceSubtle items-center justify-center active:opacity-75"
                  onPress={handleCancelPress}
                  disabled={isProcessing}
                  activeOpacity={0.75}
                >
                  <Text
                    className="text-[13px] font-bold text-textPrimary text-center px-1"
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.85}
                  >
                    {currentAlert.cancelText || t('common.cancel')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  className="flex-1 h-12 rounded-2xl items-center justify-center shadow-xs active:opacity-85"
                  style={{ backgroundColor: visuals.confirmBtnBg }}
                  onPress={handleConfirmPress}
                  disabled={isProcessing}
                  activeOpacity={0.85}
                >
                  {isProcessing ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text
                      className="text-[13px] font-bold text-white text-center px-1"
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.85}
                    >
                      {currentAlert.confirmText || t('common.confirm')}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            )
          ) : (
            <View className="w-full">
              <TouchableOpacity
                className="w-full h-12 rounded-2xl items-center justify-center shadow-xs active:opacity-85"
                style={{ backgroundColor: visuals.confirmBtnBg }}
                onPress={handleConfirmPress}
                disabled={isProcessing}
                activeOpacity={0.85}
              >
                {isProcessing ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text className="text-sm font-bold text-white">
                    {currentAlert.confirmText || t('common.ok')}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>
      </View>
    </Modal>
  )
}
