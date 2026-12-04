// Nút bấm trái tim yêu thích khóa học với hiệu ứng nhịp tim đàn hồi, hạt sáng bung tỏa và tim mini bay lên.
import { useRef } from 'react'
import {
  Pressable,
  View,
  type ViewInstance,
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
  type SharedValue,
} from 'react-native-reanimated'
import { Heart } from 'lucide-react-native'
import { MOTION_SCALE, MOTION_SPRING, useMotionReduced } from '@/components/ui/motion/motion.tokens'
import { triggerWishlistFlyAnimation } from '@/stores/wishlist.fly.store'

interface SparkleConfig {
  angleDeg: number
  distance: number
  dotSize: number
  color: string
}

const SPARKLE_PARTICLES: readonly SparkleConfig[] = [
  { angleDeg: -145, distance: 24, dotSize: 5.5, color: '#FF3B6B' },
  { angleDeg: -90, distance: 25, dotSize: 5, color: '#FBBF24' },
  { angleDeg: -35, distance: 24, dotSize: 5.5, color: '#FB7185' },
  { angleDeg: 25, distance: 23, dotSize: 4.5, color: '#EC4899' },
  { angleDeg: 90, distance: 24, dotSize: 4.5, color: '#F43F5E' },
  { angleDeg: 155, distance: 23, dotSize: 5, color: '#FBBF24' },
]

interface SparkleDotProps {
  particle: SparkleConfig
  progress: SharedValue<number>
}

function SparkleDot({ particle, progress }: SparkleDotProps) {
  const rad = (particle.angleDeg * Math.PI) / 180
  const dx = Math.cos(rad) * particle.distance
  const dy = Math.sin(rad) * particle.distance

  const dotStyle = useAnimatedStyle(() => {
    const p = progress.get()
    const travel = interpolate(p, [0, 0.72, 1], [0, 1, 1.15], Extrapolation.CLAMP)
    const scale = interpolate(p, [0, 0.22, 0.68, 1], [0, 1.25, 0.75, 0], Extrapolation.CLAMP)
    const opacity = interpolate(p, [0, 0.14, 0.7, 1], [0, 1, 0.85, 0], Extrapolation.CLAMP)

    return {
      opacity,
      transform: [
        { translateX: dx * travel },
        { translateY: dy * travel },
        { scale },
      ],
    }
  })

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.sparkleDot,
        {
          width: particle.dotSize,
          height: particle.dotSize,
          borderRadius: particle.dotSize / 2,
          backgroundColor: particle.color,
        },
        dotStyle,
      ]}
    />
  )
}

interface FloatingMiniHeartProps {
  direction: -1 | 1
  progress: SharedValue<number>
  color: string
}

function FloatingMiniHeart({ direction, progress, color }: FloatingMiniHeartProps) {
  const miniStyle = useAnimatedStyle(() => {
    const p = progress.get()
    const translateX = interpolate(p, [0, 0.45, 1], [0, direction * 10, direction * 16], Extrapolation.CLAMP)
    const translateY = interpolate(p, [0, 1], [0, -27], Extrapolation.CLAMP)
    const scale = interpolate(p, [0, 0.25, 0.72, 1], [0, 1.08, 0.85, 0.25], Extrapolation.CLAMP)
    const rotate = interpolate(p, [0, 0.5, 1], [0, direction * 16, direction * -8], Extrapolation.CLAMP)
    const opacity = interpolate(p, [0, 0.16, 0.65, 1], [0, 1, 0.85, 0], Extrapolation.CLAMP)

    return {
      opacity,
      transform: [
        { translateX },
        { translateY },
        { scale },
        { rotate: `${rotate}deg` },
      ],
    }
  })

  return (
    <Animated.View pointerEvents="none" style={[styles.floatingMiniHeart, miniStyle]}>
      <Heart size={10} color={color} fill={color} strokeWidth={2} />
    </Animated.View>
  )
}

interface AnimatedHeartButtonProps {
  isLiked: boolean
  onPress: () => unknown | Promise<unknown>
  size?: number
  className?: string
  style?: StyleProp<ViewStyle>
  activeColor?: string
  inactiveColor?: string
  disabled?: boolean
  enableFlyToHeader?: boolean
  hitSlop?: { top?: number; bottom?: number; left?: number; right?: number }
}

