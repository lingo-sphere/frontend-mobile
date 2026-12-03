// Công tắc chuyển trạng thái bật tắt có thumb trượt đàn hồi và chuyển màu nền mượt trên UI thread
import { useEffect } from 'react'
import { Pressable } from 'react-native'
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { useTheme } from '@/contexts/theme.context'
import {
  MOTION_DURATION,
  MOTION_EASING,
  MOTION_SPRING,
  useMotionReduced,
} from '@/components/ui/motion/motion.tokens'

export interface AnimatedSwitchProps {
  value: boolean
  onValueChange: (nextValue: boolean) => void
  disabled?: boolean
  activeColor?: string
  inactiveColor?: string
  accessibilityLabel?: string
}

const TRACK_WIDTH = 50
const TRACK_HEIGHT = 28
const THUMB_SIZE = 22
const TRACK_PADDING = 3
const TRAVEL_DISTANCE = TRACK_WIDTH - THUMB_SIZE - TRACK_PADDING * 2

export function AnimatedSwitch({
  value,
  onValueChange,
  disabled = false,
  activeColor,
  inactiveColor,
  accessibilityLabel,
}: AnimatedSwitchProps) {
  const { colors, isDark } = useTheme()
  const reducedMotion = useMotionReduced()

  const progress = useSharedValue(value ? 1 : 0)
  const pressScale = useSharedValue(1)

  const resolvedActive = activeColor ?? colors.primary
  const resolvedInactive = inactiveColor ?? (isDark ? '#334155' : '#CBD5E1')

  useEffect(() => {
    if (reducedMotion) {
      progress.set(value ? 1 : 0)
      return
    }
    progress.set(withSpring(value ? 1 : 0, MOTION_SPRING.toggle))
  }, [value, reducedMotion, progress])

  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [resolvedInactive, resolvedActive],
    ),
    transform: [{ scale: pressScale.value }],
  }))

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(progress.value, [0, 1], [0, TRAVEL_DISTANCE]) },
      { scale: interpolate(pressScale.value, [0.94, 1], [0.92, 1]) },
    ],
  }))

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      onPress={() => {
        if (!disabled) onValueChange(!value)
      }}
      onPressIn={() => {
        if (disabled || reducedMotion) return
        pressScale.set(
          withTiming(0.94, {
            duration: MOTION_DURATION.micro,
            easing: MOTION_EASING.standard,
          }),
        )
      }}
      onPressOut={() => {
        if (reducedMotion) {
          pressScale.set(1)
          return
        }
        pressScale.set(withSpring(1, MOTION_SPRING.snappy))
      }}
    >
      <Animated.View
        style={[
          {
            width: TRACK_WIDTH,
            height: TRACK_HEIGHT,
            borderRadius: TRACK_HEIGHT / 2,
            padding: TRACK_PADDING,
            justifyContent: 'center',
            opacity: disabled ? 0.5 : 1,
          },
          trackStyle,
        ]}
      >
        <Animated.View
          style={[
            {
              width: THUMB_SIZE,
              height: THUMB_SIZE,
              borderRadius: THUMB_SIZE / 2,
              backgroundColor: '#FFFFFF',
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.2,
              shadowRadius: 3,
              elevation: 3,
            },
            thumbStyle,
          ]}
        />
      </Animated.View>
    </Pressable>
  )
}
