// Thành phần vùng nhấn có phản hồi co nhẹ và độ mờ chạy trên UI thread dùng chung cho nút và thẻ trên di động
import type React from 'react'
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import {
  MOTION_DURATION,
  MOTION_EASING,
  MOTION_SCALE,
  MOTION_SPRING,
  useMotionReduced,
} from '@/components/ui/motion/motion.tokens'

export interface AnimatedPressableProps extends Omit<PressableProps, 'style'> {
  children: React.ReactNode
  style?: StyleProp<ViewStyle>
  containerStyle?: StyleProp<ViewStyle>
  className?: string
  scaleTo?: number
  activeOpacity?: number
}

export function AnimatedPressable({
  children,
  style,
  containerStyle,
  className,
  scaleTo = MOTION_SCALE.pressButton,
  activeOpacity = 0.88,
  disabled,
  onPressIn,
  onPressOut,
  ...rest
}: AnimatedPressableProps) {
  const reducedMotion = useMotionReduced()
  const scale = useSharedValue(1)
  const opacity = useSharedValue(1)

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }))

  return (
    <Animated.View style={[containerStyle, animatedStyle]}>
      <Pressable
        {...rest}
        disabled={disabled}
        className={className}
        style={style}
        onPressIn={(event) => {
          if (!disabled) {
            if (reducedMotion) {
              opacity.set(withTiming(activeOpacity, { duration: MOTION_DURATION.instant }))
            } else {
              scale.set(withSpring(scaleTo, MOTION_SPRING.snappy))
              opacity.set(
                withTiming(activeOpacity, {
                  duration: MOTION_DURATION.micro,
                  easing: MOTION_EASING.standard,
                }),
              )
            }
          }
          onPressIn?.(event)
        }}
        onPressOut={(event) => {
          if (reducedMotion) {
            scale.set(1)
            opacity.set(1)
          } else {
            scale.set(withSpring(1, MOTION_SPRING.gentle))
            opacity.set(
              withTiming(1, {
                duration: MOTION_DURATION.fast,
                easing: MOTION_EASING.smooth,
              }),
            )
          }
          onPressOut?.(event)
        }}
      >
        {children}
      </Pressable>
    </Animated.View>
  )
}