export function AnimatedHeartButton({
  isLiked,
  onPress,
  size = 18,
  className = '',
  style,
  activeColor = '#FF3B5C',
  inactiveColor = '#ffffff',
  disabled = false,
  enableFlyToHeader = false,
  hitSlop = { top: 8, bottom: 8, left: 8, right: 8 },
}: AnimatedHeartButtonProps) {
  const measureRef = useRef<ViewInstance>(null)
  const reducedMotion = useMotionReduced()

  const pressScale = useSharedValue(1)
  const heartScale = useSharedValue(1)
  const heartRotate = useSharedValue(0)
  const burstProgress = useSharedValue(0)
  const floatProgress = useSharedValue(0)

  const handlePress = async () => {
    if (disabled) return

    const willLike = !isLiked

    if (!reducedMotion) {
      if (willLike) {
        heartScale.set(
          withSequence(
            withTiming(0.68, { duration: 65, easing: Easing.out(Easing.quad) }),
            withSpring(1.44, { damping: 5.5, stiffness: 380, mass: 0.52 }),
            withSpring(0.92, { damping: 9, stiffness: 280 }),
            withSpring(1.14, { damping: 9, stiffness: 300 }),
            withSpring(1, { damping: 12, stiffness: 240 }),
          ),
        )

        heartRotate.set(
          withSequence(
            withTiming(-14, { duration: 70 }),
            withTiming(10, { duration: 90 }),
            withTiming(-4, { duration: 70 }),
            withSpring(0, { damping: 10, stiffness: 260 }),
          ),
        )

        burstProgress.set(0)
        burstProgress.set(
          withTiming(1, {
            duration: 520,
            easing: Easing.out(Easing.cubic),
          }),
        )

        floatProgress.set(0)
        floatProgress.set(
          withTiming(1, {
            duration: 640,
            easing: Easing.out(Easing.quad),
          }),
        )
      } else {
        heartScale.set(
          withSequence(
            withTiming(0.78, { duration: 85, easing: Easing.out(Easing.quad) }),
            withSpring(1, MOTION_SPRING.snappy),
          ),
        )
      }
    }

    if (willLike && enableFlyToHeader && !reducedMotion) {
      void triggerWishlistFlyAnimation({ sourceRef: measureRef })
    }

    await onPress()
  }

  const buttonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.get() }],
  }))

  const heartAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: heartScale.get() },
      { rotate: `${heartRotate.get()}deg` },
    ],
  }))

  const outerRingStyle = useAnimatedStyle(() => {
    const p = burstProgress.get()
    const scale = interpolate(p, [0, 1], [0.45, 2.15], Extrapolation.CLAMP)
    const opacity = interpolate(p, [0, 0.16, 0.7, 1], [0, 0.85, 0.35, 0], Extrapolation.CLAMP)
    return {
      opacity,
      transform: [{ scale }],
    }
  })

  const innerHaloStyle = useAnimatedStyle(() => {
    const p = burstProgress.get()
    const scale = interpolate(p, [0, 0.65, 1], [0.3, 1.45, 1.75], Extrapolation.CLAMP)
    const opacity = interpolate(p, [0, 0.2, 1], [0, 0.42, 0], Extrapolation.CLAMP)
    return {
      opacity,
      transform: [{ scale }],
    }
  })

  const ringBaseSize = Math.round(size * 1.9)

  return (
    <View ref={measureRef} collapsable={false} style={styles.anchor}>
      <Animated.View style={buttonAnimatedStyle}>
        <Pressable
          onPress={handlePress}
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
          disabled={disabled}
          hitSlop={hitSlop}
          accessibilityRole="button"
          className={`items-center justify-center ${className}`}
          style={[styles.overflowVisible, style]}
        >
          <Animated.View
            pointerEvents="none"
            style={[
              styles.haloCircle,
              {
                width: ringBaseSize,
                height: ringBaseSize,
                borderRadius: ringBaseSize / 2,
                backgroundColor: activeColor,
              },
              innerHaloStyle,
            ]}
          />

          <Animated.View
            pointerEvents="none"
            style={[
              styles.shockwaveRing,
              {
                width: ringBaseSize,
                height: ringBaseSize,
                borderRadius: ringBaseSize / 2,
                borderColor: activeColor,
              },
              outerRingStyle,
            ]}
          />

          {SPARKLE_PARTICLES.map((particle, idx) => (
            <SparkleDot
              key={`sparkle-${idx}`}
              particle={particle}
              progress={burstProgress}
            />
          ))}

          <FloatingMiniHeart direction={-1} progress={floatProgress} color={activeColor} />
          <FloatingMiniHeart direction={1} progress={floatProgress} color="#FB7185" />

          <Animated.View style={heartAnimatedStyle}>
            <Heart
              size={size}
              color={isLiked ? activeColor : inactiveColor}
              fill={isLiked ? activeColor : 'transparent'}
              strokeWidth={isLiked ? 2.2 : 2.1}
            />
          </Animated.View>
        </Pressable>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  anchor: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  overflowVisible: {
    overflow: 'visible',
  },
  haloCircle: {
    position: 'absolute',
  },
  shockwaveRing: {
    position: 'absolute',
    borderWidth: 2,
    backgroundColor: 'transparent',
  },
  sparkleDot: {
    position: 'absolute',
  },
  floatingMiniHeart: {
    position: 'absolute',
  },
})
