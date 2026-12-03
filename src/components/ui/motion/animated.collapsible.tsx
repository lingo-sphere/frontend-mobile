// Khối nội dung đóng mở dạng Accordion đo chiều cao tự động chạy mượt trên UI thread cho giải thích và FAQ
import type React from 'react'
import { useEffect, useRef, useState } from 'react'
import { View, type LayoutChangeEvent } from 'react-native'
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import {
  MOTION_DURATION,
  MOTION_EASING,
  useMotionReduced,
} from '@/components/ui/motion/motion.tokens'

export interface AnimatedCollapsibleProps {
  expanded: boolean
  children: React.ReactNode
}

export function AnimatedCollapsible({ expanded, children }: AnimatedCollapsibleProps) {
  const reducedMotion = useMotionReduced()
  const [hasMeasured, setHasMeasured] = useState(false)
  const lastHeightRef = useRef(0)

  const measuredHeight = useSharedValue(0)
  const progress = useSharedValue(expanded ? 1 : 0)

  useEffect(() => {
    if (reducedMotion) {
      progress.set(expanded ? 1 : 0)
      return
    }
    progress.set(
      withTiming(expanded ? 1 : 0, {
        duration: expanded ? MOTION_DURATION.moderate : MOTION_DURATION.normal,
        easing: expanded ? MOTION_EASING.enter : MOTION_EASING.exit,
      }),
    )
  }, [expanded, reducedMotion, progress])

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextHeight = Math.ceil(event.nativeEvent.layout.height)
    if (nextHeight <= 0) return
    if (Math.abs(nextHeight - lastHeightRef.current) < 1) return

    const isInitial = lastHeightRef.current === 0
    lastHeightRef.current = nextHeight

    if (isInitial || reducedMotion) {
      measuredHeight.set(nextHeight)
      if (!hasMeasured) setHasMeasured(true)
    } else {
      measuredHeight.set(
        withTiming(nextHeight, {
          duration: MOTION_DURATION.normal,
          easing: MOTION_EASING.enter,
        }),
      )
    }
  }

  const containerStyle = useAnimatedStyle(() => {
    const ready = measuredHeight.value > 0
    return {
      height: ready ? measuredHeight.value * progress.value : expanded ? undefined : 0,
      opacity: interpolate(progress.value, [0, 0.25, 1], [0, 0.35, 1]),
    }
  })

  const innerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(progress.value, [0, 1], [-8, 0]) }],
  }))

  return (
    <Animated.View
      pointerEvents={expanded ? 'auto' : 'none'}
      style={[{ overflow: 'hidden' }, containerStyle]}
    >
      <View
        onLayout={handleLayout}
        style={
          hasMeasured
            ? { position: 'absolute', top: 0, left: 0, right: 0 }
            : undefined
        }
      >
        <Animated.View style={innerStyle}>{children}</Animated.View>
      </View>
    </Animated.View>
  )
}
