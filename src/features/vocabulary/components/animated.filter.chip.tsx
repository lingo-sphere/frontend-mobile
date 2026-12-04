// Các thành phần chip lọc, thẻ chủ đề đã chọn và dòng chọn chủ đề có hiệu ứng chuyển màu và đàn hồi mượt mà trên di động
import { useEffect, useRef } from 'react'
import { View, Text, Pressable } from 'react-native'
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  LinearTransition,
  ZoomIn,
  ZoomOut,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { Check, X } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'

const CHIP_LAYOUT_TRANSITION = LinearTransition.springify().damping(22).stiffness(280)
const SMOOTH_EASING = Easing.bezier(0.22, 1, 0.36, 1)

export interface AnimatedFilterChipProps {
  label: string
  active: boolean
  activeBackgroundColor: string
  showCheck?: boolean
  onPress: () => void
}

export function AnimatedFilterChip({
  label,
  active,
  activeBackgroundColor,
  showCheck = false,
  onPress,
}: AnimatedFilterChipProps) {
  const { colors } = useTheme()
  const pressScale = useSharedValue(1)
  const activeProgress = useSharedValue(active ? 1 : 0)
  const prevActiveRef = useRef(active)

  useEffect(() => {
    const wasActive = prevActiveRef.current
    prevActiveRef.current = active

    activeProgress.set(
      withTiming(active ? 1 : 0, {
        duration: 240,
        easing: SMOOTH_EASING,
      }),
    )

    if (!wasActive && active) {
      pressScale.set(
        withSequence(
          withSpring(1.06, { damping: 12, stiffness: 420 }),
          withSpring(1, { damping: 15, stiffness: 280 }),
        ),
      )
    }
  }, [active, activeProgress, pressScale])

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }))

  const pillStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      activeProgress.value,
      [0, 1],
      [colors.surfaceSubtle, activeBackgroundColor],
    ),
    borderColor: interpolateColor(
      activeProgress.value,
      [0, 1],
      [colors.border, activeBackgroundColor],
    ),
    shadowOpacity: interpolate(activeProgress.value, [0, 1], [0, 0.22]),
  }))

  const textStyle = useAnimatedStyle(() => ({
    color: interpolateColor(
      activeProgress.value,
      [0, 1],
      [colors.textSecondary, '#ffffff'],
    ),
  }))

  const checkContainerStyle = useAnimatedStyle(() => ({
    width: interpolate(activeProgress.value, [0, 1], [0, 13]),
    marginRight: interpolate(activeProgress.value, [0, 1], [0, 3.5]),
    opacity: interpolate(activeProgress.value, [0, 0.35, 1], [0, 0, 1]),
    transform: [{ scale: interpolate(activeProgress.value, [0, 1], [0.35, 1]) }],
  }))

  return (
    <Animated.View layout={CHIP_LAYOUT_TRANSITION}>
      <Animated.View collapsable={false} style={containerStyle}>
        <Pressable
          onPress={onPress}
          onPressIn={() => {
            pressScale.set(withSpring(0.92, { damping: 18, stiffness: 360 }))
          }}
          onPressOut={() => {
            pressScale.set(withSpring(1, { damping: 15, stiffness: 280 }))
          }}
        >
          <Animated.View
            style={[
              {
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 11.5,
                paddingVertical: 6.5,
                borderRadius: 11,
                borderWidth: 1,
                shadowColor: activeBackgroundColor,
                shadowOffset: { width: 0, height: 2 },
                shadowRadius: 6,
                elevation: active ? 2 : 0,
              },
              pillStyle,
            ]}
          >
            {showCheck ? (
              <Animated.View
                style={[
                  {
                    overflow: 'hidden',
                    alignItems: 'center',
                    justifyContent: 'center',
                  },
                  checkContainerStyle,
                ]}
              >
                <Check size={10.5} color="#ffffff" strokeWidth={2.9} />
              </Animated.View>
            ) : null}
            <Animated.Text
              style={[
                {
                  fontSize: 11.5,
                  fontWeight: active ? '800' : '600',
                },
                textStyle,
              ]}
              numberOfLines={1}
            >
              {label}
            </Animated.Text>
          </Animated.View>
        </Pressable>
      </Animated.View>
    </Animated.View>
  )
}

export interface AnimatedSelectedTagProps {
  label: string
  onRemove: () => void
}

