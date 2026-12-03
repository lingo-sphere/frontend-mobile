// Thành phần khung Skeleton nhấp nháy êm và thanh tiến độ AnimatedProgressBar chạy trên UI thread
import { useEffect } from 'react'
import { View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native'
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import { useTheme } from '@/contexts/theme.context'
import {
  MOTION_DURATION,
  MOTION_EASING,
  useMotionReduced,
} from '@/components/ui/motion/motion.tokens'

export interface AnimatedSkeletonProps {
  width?: DimensionValue
  height: number
  borderRadius?: number
  style?: StyleProp<ViewStyle>
}

export function AnimatedSkeleton({
  width = '100%',
  height,
  borderRadius = 14,
  style,
}: AnimatedSkeletonProps) {
  const { isDark } = useTheme()
  const reducedMotion = useMotionReduced()
  const opacity = useSharedValue(0.55)

  useEffect(() => {
    if (reducedMotion) {
      opacity.set(0.65)
      return
    }
    opacity.set(
      withRepeat(
        withSequence(
          withTiming(1, {
            duration: MOTION_DURATION.shimmer,
            easing: MOTION_EASING.standard,
          }),
          withTiming(0.45, {
            duration: MOTION_DURATION.shimmer,
            easing: MOTION_EASING.standard,
          }),
        ),
        -1,
        false,
      ),
    )
    return () => {
      cancelAnimation(opacity)
    }
  }, [reducedMotion, opacity])

  const shimmerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }))

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: isDark ? '#1E293B' : '#E2E8F0',
        },
        style,
        shimmerStyle,
      ]}
    />
  )
}

export interface AnimatedProgressBarProps {
  percent: number
  height?: number
  fillColor?: string
  trackColor?: string
  borderRadius?: number
}

export function AnimatedProgressBar({
  percent,
  height = 8,
  fillColor,
  trackColor,
  borderRadius = 999,
}: AnimatedProgressBarProps) {
  const { colors } = useTheme()
  const reducedMotion = useMotionReduced()
  const clamped = Math.max(0, Math.min(100, percent))
  const widthProgress = useSharedValue(clamped)

  useEffect(() => {
    if (reducedMotion) {
      widthProgress.set(clamped)
      return
    }
    widthProgress.set(
      withTiming(clamped, {
        duration: MOTION_DURATION.moderate,
        easing: MOTION_EASING.enter,
      }),
    )
  }, [clamped, reducedMotion, widthProgress])

  const barStyle = useAnimatedStyle(() => ({
    width: `${widthProgress.value}%`,
  }))

  return (
    <View
      style={{
        height,
        borderRadius,
        backgroundColor: trackColor ?? colors.surfaceSubtle,
        overflow: 'hidden',
      }}
    >
      <Animated.View
        style={[
          {
            height: '100%',
            borderRadius,
            backgroundColor: fillColor ?? colors.primary,
          },
          barStyle,
        ]}
      />
    </View>
  )
}
