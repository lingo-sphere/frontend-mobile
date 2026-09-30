// Hộp thoại Alert và Confirmation Dialog tùy chỉnh hiện đại với hiệu ứng chuyển động mượt mà
import React, { useState, useEffect, useRef } from 'react'
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  Animated,
  Easing,
  StyleSheet,
  ActivityIndicator,
} from 'react-native'
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  HelpCircle,
  Trash2,
  LogOut,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import {
  feedbackService,
  type AlertPayload,
} from '@/components/ui/feedback/feedback.service'

interface AlertVisuals {
  icon: React.ReactNode
  outerRingBg: string
  innerCircleBg: string
  borderColor: string
  confirmBtnBg: string
}

function resolveAlertVisuals(alert: AlertPayload): AlertVisuals {
  if (alert.icon) {
    const isDestructive = alert.variant === 'destructive'
    return {
      icon: alert.icon,
      outerRingBg: isDestructive ? 'rgba(244, 63, 94, 0.12)' : 'rgba(27, 122, 114, 0.12)',
      innerCircleBg: isDestructive ? 'rgba(244, 63, 94, 0.20)' : 'rgba(27, 122, 114, 0.20)',
      borderColor: isDestructive ? 'rgba(244, 63, 94, 0.28)' : 'rgba(27, 122, 114, 0.28)',
      confirmBtnBg: isDestructive ? '#f43f5e' : theme.colors.primary,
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

  if (isExit) {
    return {
      icon: <LogOut size={26} color="#f43f5e" />,
      outerRingBg: 'rgba(244, 63, 94, 0.10)',
      innerCircleBg: 'rgba(244, 63, 94, 0.18)',
      borderColor: 'rgba(244, 63, 94, 0.28)',
      confirmBtnBg: '#f43f5e',
    }
  }

  if (isDelete) {
    return {
      icon: <Trash2 size={26} color="#ef4444" />,
      outerRingBg: 'rgba(239, 68, 68, 0.10)',
      innerCircleBg: 'rgba(239, 68, 68, 0.18)',
      borderColor: 'rgba(239, 68, 68, 0.28)',
      confirmBtnBg: '#ef4444',
    }
  }

  if (alert.type === 'success') {
    return {
      icon: <CheckCircle2 size={26} color="#10b981" />,
      outerRingBg: 'rgba(16, 185, 129, 0.10)',
      innerCircleBg: 'rgba(16, 185, 129, 0.18)',
      borderColor: 'rgba(16, 185, 129, 0.28)',
      confirmBtnBg: '#10b981',
    }
  }

  if (alert.type === 'error' || (isDestructive && alert.type !== 'confirm')) {
    return {
      icon: <AlertCircle size={26} color="#ef4444" />,
      outerRingBg: 'rgba(239, 68, 68, 0.10)',
      innerCircleBg: 'rgba(239, 68, 68, 0.18)',
      borderColor: 'rgba(239, 68, 68, 0.28)',
      confirmBtnBg: '#ef4444',
    }
  }

  if (alert.type === 'warning') {
    return {
      icon: <AlertTriangle size={26} color="#f59e0b" />,
      outerRingBg: 'rgba(245, 158, 11, 0.10)',
      innerCircleBg: 'rgba(245, 158, 11, 0.18)',
      borderColor: 'rgba(245, 158, 11, 0.28)',
      confirmBtnBg: '#f59e0b',
    }
  }

  if (alert.type === 'info') {
    return {
      icon: <Info size={26} color="#0284c7" />,
      outerRingBg: 'rgba(2, 132, 199, 0.10)',
      innerCircleBg: 'rgba(2, 132, 199, 0.18)',
      borderColor: 'rgba(2, 132, 199, 0.28)',
      confirmBtnBg: theme.colors.primary,
    }
  }

  if (isDestructive) {
    return {
      icon: <AlertTriangle size={26} color="#f43f5e" />,
      outerRingBg: 'rgba(244, 63, 94, 0.10)',
      innerCircleBg: 'rgba(244, 63, 94, 0.18)',
      borderColor: 'rgba(244, 63, 94, 0.28)',
      confirmBtnBg: '#f43f5e',
    }
  }

  return {
    icon: <HelpCircle size={26} color={theme.colors.primary} />,
    outerRingBg: 'rgba(27, 122, 114, 0.10)',
    innerCircleBg: 'rgba(27, 122, 114, 0.18)',
    borderColor: 'rgba(27, 122, 114, 0.25)',
    confirmBtnBg: theme.colors.primary,
  }
}

export function AppAlertDialog() {
  const [currentAlert, setCurrentAlert] = useState<AlertPayload | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const fadeAnim = useRef(new Animated.Value(0)).current
  const scaleAnim = useRef(new Animated.Value(0.9)).current
  const translateYAnim = useRef(new Animated.Value(12)).current

  const dismiss = (callback?: () => void) => {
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
      setCurrentAlert(null)
      setIsProcessing(false)
      callback?.()
    })
  }

  useEffect(() => {
    const unsubscribe = feedbackService.subscribeAlert((alert) => {
      if (!alert) {
        dismiss()
        return
      }

      setCurrentAlert(alert)
      setIsProcessing(false)
      fadeAnim.setValue(0)
      scaleAnim.setValue(0.9)
      translateYAnim.setValue(12)

      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 75,
          useNativeDriver: true,
        }),
        Animated.spring(translateYAnim, {
          toValue: 0,
          friction: 8,
          tension: 75,
          useNativeDriver: true,
        }),
      ]).start()
    })

    return () => {
      unsubscribe()
    }
  }, [])

  if (!currentAlert) return null

  const alertType = currentAlert.type || 'info'
  const isConfirm = alertType === 'confirm'
  const visuals = resolveAlertVisuals(currentAlert)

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
      transparent
      animationType="none"
      onRequestClose={handleCancelPress}
    >
      <View className="flex-1 justify-center items-center p-5">
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: 'rgba(15, 23, 42, 0.62)',
              opacity: fadeAnim,
            },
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
              backgroundColor: '#ffffff',
              borderRadius: 28,
              paddingTop: 28,
              paddingBottom: 22,
              paddingHorizontal: 20,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: 'rgba(226, 232, 240, 0.85)',
              shadowColor: '#0f172a',
              shadowOffset: { width: 0, height: 16 },
              shadowOpacity: 0.16,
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
                      {currentAlert.confirmText || 'Xác nhận'}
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
                    {currentAlert.cancelText || 'Hủy'}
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
                    {currentAlert.cancelText || 'Hủy'}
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
                      {currentAlert.confirmText || 'Xác nhận'}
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
                    {currentAlert.confirmText || 'Đồng ý'}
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
