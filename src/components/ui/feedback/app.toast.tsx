// Component Toast thông báo nổi chạy trên UI thread Reanimated hỗ trợ Dark Mode và Reduce Motion
import type React from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Text,
  View,
  TouchableOpacity,
  Platform,
  StyleSheet,
} from 'react-native'
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import {
  feedbackService,
  type ToastPayload,
  type ToastType,
} from '@/components/ui/feedback/feedback.service'
import {
  MOTION_DURATION,
  MOTION_EASING,
  MOTION_SPRING,
  useMotionReduced,
} from '@/components/ui/motion/motion.tokens'

const TOAST_ACCENTS: Record<
  ToastType,
  {
    color: string
    lightBorder: string
    lightIconBg: string
    darkBorder: string
    darkIconBg: string
  }
> = {
  success: {
    color: '#10B981',
    lightBorder: '#A7F3D0',
    lightIconBg: '#ECFDF5',
    darkBorder: 'rgba(16, 185, 129, 0.35)',
    darkIconBg: 'rgba(16, 185, 129, 0.18)',
  },
  error: {
    color: '#E11D48',
    lightBorder: '#FECDD3',
    lightIconBg: '#FFF1F2',
    darkBorder: 'rgba(244, 63, 94, 0.35)',
    darkIconBg: 'rgba(244, 63, 94, 0.18)',
  },
  warning: {
    color: '#D97706',
    lightBorder: '#FDE68A',
    lightIconBg: '#FFFBEB',
    darkBorder: 'rgba(245, 158, 11, 0.35)',
    darkIconBg: 'rgba(245, 158, 11, 0.18)',
  },
  info: {
    color: '#0284C7',
    lightBorder: '#BAE6FD',
    lightIconBg: '#F0F9FF',
    darkBorder: 'rgba(14, 165, 233, 0.35)',
    darkIconBg: 'rgba(14, 165, 233, 0.18)',
  },
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 400,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 6,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
})

function renderToastIcon(type: ToastType, color: string): React.ReactNode {
  if (type === 'success') return <CheckCircle2 size={17} color={color} />
  if (type === 'error') return <AlertCircle size={17} color={color} />
  if (type === 'warning') return <AlertTriangle size={17} color={color} />
  return <Info size={17} color={color} />
}

export function AppToast() {
  const insets = useSafeAreaInsets()
  const { colors, isDark } = useTheme()
  const reducedMotion = useMotionReduced()

  const [currentToast, setCurrentToast] = useState<ToastPayload | null>(null)
  const translateY = useSharedValue(-90)
  const opacity = useSharedValue(0)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearToast = useCallback(() => {
    setCurrentToast(null)
  }, [])

  const dismiss = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    if (reducedMotion) {
      translateY.set(-90)
      opacity.set(0)
      clearToast()
      return
    }
    translateY.set(
      withTiming(-90, {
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
            runOnJS(clearToast)()
          }
        },
      ),
    )
  }, [reducedMotion, translateY, opacity, clearToast])

  useEffect(() => {
    const unsubscribe = feedbackService.subscribeToast((toast) => {
      if (timerRef.current) clearTimeout(timerRef.current)

      if (!toast) {
        dismiss()
        return
      }

      setCurrentToast(toast)

      if (reducedMotion) {
        translateY.set(0)
        opacity.set(1)
      } else {
        translateY.set(-90)
        opacity.set(0)
        translateY.set(withSpring(0, MOTION_SPRING.gentle))
        opacity.set(
          withTiming(1, {
            duration: MOTION_DURATION.fast,
            easing: MOTION_EASING.enter,
          }),
        )
      }

      timerRef.current = setTimeout(() => {
        dismiss()
      }, toast.durationMs ?? 2600)
    })

    return () => {
      unsubscribe()
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [dismiss, reducedMotion, translateY, opacity])

  const toastMotionStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }))

  if (!currentToast) return null

  const toastType = currentToast.type || 'info'
  const accent = TOAST_ACCENTS[toastType]

  return (
    <Animated.View
      pointerEvents="box-none"
      className="absolute left-0 right-0 z-[9999] items-center px-4"
      style={[
        { top: Math.max(insets.top, Platform.OS === 'android' ? 12 : 18) },
        toastMotionStyle,
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={dismiss}
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: isDark ? accent.darkBorder : accent.lightBorder,
          },
        ]}
      >
        <View
          style={[
            styles.iconBox,
            { backgroundColor: isDark ? accent.darkIconBg : accent.lightIconBg },
          ]}
        >
          {renderToastIcon(toastType, accent.color)}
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
          className="w-6 h-6 rounded-full bg-surfaceSubtle items-center justify-center"
          activeOpacity={0.7}
        >
          <X size={12} color={colors.textTertiary} />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  )
}
