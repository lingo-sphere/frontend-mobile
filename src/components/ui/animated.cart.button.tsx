// Nút bấm giỏ hàng trên thẻ khóa học có nền chuyển sắc, hiệu ứng nhấn đàn hồi và kích hoạt khóa học bay vào giỏ.
import { type RefObject, useEffect, useId, useRef, useState } from 'react'
import {
  Pressable,
  Text,
  View,
  type ViewInstance,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { ShoppingCart, Check, Plus } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'
import { MOTION_SCALE, MOTION_SPRING, useMotionReduced } from '@/components/ui/motion/motion.tokens'

interface AnimatedCartButtonProps {
  onPress: (sourceRef: RefObject<ViewInstance | null>) => unknown | Promise<unknown>
  isInCart?: boolean
  variant?: 'icon' | 'pill'
  size?: number
  buttonSize?: number
  label?: string
  successLabel?: string
  style?: StyleProp<ViewStyle>
  disabled?: boolean
}

export function AnimatedCartButton({
  onPress,
  isInCart = false,
  variant = 'icon',
  size = 18,
  buttonSize = 42,
  label = '',
  successLabel = '',
  style,
  disabled = false,
}: AnimatedCartButtonProps) {
  const { t } = useTranslation()
  const { colors, isDark } = useTheme()
  const reducedMotion = useMotionReduced()
  const gradId = `cartBtnGrad-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const measureRef = useRef<ViewInstance>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pressScale = useSharedValue(1)
  const scale = useSharedValue(1)
  const burstProgress = useSharedValue(0)
  const [isSuccess, setIsSuccess] = useState(false)
  const [isBusy, setIsBusy] = useState(false)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const pressAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.get() }],
  }))

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }))

  const burstAnimatedStyle = useAnimatedStyle(() => {
    const progressValue = burstProgress.get()
    const burstScale = interpolate(progressValue, [0, 1], [0.58, 1.85], Extrapolation.CLAMP)
    const burstOpacity = interpolate(
      progressValue,
      [0, 0.2, 1],
      [0, 0.58, 0],
      Extrapolation.CLAMP,
    )
    return {
      opacity: burstOpacity,
      transform: [{ scale: burstScale }],
    }
  })

  const handlePress = async () => {
    if (disabled || isBusy) return

    if (isInCart) {
      if (!reducedMotion) {
        scale.set(
          withSequence(
            withTiming(0.9, { duration: 70, easing: Easing.out(Easing.quad) }),
            withSpring(1, { damping: 12, stiffness: 260 }),
          ),
        )
      }
      await onPress(measureRef)
      return
    }

    setIsBusy(true)
    if (!reducedMotion) {
      scale.set(
        withSequence(
          withTiming(0.78, { duration: 70, easing: Easing.out(Easing.quad) }),
          withSpring(1.26, { damping: 6.5, stiffness: 340, mass: 0.6 }),
          withSpring(1, { damping: 10, stiffness: 240 }),
        ),
      )

      burstProgress.set(0)
      burstProgress.set(
        withTiming(1, {
          duration: 440,
          easing: Easing.out(Easing.cubic),
        }),
      )
    }

    try {
      const outcome = await onPress(measureRef)
      if (outcome === false) {
        setIsBusy(false)
        return
      }
      setIsSuccess(true)
      timerRef.current = setTimeout(() => {
        setIsSuccess(false)
        setIsBusy(false)
      }, 1200)
    } catch {
      setIsBusy(false)
    }
  }

  const isHighlighted = isInCart || isSuccess
  const gradStart = isHighlighted
    ? isDark
      ? 'rgba(16, 185, 129, 0.24)'
      : '#ECFDF5'
    : isDark
      ? 'rgba(99, 102, 241, 0.24)'
      : '#F5F7FF'
  const gradEnd = isHighlighted
    ? isDark
      ? 'rgba(5, 150, 105, 0.14)'
      : '#D1FAE5'
    : isDark
      ? 'rgba(43, 53, 206, 0.14)'
      : '#E0E7FF'
  const borderColor = isHighlighted
    ? isDark
      ? 'rgba(52, 211, 153, 0.45)'
      : '#6EE7B7'
    : isDark
      ? 'rgba(129, 140, 248, 0.45)'
      : '#C7D2FE'
  const foregroundColor = isHighlighted
    ? isDark
      ? '#34D399'
      : '#059669'
    : isDark
      ? '#A5B4FC'
      : '#2B35CE'

  if (variant === 'pill') {
    return (
      <View ref={measureRef} collapsable={false} style={styles.pillContainer}>
        <Animated.View style={pressAnimatedStyle}>
          <Pressable
            onPress={handlePress}
            onPressIn={() => {
              if (!reducedMotion) {
                pressScale.set(withSpring(MOTION_SCALE.pressButton, MOTION_SPRING.snappy))
              }
            }}
            onPressOut={() => {
              if (!reducedMotion) {
                pressScale.set(withSpring(1, MOTION_SPRING.snappy))
              }
            }}
            disabled={disabled || isBusy}
            accessibilityRole="button"
            style={[
              styles.pillButton,
              {
                borderColor,
                shadowColor: isHighlighted ? '#10B981' : '#2B35CE',
              },
              style,
            ]}
          >
            <View style={styles.pillGradientClip} pointerEvents="none">
              <Svg width="100%" height="100%">
                <Defs>
                  <LinearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                    <Stop offset="0%" stopColor={gradStart} />
                    <Stop offset="100%" stopColor={gradEnd} />
                  </LinearGradient>
                </Defs>
                <Rect width="100%" height="100%" fill={`url(#${gradId})`} />
              </Svg>
            </View>
            <Animated.View style={[styles.pillContent, iconAnimatedStyle]}>
              <ShoppingCart
                size={size}
                color={foregroundColor}
                strokeWidth={2.25}
              />
              <Text style={[styles.pillText, { color: foregroundColor }]}>
                {isHighlighted
                  ? successLabel || t('courses.inCart', { defaultValue: 'Đã trong giỏ' })
                  : label || t('courses.addToCart', { defaultValue: 'Thêm vào giỏ' })}
              </Text>
            </Animated.View>
          </Pressable>
        </Animated.View>
      </View>
    )
  }

  return (
    <View ref={measureRef} collapsable={false} style={styles.iconContainer}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.burstRing,
          {
            width: buttonSize,
            height: buttonSize,
            borderRadius: Math.round(buttonSize * 0.34),
          },
          burstAnimatedStyle,
        ]}
      />
      <Animated.View style={pressAnimatedStyle}>
        <Pressable
          onPress={handlePress}
          onPressIn={() => {
            if (!reducedMotion) {
              pressScale.set(withSpring(MOTION_SCALE.pressIcon, MOTION_SPRING.snappy))
            }
          }}
          onPressOut={() => {
            if (!reducedMotion) {
              pressScale.set(withSpring(1, MOTION_SPRING.snappy))
            }
          }}
          disabled={disabled || isBusy}
          accessibilityRole="button"
          style={[
            styles.iconButton,
            {
              width: buttonSize,
              height: buttonSize,
              borderColor,
              shadowColor: isHighlighted ? '#10B981' : '#2B35CE',
            },
            style,
          ]}
        >
          <View style={styles.iconGradientClip} pointerEvents="none">
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor={gradStart} />
                  <Stop offset="100%" stopColor={gradEnd} />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" fill={`url(#${gradId})`} />
            </Svg>
            {!isDark ? <View style={styles.specularEdge} /> : null}
          </View>

          <Animated.View style={iconAnimatedStyle}>
            <ShoppingCart
              size={size}
              color={foregroundColor}
              strokeWidth={2.3}
            />
          </Animated.View>

          {isHighlighted ? (
            <View style={[styles.badgeSuccess, { borderColor: colors.surface }]}>
              <Check size={9} color="#ffffff" strokeWidth={3.5} />
            </View>
          ) : (
            <View style={[styles.badgeAdd, { borderColor: colors.surface }]}>
              <Plus size={9} color="#ffffff" strokeWidth={3.5} />
            </View>
          )}
        </Pressable>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  iconContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillContainer: {
    position: 'relative',
  },
  burstRing: {
    position: 'absolute',
    backgroundColor: 'rgba(16, 185, 129, 0.24)',
    borderWidth: 1.5,
    borderColor: '#10B981',
  },
  iconButton: {
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.3,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 4,
    position: 'relative',
  },
  iconGradientClip: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 14,
    overflow: 'hidden',
  },
  specularEdge: {
    position: 'absolute',
    top: 0,
    left: 4,
    right: 4,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
  pillButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1.4,
    position: 'relative',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  pillGradientClip: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 14.5,
    overflow: 'hidden',
  },
  pillContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '800',
  },
  badgeSuccess: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#10B981',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  badgeAdd: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#2B35CE',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
})
