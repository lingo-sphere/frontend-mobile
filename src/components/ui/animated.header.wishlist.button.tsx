// Nút biểu tượng yêu thích trên thanh tiêu đề có nền chuyển sắc, hiệu ứng nhịp tim đón khóa học và huy hiệu nổi bật.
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
import { Heart } from 'lucide-react-native'
import { measureViewCenter } from '@/stores/cart.fly.store'
import {
  registerWishlistTarget,
  setActiveWishlistTarget,
  unregisterWishlistTarget,
} from '@/stores/wishlist.fly.store'
import { useTheme } from '@/contexts/theme.context'
import { MOTION_SCALE, MOTION_SPRING, useMotionReduced } from '@/components/ui/motion/motion.tokens'

interface AnimatedHeaderWishlistButtonProps {
  count?: number
  onPress: () => void
  iconSize?: number
  accessibilityLabel?: string
  style?: StyleProp<ViewStyle>
}

export function AnimatedHeaderWishlistButton({
  count = 0,
  onPress,
  iconSize = 19,
  accessibilityLabel,
  style,
}: AnimatedHeaderWishlistButtonProps) {
  const targetId = useId()
  const gradId = `wishlistBtnGrad-${targetId.replace(/[^a-zA-Z0-9]/g, '')}`
  const { colors, isDark } = useTheme()
  const reducedMotion = useMotionReduced()
  const measureRef = useRef<ViewInstance>(null)
  const prevCountRef = useRef(count)

  const pressScale = useSharedValue(1)
  const catchScale = useSharedValue(1)
  const catchRotate = useSharedValue(0)
  const badgeScale = useSharedValue(1)
  const rippleProgress = useSharedValue(0)

  const hasItems = count > 0
  const formattedCount = count > 99 ? '99+' : String(count)

  const playCatchAnimation = useCallback(() => {
    if (reducedMotion) return

    catchScale.set(
      withSequence(
        withTiming(0.8, { duration: 65, easing: Easing.out(Easing.quad) }),
        withSpring(1.34, { damping: 6, stiffness: 360, mass: 0.55 }),
        withSpring(0.95, { damping: 10, stiffness: 280 }),
        withSpring(1.12, { damping: 9, stiffness: 300 }),
        withSpring(1, { damping: 12, stiffness: 240 }),
      ),
    )

    catchRotate.set(
      withSequence(
        withTiming(-14, { duration: 65 }),
        withTiming(11, { duration: 85 }),
        withTiming(-5, { duration: 75 }),
        withSpring(0, { damping: 10, stiffness: 260 }),
      ),
    )

    badgeScale.set(
      withSequence(
        withTiming(0.68, { duration: 55 }),
        withSpring(1.48, { damping: 6, stiffness: 340, mass: 0.55 }),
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
  }, [badgeScale, catchRotate, catchScale, reducedMotion, rippleProgress])

  useEffect(() => {
    if (count > prevCountRef.current && !reducedMotion) {
      badgeScale.set(
        withSequence(
          withSpring(1.36, { damping: 7, stiffness: 320, mass: 0.6 }),
          withSpring(1, { damping: 10, stiffness: 240 }),
        ),
      )
    }
    prevCountRef.current = count
  }, [badgeScale, count, reducedMotion])

  useEffect(() => {
    registerWishlistTarget({
      id: targetId,
      measure: () => measureViewCenter(measureRef),
      triggerCatch: playCatchAnimation,
    })

    return () => {
      unregisterWishlistTarget(targetId)
    }
  }, [playCatchAnimation, targetId])

  useFocusEffect(
    useCallback(() => {
      setActiveWishlistTarget(targetId)
    }, [targetId]),
  )

  const buttonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.get() }],
  }))

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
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
      ? 'rgba(244, 63, 94, 0.26)'
      : '#FFF5F7'
    : isDark
      ? colors.surfaceSubtle
      : '#FFFFFF'
  const gradEnd = hasItems
    ? isDark
      ? 'rgba(225, 29, 72, 0.12)'
      : '#FFE4EC'
    : isDark
      ? colors.surface
      : '#F1F5F9'
  const borderColor = hasItems
    ? isDark
      ? 'rgba(251, 113, 133, 0.42)'
      : '#FECDD3'
    : isDark
      ? colors.border
      : '#E2E8F0'
  const iconColor = hasItems ? (isDark ? '#FB7185' : '#E11D48') : colors.textSecondary
  const iconFill = hasItems ? (isDark ? 'rgba(251, 113, 133, 0.35)' : '#FDA4AF') : 'transparent'

  return (
    <View ref={measureRef} collapsable={false} style={styles.wrapper}>
      <Animated.View
        pointerEvents="none"
        style={[styles.ripple, rippleAnimatedStyle]}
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
            {
              borderColor,
              shadowColor: hasItems ? '#F43F5E' : '#0F172A',
              shadowOpacity: hasItems ? (isDark ? 0.32 : 0.18) : isDark ? 0.2 : 0.06,
            },
            style,
          ]}
        >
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

          <Animated.View style={iconAnimatedStyle}>
            <Heart
              size={iconSize}
              color={iconColor}
              fill={iconFill}
              strokeWidth={2.2}
            />
          </Animated.View>

          {hasItems ? (
            <Animated.View
              style={[
                styles.badge,
                {
                  borderColor: colors.surface,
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
    width: 44,
    height: 44,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#F43F5E',
    backgroundColor: 'rgba(244, 63, 94, 0.16)',
  },
  button: {
    width: 44,
    height: 44,
    borderRadius: 15,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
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
    backgroundColor: '#F43F5E',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    shadowColor: '#E11D48',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.38,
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
