// Component Toast thông báo nổi trên đầu màn hình với hiệu ứng chuyển động mượt mà
import React, { useState, useEffect, useRef } from 'react'
import {
  Text,
  View,
  TouchableOpacity,
  Animated,
  Easing,
  Platform,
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

const TOAST_STYLES: Record<
  ToastType,
  { bg: string; border: string; iconBg: string }
> = {
  success: {
    bg: '#ffffff',
    border: 'border-emerald-200/80',
    iconBg: 'bg-emerald-50',
  },
  error: {
    bg: '#ffffff',
    border: 'border-rose-200/80',
    iconBg: 'bg-rose-50',
  },
  warning: {
    bg: '#ffffff',
    border: 'border-amber-200/80',
    iconBg: 'bg-amber-50',
  },
  info: {
    bg: '#ffffff',
    border: 'border-sky-200/80',
    iconBg: 'bg-sky-50',
  },
}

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
  const styleConfig = TOAST_STYLES[toastType]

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
        className={`w-full max-w-[420px] flex-row items-center p-3 rounded-2xl bg-surface border ${styleConfig.border} shadow-xl shadow-black/10 gap-3`}
      >
        <View
          className={`w-9 h-9 rounded-xl items-center justify-center ${styleConfig.iconBg}`}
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
