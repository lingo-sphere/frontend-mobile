// Thanh chọn phân đoạn Segmented Control có thanh chỉ báo trượt mượt trên UI thread đồng bộ với trạng thái chọn
import { useEffect, useState } from 'react'
import { View, Text, Pressable, type LayoutChangeEvent } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import type { LucideIcon } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import {
  MOTION_DURATION,
  MOTION_SPRING,
  useMotionReduced,
} from '@/components/ui/motion/motion.tokens'

export interface SegmentedOption<T extends string | number> {
  value: T
  label: string
  subtitle?: string
  icon?: LucideIcon
}

export interface AnimatedSegmentedControlProps<T extends string | number> {
  options: readonly SegmentedOption<T>[]
  value: T
  onChange: (nextValue: T) => void
  compact?: boolean
  disabled?: boolean
}

const CONTAINER_PADDING = 4

export function AnimatedSegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  compact = false,
  disabled = false,
}: AnimatedSegmentedControlProps<T>) {
  const { colors, isDark } = useTheme()
  const reducedMotion = useMotionReduced()
  const [containerWidth, setContainerWidth] = useState(0)

  const activeIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  )

  const segmentWidth =
    containerWidth > CONTAINER_PADDING * 2 && options.length > 0
      ? (containerWidth - CONTAINER_PADDING * 2) / options.length
      : 0

  const translateX = useSharedValue(0)
  const indicatorScale = useSharedValue(1)

  useEffect(() => {
    if (segmentWidth <= 0) return
    const targetX = activeIndex * segmentWidth
    if (reducedMotion) {
      translateX.set(targetX)
      return
    }
    translateX.set(withSpring(targetX, MOTION_SPRING.tab))
  }, [activeIndex, segmentWidth, reducedMotion, translateX])

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { scale: indicatorScale.value },
    ],
  }))

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width
    if (nextWidth > 0 && Math.abs(nextWidth - containerWidth) > 0.5) {
      setContainerWidth(nextWidth)
    }
  }

  return (
    <View
      onLayout={handleLayout}
      style={{
        flexDirection: 'row',
        position: 'relative',
        backgroundColor: colors.surfaceSubtle,
        borderRadius: compact ? 14 : 18,
        padding: CONTAINER_PADDING,
        borderWidth: 1,
        borderColor: colors.border,
        opacity: disabled ? 0.55 : 1,
      }}
    >
      {segmentWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              top: CONTAINER_PADDING,
              bottom: CONTAINER_PADDING,
              left: CONTAINER_PADDING,
              width: segmentWidth,
              borderRadius: compact ? 10 : 14,
              backgroundColor: colors.primary,
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: isDark ? 0.35 : 0.22,
              shadowRadius: 6,
              elevation: 3,
            },
            indicatorStyle,
          ]}
        />
      ) : null}

      {options.map((option) => {
        const isActive = option.value === value
        const Icon = option.icon

        return (
          <Pressable
            key={String(option.value)}
            disabled={disabled}
            onPress={() => {
              if (!disabled && option.value !== value) {
                onChange(option.value)
              }
            }}
            onPressIn={() => {
              if (!reducedMotion) {
                indicatorScale.set(withTiming(0.97, { duration: MOTION_DURATION.micro }))
              }
            }}
            onPressOut={() => {
              if (reducedMotion) {
                indicatorScale.set(1)
              } else {
                indicatorScale.set(withSpring(1, MOTION_SPRING.snappy))
              }
            }}
            style={{
              flex: 1,
              paddingVertical: compact ? 8 : 10,
              paddingHorizontal: 6,
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1,
            }}
          >
            <View className="flex-row items-center justify-center gap-1">
              {Icon ? (
                <Icon
                  size={compact ? 12.5 : 13.5}
                  color={isActive ? '#FFFFFF' : colors.textSecondary}
                  strokeWidth={2.2}
                />
              ) : null}
              <Text
                style={{
                  fontSize: compact ? 11.5 : 12,
                  fontWeight: isActive ? '900' : '700',
                  color: isActive ? '#FFFFFF' : colors.textSecondary,
                  flexShrink: 1,
                }}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.82}
              >
                {option.label}
              </Text>
            </View>
            {option.subtitle ? (
              <Text
                style={{
                  fontSize: 9.5,
                  fontWeight: '600',
                  color: isActive ? '#E0E7FF' : colors.textTertiary,
                  marginTop: 2,
                }}
                numberOfLines={1}
              >
                {option.subtitle}
              </Text>
            ) : null}
          </Pressable>
        )
      })}
    </View>
  )
}
