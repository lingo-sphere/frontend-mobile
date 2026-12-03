// Thành phần chip chọn lọc có hiệu ứng chuyển màu, nhấn đàn hồi và nhãn đếm chạy mượt trên UI thread
import { useEffect, useRef } from 'react'
import { View, Text, Pressable } from 'react-native'
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import type { LucideIcon } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import {
  MOTION_DURATION,
  MOTION_EASING,
  MOTION_SCALE,
  MOTION_SPRING,
  useMotionReduced,
} from '@/components/ui/motion/motion.tokens'

export interface AnimatedSelectionChipProps {
  label: string
  selected: boolean
  onPress: () => void
  icon?: LucideIcon
  count?: number
  activeColor?: string
  pill?: boolean
}

export function AnimatedSelectionChip({
  label,
  selected,
  onPress,
  icon: Icon,
  count,
  activeColor,
  pill = true,
}: AnimatedSelectionChipProps) {
  const { colors } = useTheme()
  const reducedMotion = useMotionReduced()
  const resolvedActive = activeColor ?? colors.primary

  const pressScale = useSharedValue(1)
  const selectedProgress = useSharedValue(selected ? 1 : 0)
  const prevSelectedRef = useRef(selected)

  useEffect(() => {
    const wasSelected = prevSelectedRef.current
    prevSelectedRef.current = selected

    if (reducedMotion) {
      selectedProgress.set(selected ? 1 : 0)
      return
    }

    selectedProgress.set(
      withTiming(selected ? 1 : 0, {
        duration: MOTION_DURATION.normal,
        easing: MOTION_EASING.enter,
      }),
    )

    if (!wasSelected && selected) {
      pressScale.set(
        withSequence(
          withSpring(1.045, MOTION_SPRING.snappy),
          withSpring(1, MOTION_SPRING.gentle),
        ),
      )
    }
  }, [selected, reducedMotion, selectedProgress, pressScale])

  const wrapperStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }))

  const chipStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      selectedProgress.value,
      [0, 1],
      [colors.surfaceSubtle, resolvedActive],
    ),
    borderColor: interpolateColor(
      selectedProgress.value,
      [0, 1],
      [colors.border, resolvedActive],
    ),
    shadowOpacity: interpolate(selectedProgress.value, [0, 1], [0, 0.22]),
  }))

  const labelStyle = useAnimatedStyle(() => ({
    color: interpolateColor(
      selectedProgress.value,
      [0, 1],
      [colors.textSecondary, '#FFFFFF'],
    ),
  }))

  return (
    <Animated.View style={wrapperStyle}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          if (!reducedMotion) {
            pressScale.set(withSpring(MOTION_SCALE.pressChip, MOTION_SPRING.snappy))
          }
        }}
        onPressOut={() => {
          if (reducedMotion) {
            pressScale.set(1)
          } else {
            pressScale.set(withSpring(1, MOTION_SPRING.gentle))
          }
        }}
      >
        <Animated.View
          style={[
            {
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 13,
              paddingVertical: 7.5,
              borderRadius: pill ? 999 : 12,
              borderWidth: 1,
              shadowColor: resolvedActive,
              shadowOffset: { width: 0, height: 3 },
              shadowRadius: 6,
              elevation: selected ? 2 : 0,
            },
            chipStyle,
          ]}
        >
          {Icon ? (
            <Icon
              size={13}
              color={selected ? '#FFFFFF' : colors.textSecondary}
              strokeWidth={selected ? 2.4 : 2}
            />
          ) : null}
          <Animated.Text
            style={[
              {
                fontSize: 12,
                fontWeight: selected ? '800' : '600',
              },
              labelStyle,
            ]}
            numberOfLines={1}
          >
            {label}
          </Animated.Text>
          {typeof count === 'number' ? (
            <View
              style={{
                paddingHorizontal: 6,
                paddingVertical: 1,
                borderRadius: 999,
                backgroundColor: selected ? 'rgba(255, 255, 255, 0.22)' : colors.surface,
              }}
            >
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '900',
                  color: selected ? '#FFFFFF' : colors.textTertiary,
                }}
              >
                {count}
              </Text>
            </View>
          ) : null}
        </Animated.View>
      </Pressable>
    </Animated.View>
  )
}