export function AnimatedSelectedTag({ label, onRemove }: AnimatedSelectedTagProps) {
  const { colors } = useTheme()
  const scale = useSharedValue(1)

  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  return (
    <Animated.View
      entering={ZoomIn.duration(200).springify().damping(16).stiffness(280)}
      exiting={ZoomOut.duration(140)}
      layout={CHIP_LAYOUT_TRANSITION}
    >
      <Animated.View collapsable={false} style={scaleStyle}>
        <Pressable
          onPress={onRemove}
          onPressIn={() => {
            scale.set(withSpring(0.92, { damping: 18, stiffness: 360 }))
          }}
          onPressOut={() => {
            scale.set(withSpring(1, { damping: 15, stiffness: 280 }))
          }}
          className="flex-row items-center gap-1 px-2.5 py-1 rounded-xl bg-primarySoft border border-primary/25"
        >
          <Text className="text-[11px] font-extrabold text-primary">{label}</Text>
          <X size={11} color={colors.primary} strokeWidth={2.5} />
        </Pressable>
      </Animated.View>
    </Animated.View>
  )
}

export interface AnimatedTopicModalRowProps {
  label: string
  subLabel?: string | null
  active: boolean
  onPress: () => void
}

export function AnimatedTopicModalRow({
  label,
  subLabel,
  active,
  onPress,
}: AnimatedTopicModalRowProps) {
  const { colors } = useTheme()
  const pressScale = useSharedValue(1)
  const activeProgress = useSharedValue(active ? 1 : 0)
  const checkScale = useSharedValue(active ? 1 : 0.4)
  const prevActiveRef = useRef(active)

  useEffect(() => {
    const wasActive = prevActiveRef.current
    prevActiveRef.current = active

    activeProgress.set(
      withTiming(active ? 1 : 0, {
        duration: 210,
        easing: SMOOTH_EASING,
      }),
    )

    if (!wasActive && active) {
      checkScale.set(
        withSequence(
          withSpring(1.16, { damping: 11, stiffness: 420 }),
          withSpring(1, { damping: 15, stiffness: 280 }),
        ),
      )
    } else {
      checkScale.set(withTiming(active ? 1 : 0.4, { duration: 180 }))
    }
  }, [active, activeProgress, checkScale])

  const rowContainerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
    backgroundColor: interpolateColor(
      activeProgress.value,
      [0, 1],
      [colors.surface, colors.primarySoft],
    ),
    borderColor: interpolateColor(
      activeProgress.value,
      [0, 1],
      [colors.borderLight, colors.primary],
    ),
  }))

  const labelStyle = useAnimatedStyle(() => ({
    color: interpolateColor(
      activeProgress.value,
      [0, 1],
      [colors.textPrimary, colors.primary],
    ),
  }))

  const checkboxStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      activeProgress.value,
      [0, 1],
      [colors.surfaceSubtle, colors.primary],
    ),
    borderColor: interpolateColor(
      activeProgress.value,
      [0, 1],
      [colors.border, colors.primary],
    ),
    transform: [{ scale: interpolate(activeProgress.value, [0, 1], [0.95, 1]) }],
  }))

  const checkGlyphStyle = useAnimatedStyle(() => ({
    opacity: activeProgress.value,
    transform: [{ scale: checkScale.value }],
  }))

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => {
        pressScale.set(withSpring(0.975, { damping: 18, stiffness: 360 }))
      }}
      onPressOut={() => {
        pressScale.set(withSpring(1, { damping: 15, stiffness: 280 }))
      }}
      style={{ marginBottom: 6 }}
    >
      <Animated.View
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 14,
            paddingVertical: 12,
            borderRadius: 16,
            borderWidth: 1,
          },
          rowContainerStyle,
        ]}
      >
        <View className="flex-1 mr-2">
          <Animated.Text
            style={[{ fontSize: 12.5, fontWeight: '800' }, labelStyle]}
            numberOfLines={1}
          >
            {label}
          </Animated.Text>
          {subLabel && subLabel !== label ? (
            <Text className="text-[11px] text-textTertiary mt-0.5" numberOfLines={1}>
              {subLabel}
            </Text>
          ) : null}
        </View>

        <Animated.View
          style={[
            {
              width: 21,
              height: 21,
              borderRadius: 7,
              borderWidth: 1.2,
              alignItems: 'center',
              justifyContent: 'center',
            },
            checkboxStyle,
          ]}
        >
          <Animated.View style={checkGlyphStyle}>
            <Check size={12} color="#ffffff" strokeWidth={3} />
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  )
}

export { FadeIn, FadeOut, CHIP_LAYOUT_TRANSITION }
