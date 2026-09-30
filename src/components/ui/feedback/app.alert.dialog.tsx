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
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import {
  feedbackService,
  type AlertPayload,
  type AlertType,
} from '@/components/ui/feedback/feedback.service'

const ALERT_CONFIGS: Record<
  AlertType,
  {
    icon: (isDestructive?: boolean) => React.ReactNode
    badgeBg: string
    badgeBorder: string
    confirmBg: string
  }
> = {
  success: {
    icon: () => <CheckCircle2 size={26} color={theme.colors.success} />,
    badgeBg: 'bg-emerald-50',
    badgeBorder: 'border-emerald-200/60',
    confirmBg: 'bg-emerald-600',
  },
  error: {
    icon: () => <AlertCircle size={26} color={theme.colors.error} />,
    badgeBg: 'bg-rose-50',
    badgeBorder: 'border-rose-200/60',
    confirmBg: 'bg-rose-600',
  },
  warning: {
    icon: () => <AlertTriangle size={26} color={theme.colors.warning} />,
    badgeBg: 'bg-amber-50',
    badgeBorder: 'border-amber-200/60',
    confirmBg: 'bg-amber-600',
  },
  info: {
    icon: () => <Info size={26} color={theme.colors.info} />,
    badgeBg: 'bg-sky-50',
    badgeBorder: 'border-sky-200/60',
    confirmBg: 'bg-primary',
  },
  confirm: {
    icon: (isDestructive?: boolean) =>
      isDestructive ? (
        <Trash2 size={26} color={theme.colors.error} />
      ) : (
        <HelpCircle size={26} color={theme.colors.primary} />
      ),
    badgeBg: 'bg-primarySoft',
    badgeBorder: 'border-primary/20',
    confirmBg: 'bg-primary',
  },
}

export function AppAlertDialog() {
  const [currentAlert, setCurrentAlert] = useState<AlertPayload | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const fadeAnim = useRef(new Animated.Value(0)).current
  const scaleAnim = useRef(new Animated.Value(0.92)).current
  const translateYAnim = useRef(new Animated.Value(15)).current

  const dismiss = (callback?: () => void) => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 170,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 0.94,
        duration: 170,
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
    })

    return () => {
      unsubscribe()
    }
  }, [])

  if (!currentAlert) return null

  const alertType = currentAlert.type || 'info'
  const isDestructive = currentAlert.variant === 'destructive'
  const config = ALERT_CONFIGS[alertType]
  const isConfirm = alertType === 'confirm'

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
              backgroundColor: 'rgba(0, 0, 0, 0.65)',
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
          className="w-full max-w-[340px] bg-surface rounded-3xl p-6 border border-border shadow-2xl items-center"
          style={{
            opacity: fadeAnim,
            transform: [
              { scale: scaleAnim },
              { translateY: translateYAnim },
            ],
          }}
        >
          <View
            className={`w-14 h-14 rounded-2xl items-center justify-center border mb-4 ${
              isDestructive ? 'bg-rose-50 border-rose-200/60' : `${config.badgeBg} ${config.badgeBorder}`
            }`}
          >
            {config.icon(isDestructive)}
          </View>

          <Text className="text-base font-black text-textPrimary text-center mb-1.5 px-2">
            {currentAlert.title}
          </Text>

          {currentAlert.message ? (
            <Text className="text-xs text-textSecondary text-center leading-5 mb-5 px-1 font-medium">
              {currentAlert.message}
            </Text>
          ) : (
            <View className="h-2" />
          )}

          {isConfirm ? (
            <View className="flex-row items-center gap-2.5 w-full pt-1">
              <TouchableOpacity
                className="flex-1 py-3 px-4 rounded-xl border border-border bg-surfaceSubtle items-center justify-center active:opacity-75"
                onPress={handleCancelPress}
                disabled={isProcessing}
                activeOpacity={0.7}
              >
                <Text className="text-xs font-bold text-textSecondary">
                  {currentAlert.cancelText || 'Hủy'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                className={`flex-1 py-3 px-4 rounded-xl items-center justify-center shadow-xs active:opacity-85 ${
                  isDestructive ? 'bg-rose-600' : 'bg-primary'
                }`}
                onPress={handleConfirmPress}
                disabled={isProcessing}
                activeOpacity={0.85}
              >
                {isProcessing ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text className="text-xs font-bold text-white">
                    {currentAlert.confirmText || 'Xác nhận'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <View className="w-full pt-1">
              <TouchableOpacity
                className={`w-full py-3 px-4 rounded-xl items-center justify-center shadow-xs active:opacity-85 ${
                  isDestructive ? 'bg-rose-600' : config.confirmBg
                }`}
                onPress={handleConfirmPress}
                disabled={isProcessing}
                activeOpacity={0.85}
              >
                {isProcessing ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text className="text-xs font-bold text-white">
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
