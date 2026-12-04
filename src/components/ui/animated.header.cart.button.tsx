// Nút biểu tượng giỏ hàng trên thanh tiêu đề hỗ trợ nền chuyển sắc, hiệu ứng nhấn đàn hồi và đón khóa học bay vào.
import { useCallback, useEffect, useId, useRef } from 'react'
import {
  Pressable,
  View,
  type ViewInstance,
  Text,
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
import { useFocusEffect } from 'expo-router'
import { ShoppingCart } from 'lucide-react-native'
import {
  measureViewCenter,
  registerCartTarget,
  setActiveCartTarget,
  unregisterCartTarget,
} from '@/stores/cart.fly.store'
import { useTheme } from '@/contexts/theme.context'
import { MOTION_SCALE, MOTION_SPRING, useMotionReduced } from '@/components/ui/motion/motion.tokens'
import { theme } from '@/styles/theme'

interface AnimatedHeaderCartButtonProps {
  count?: number
  onPress: () => void
  iconSize?: number
  iconColor?: string
  badgeColor?: string
  accessibilityLabel?: string
  variant?: 'default' | 'elevated'
  style?: StyleProp<ViewStyle>
}

export function AnimatedHeaderCartButton({
  count = 0,
  onPress,
  iconSize = 19,
  iconColor = theme.colors.primary,
  badgeColor = theme.colors.primary,
  accessibilityLabel,
  variant = 'default',
  style,
}: AnimatedHeaderCartButtonProps) {
  const targetId = useId()
  const gradId = `cartHeaderGrad-${targetId.replace(/[^a-zA-Z0-9]/g, '')}`
  const { colors, isDark } = useTheme()
  const reducedMotion = useMotionReduced()
  const measureRef = useRef<ViewInstance>(null)
  const prevCountRef = useRef(count)

  const pressScale = useSharedValue(1)
  const catchScale = useSharedValue(1)
  const catchTranslateY = useSharedValue(0)
  const catchRotate = useSharedValue(0)
  const badgeScale = useSharedValue(1)
  const rippleProgress = useSharedValue(0)

  const hasItems = count > 0
  const formattedCount = count > 99 ? '99+' : String(count)
  const isElevated = variant === 'elevated'

  const playCatchAnimation = useCallback(() => {
    if (reducedMotion) return

    catchScale.set(
      withSequence(
        withTiming(0.82, { duration: 70, easing: Easing.out(Easing.quad) }),
        withSpring(1.3, { damping: 6.5, stiffness: 340, mass: 0.58 }),
        withSpring(1, { damping: 10, stiffness: 240, mass: 0.7 }),
      ),
    )

    catchTranslateY.set(
      withSequence(
        withTiming(5, { duration: 75, easing: Easing.out(Easing.quad) }),
        withSpring(-3, { damping: 8, stiffness: 280 }),
        withSpring(0, { damping: 12, stiffness: 220 }),
      ),
    )

    catchRotate.set(
      withSequence(
        withTiming(-15, { duration: 65 }),
        withTiming(12, { duration: 85 }),
        withTiming(-6, { duration: 75 }),
        withSpring(0, { damping: 10, stiffness: 260 }),
      ),
    )

    badgeScale.set(
      withSequence(
        withTiming(0.68, { duration: 55 }),
        withSpring(1.5, { damping: 6, stiffness: 340, mass: 0.55 }),
        withSpring(1, { damping: 10, stiffness: 240 }),
      ),
    )

    rippleProgress.set(0)
    rippleProgress.set(
      withTiming(1, {
        duration: 480,
        easing: Easing.out(Easing.cubic),
      }),
    )
  }, [badgeScale, catchRotate, catchScale, catchTranslateY, reducedMotion, rippleProgress])

  useEffect(() => {
    if (count > prevCountRef.current && !reducedMotion) {
      badgeScale.set(
        withSequence(
          withSpring(1.38, { damping: 7, stiffness: 320, mass: 0.6 }),
          withSpring(1, { damping: 10, stiffness: 240 }),
        ),
      )
    }
    prevCountRef.current = count
  }, [badgeScale, count, reducedMotion])

  useEffect(() => {
    registerCartTarget({
      id: targetId,
      measure: () => measureViewCenter(measureRef),
      triggerCatch: playCatchAnimation,
    })

    return () => {
      unregisterCartTarget(targetId)
    }
  }, [playCatchAnimation, targetId])

  useFocusEffect(
    useCallback(() => {
      setActiveCartTarget(targetId)
    }, [targetId]),
  )

  const buttonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.get() }],
  }))

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: catchTranslateY.get() },
      { scale: catchScale.get() },
      { rotate: `${catchRotate.get()}deg` },
    ],
  }))

  const badgeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgeScale.get() }],
  }))

  const rippleAnimatedStyle = useAnimatedStyle(() => {
    const progressValue = rippleProgress.get()
    const scale = interpolate(progressValue, [0, 1], [0.75, 1.95], Extrapolation.CLAMP)
    const opacity = interpolate(
      progressValue,
      [0, 0.16, 1],
      [0, 0.72, 0],
      Extrapolation.CLAMP,
    )
    return {
      opacity,
      transform: [{ scale }],
    }
  })

  const gradStart = hasItems
    ? isDark
      ? 'rgba(99, 102, 241, 0.28)'
      : '#F5F7FF'
    : isDark
      ? colors.surfaceSubtle
      : '#FFFFFF'
  const gradEnd = hasItems
    ? isDark
      ? 'rgba(43, 53, 206, 0.16)'
      : '#E0E7FF'
    : isDark
      ? colors.surface
      : '#EEF2FF'
  const elevatedBorderColor = hasItems
    ? isDark
      ? 'rgba(129, 140, 248, 0.45)'
      : '#C7D2FE'
    : isDark
      ? colors.border
      : '#DBEAFE'

  return (
    <View ref={measureRef} collapsable={false} style={styles.wrapper}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.ripple,
          isElevated ? styles.rippleElevated : null,
          { borderColor: badgeColor },
          rippleAnimatedStyle,
        ]}
      />
      <Animated.View style={buttonAnimatedStyle}>
        <Pressable
          onPress={onPress}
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
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          style={[
            styles.button,
            isElevated
              ? [
                  styles.buttonElevated,
                  {
                    borderColor: elevatedBorderColor,
                    shadowColor: '#2B35CE',
                    shadowOpacity: hasItems ? (isDark ? 0.34 : 0.18) : isDark ? 0.2 : 0.08,
                  },
                ]
              : null,
            style,
          ]}
        >
          {isElevated ? (
            <View style={styles.gradientClip} pointerEvents="none">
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
          ) : null}

          <Animated.View style={iconAnimatedStyle}>
            <ShoppingCart size={iconSize} color={iconColor} strokeWidth={2.25} />
          </Animated.View>

          {hasItems ? (
            <Animated.View
              style={[
                styles.badge,
                {
                  backgroundColor: badgeColor,
                  borderColor: isElevated ? colors.surface : '#ffffff',
                  shadowColor: badgeColor,
                },
                badgeAnimatedStyle,
              ]}
            >
              <Text style={styles.badgeText}>{formattedCount}</Text>
            </Animated.View>
          ) : null}
        </Pressable>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ripple: {
    position: 'absolute',
    width: 42,
    height: 42,
    borderRadius: 15,
    borderWidth: 2,
    backgroundColor: 'rgba(43, 53, 206, 0.14)',
  },
  rippleElevated: {
    width: 44,
    height: 44,
    borderRadius: 16,
  },
  button: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  buttonElevated: {
    width: 44,
    height: 44,
    borderRadius: 15,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 4,
  },
  gradientClip: {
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
  badge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.36,
    shadowRadius: 4,
    elevation: 5,
  },
  badgeText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -0.2,
  },
})
