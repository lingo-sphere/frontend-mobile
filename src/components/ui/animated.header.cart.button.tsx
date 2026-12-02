// Nút biểu tượng giỏ hàng trên thanh tiêu đề tự động đo tọa độ đích và rung lắc đón khóa học bay vào
import { useCallback, useEffect, useId, useRef } from 'react'
import {
  TouchableOpacity,
  View,
  type ViewInstance,
  Text,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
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
import { theme } from '@/styles/theme'

interface AnimatedHeaderCartButtonProps {
  count?: number
  onPress: () => void
  iconSize?: number
  iconColor?: string
  badgeColor?: string
  accessibilityLabel?: string
  style?: StyleProp<ViewStyle>
}

export function AnimatedHeaderCartButton({
  count = 0,
  onPress,
  iconSize = 18,
  iconColor = theme.colors.primary,
  badgeColor = theme.colors.primary,
  accessibilityLabel,
  style,
}: AnimatedHeaderCartButtonProps) {
  const targetId = useId()
  const measureRef = useRef<ViewInstance>(null)
  const prevCountRef = useRef(count)

  const catchScale = useSharedValue(1)
  const catchTranslateY = useSharedValue(0)
  const catchRotate = useSharedValue(0)
  const badgeScale = useSharedValue(1)
  const rippleProgress = useSharedValue(0)

  const playCatchAnimation = useCallback(() => {
    catchScale.set(
      withSequence(
        withTiming(0.82, { duration: 75, easing: Easing.out(Easing.quad) }),
        withSpring(1.28, { damping: 7, stiffness: 320, mass: 0.6 }),
        withSpring(1, { damping: 10, stiffness: 240, mass: 0.7 }),
      ),
    )

    catchTranslateY.set(
      withSequence(
        withTiming(5, { duration: 80, easing: Easing.out(Easing.quad) }),
        withSpring(-3, { damping: 8, stiffness: 280 }),
        withSpring(0, { damping: 12, stiffness: 220 }),
      ),
    )

    catchRotate.set(
      withSequence(
        withTiming(-15, { duration: 70 }),
        withTiming(12, { duration: 90 }),
        withTiming(-6, { duration: 80 }),
        withSpring(0, { damping: 10, stiffness: 260 }),
      ),
    )

    badgeScale.set(
      withSequence(
        withTiming(0.7, { duration: 60 }),
        withSpring(1.5, { damping: 6, stiffness: 340, mass: 0.55 }),
        withSpring(1, { damping: 10, stiffness: 240 }),
      ),
    )

    rippleProgress.set(0)
    rippleProgress.set(
      withTiming(1, {
        duration: 460,
        easing: Easing.out(Easing.cubic),
      }),
    )
  }, [badgeScale, catchRotate, catchScale, catchTranslateY, rippleProgress])

  useEffect(() => {
    if (count > prevCountRef.current) {
      badgeScale.set(
        withSequence(
          withSpring(1.38, { damping: 7, stiffness: 320, mass: 0.6 }),
          withSpring(1, { damping: 10, stiffness: 240 }),
        ),
      )
    }
    prevCountRef.current = count
  }, [badgeScale, count])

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
    const scale = interpolate(progressValue, [0, 1], [0.7, 1.9], Extrapolation.CLAMP)
    const opacity = interpolate(
      progressValue,
      [0, 0.15, 1],
      [0, 0.75, 0],
      Extrapolation.CLAMP,
    )
    return {
      opacity,
      transform: [{ scale }],
    }
  })

  return (
    <View ref={measureRef} collapsable={false} style={styles.wrapper}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.ripple,
          { borderColor: badgeColor },
          rippleAnimatedStyle,
        ]}
      />
      <TouchableOpacity
        onPress={onPress}
        style={[styles.button, style]}
        activeOpacity={0.75}
        accessibilityLabel={accessibilityLabel}
      >
        <Animated.View style={iconAnimatedStyle}>
          <ShoppingCart size={iconSize} color={iconColor} strokeWidth={2.2} />
        </Animated.View>

        {count > 0 ? (
          <Animated.View
            style={[
              styles.badge,
              { backgroundColor: badgeColor },
              badgeAnimatedStyle,
            ]}
          >
            <Text style={styles.badgeText}>{count}</Text>
          </Animated.View>
        ) : null}
      </TouchableOpacity>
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
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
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
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#ffffff',
  },
})
