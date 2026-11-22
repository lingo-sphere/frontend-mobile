// Component Toast thông báo nổi trên đầu màn hình với hiệu ứng chuyển động mượt mà
import React, { useState, useEffect, useRef } from 'react'
import {
  Text,
  View,
  TouchableOpacity,
  Animated,
  Easing,
  Platform,
  StyleSheet,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import {
  feedbackService,
  type ToastPayload,
  type ToastType,
} from '@/components/ui/feedback/feedback.service'

const TOAST_ICONS: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle2 size={18} color={theme.colors.success} />,
  error: <AlertCircle size={18} color={theme.colors.error} />,
  warning: <AlertTriangle size={18} color={theme.colors.warning} />,
  info: <Info size={18} color={theme.colors.info} />,
}

const TOAST_THEMES: Record<
  ToastType,
  { borderColor: string; iconBg: string }
> = {
  success: {
    borderColor: '#a7f3d0',
    iconBg: '#ecfdf5',
  },
  error: {
    borderColor: '#fecdd3',
    iconBg: '#fff1f2',
  },
  warning: {
    borderColor: '#fde68a',
    iconBg: '#fffbeb',
  },
  info: {
    borderColor: '#bae6fd',
    iconBg: '#f0f9ff',
  },
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    gap: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 8,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
})

export function AppToast() {
  const insets = useSafeAreaInsets()
  const [currentToast, setCurrentToast] = useState<ToastPayload | null>(null)
  const translateYAnim = useRef(new Animated.Value(-120)).current
  const opacityAnim = useRef(new Animated.Value(0)).current
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const dismiss = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    Animated.parallel([
      Animated.timing(translateYAnim, {
        toValue: -120,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setCurrentToast(null)
    })
  }

  useEffect(() => {
    const unsubscribe = feedbackService.subscribeToast((toast) => {
      if (timerRef.current) clearTimeout(timerRef.current)

      if (!toast) {
        dismiss()
        return
      }

      setCurrentToast(toast)
      translateYAnim.setValue(-120)
      opacityAnim.setValue(0)

      Animated.parallel([
        Animated.spring(translateYAnim, {
          toValue: 0,
          friction: 8,
          tension: 75,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start()

      timerRef.current = setTimeout(() => {
        dismiss()
      }, toast.durationMs ?? 2600)
    })

    return () => {
      unsubscribe()
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  if (!currentToast) return null

  const toastType = currentToast.type || 'info'
  const styleConfig = TOAST_THEMES[toastType]

  return (
    <Animated.View
      pointerEvents="box-none"
      className="absolute left-0 right-0 z-[9999] items-center px-4"
      style={{
        top: Math.max(insets.top, Platform.OS === 'android' ? 12 : 20),
        transform: [{ translateY: translateYAnim }],
        opacity: opacityAnim,
      }}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={dismiss}
        style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: styleConfig.borderColor }]}
      >
        <View
          style={[styles.iconBox, { backgroundColor: styleConfig.iconBg }]}
        >
          {TOAST_ICONS[toastType]}
        </View>

        <View className="flex-1 pr-1">
          {currentToast.title ? (
            <Text
              className="text-xs font-bold text-textPrimary leading-4 mb-0.5"
              numberOfLines={1}
            >
              {currentToast.title}
            </Text>
          ) : null}
          <Text
            className="text-[12px] font-semibold text-textSecondary leading-4"
            numberOfLines={2}
          >
            {currentToast.message}
          </Text>
        </View>

        <TouchableOpacity
          onPress={dismiss}
          className="w-7 h-7 rounded-full bg-surfaceSubtle items-center justify-center"
          activeOpacity={0.7}
        >
          <X size={13} color={theme.colors.textTertiary} />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  )
}
