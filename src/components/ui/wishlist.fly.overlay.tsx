// Lớp phủ toàn cục render hiệu ứng trái tim phát sáng bay theo đường cong Parabol vào nút yêu thích.
import { useEffect, useRef, useState } from 'react'
import { View, type ViewInstance, Text, StyleSheet, useWindowDimensions } from 'react-native'
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated'
import { Heart } from 'lucide-react-native'
import type { ScreenPoint } from '@/stores/cart.fly.store'
import {
  notifyWishlistTargetCaught,
  removeWishlistFlight,
  useWishlistFlyFlights,
  type WishlistFlyItemPayload,
} from '@/stores/wishlist.fly.store'

const HEART_ORB_SIZE = 38
const TRAIL_SPARKLE_SIZE = 12

function quadraticBezier(t: number, p0: number, p1: number, p2: number): number {
  'worklet'
  const inv = 1 - t
  return inv * inv * p0 + 2 * inv * t * p1 + t * t * p2
}

interface WishlistFlyItemProps {
  flight: WishlistFlyItemPayload
  offset: ScreenPoint
  screenWidth: number
}

function WishlistFlyItem({ flight, offset, screenWidth }: WishlistFlyItemProps) {
  const progress = useSharedValue(0)
  const landPulse = useSharedValue(0)

  const sx = flight.startX - offset.x
  const sy = flight.startY - offset.y
  const ex = flight.endX - offset.x
  const ey = flight.endY - offset.y

  const horizontalShift =
    sx > ex - 50 ? -74 : -Math.min(72, Math.max(32, Math.abs(ex - sx) * 0.4))
  const cx = Math.max(36, Math.min(screenWidth - 36, Math.min(sx, ex) + horizontalShift))
  const cy = sy >= ey ? ey - 58 : Math.min(sy, ey) - 58

  useEffect(() => {
    const catchDelayMs = Math.round(flight.durationMs * 0.84)
    const cleanupDelayMs = flight.durationMs + 440

    progress.set(
      withTiming(1, {
        duration: flight.durationMs,
        easing: Easing.bezier(0.22, 0.78, 0.34, 1),
      }),
    )

    landPulse.set(
      withDelay(
        catchDelayMs,
        withTiming(1, {
          duration: 420,
          easing: Easing.out(Easing.cubic),
        }),
      ),
    )

    const catchTimer = setTimeout(() => {
      notifyWishlistTargetCaught(flight.targetId)
    }, catchDelayMs)

    const removeTimer = setTimeout(() => {
      removeWishlistFlight(flight.id)
    }, cleanupDelayMs)

    return () => {
      clearTimeout(catchTimer)
      clearTimeout(removeTimer)
    }
  }, [flight.durationMs, flight.id, flight.targetId, landPulse, progress])

  const orbAnimatedStyle = useAnimatedStyle(() => {
    const t = progress.value
    const x = quadraticBezier(t, sx, cx, ex)
    const y = quadraticBezier(t, sy, cy, ey)
    const scale = interpolate(
      t,
      [0, 0.16, 0.55, 0.86, 1],
      [0.45, 1.24, 0.98, 0.52, 0.2],
      Extrapolation.CLAMP,
    )
    const rotate = interpolate(
      t,
      [0, 0.25, 0.68, 1],
      [-14, 10, -8, 16],
      Extrapolation.CLAMP,
    )
    const opacity = interpolate(
      t,
      [0, 0.08, 0.86, 1],
      [0, 1, 1, 0.08],
      Extrapolation.CLAMP,
    )

    return {
      opacity,
      transform: [
        { translateX: x - HEART_ORB_SIZE / 2 },
        { translateY: y - HEART_ORB_SIZE / 2 },
        { scale },
        { rotate: `${rotate}deg` },
      ],
    }
  })

  const trailOneStyle = useAnimatedStyle(() => {
    const t = Math.max(0, progress.value - 0.06)
    const x = quadraticBezier(t, sx, cx, ex)
    const y = quadraticBezier(t, sy, cy, ey)
    const scale = interpolate(progress.value, [0, 0.16, 0.82, 1], [0, 1.05, 0.5, 0], Extrapolation.CLAMP)
    const opacity = interpolate(progress.value, [0, 0.14, 0.76, 1], [0, 0.65, 0.3, 0], Extrapolation.CLAMP)

    return {
      opacity,
      transform: [
        { translateX: x - TRAIL_SPARKLE_SIZE / 2 },
        { translateY: y - TRAIL_SPARKLE_SIZE / 2 },
        { scale },
      ],
    }
  })

  const trailTwoStyle = useAnimatedStyle(() => {
    const t = Math.max(0, progress.value - 0.125)
    const x = quadraticBezier(t, sx, cx, ex)
    const y = quadraticBezier(t, sy, cy, ey)
    const scale = interpolate(progress.value, [0, 0.22, 0.82, 1], [0, 0.78, 0.32, 0], Extrapolation.CLAMP)
    const opacity = interpolate(progress.value, [0, 0.18, 0.74, 1], [0, 0.42, 0.18, 0], Extrapolation.CLAMP)

    return {
      opacity,
      transform: [
        { translateX: x - TRAIL_SPARKLE_SIZE / 2 },
        { translateY: y - TRAIL_SPARKLE_SIZE / 2 },
        { scale },
      ],
    }
  })

  const plusOneStyle = useAnimatedStyle(() => {
    const translateY = interpolate(landPulse.value, [0, 1], [4, -26], Extrapolation.CLAMP)
    const scale = interpolate(landPulse.value, [0, 0.26, 0.74, 1], [0.5, 1.18, 1, 0.84], Extrapolation.CLAMP)
    const opacity = interpolate(landPulse.value, [0, 0.16, 0.72, 1], [0, 1, 1, 0], Extrapolation.CLAMP)

    return {
      opacity,
      transform: [
        { translateX: ex - 18 },
        { translateY: ey - 24 + translateY },
        { scale },
      ],
    }
  })

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.trailDot, styles.trailDotSecondary, trailTwoStyle]} />
      <Animated.View style={[styles.trailDot, styles.trailDotPrimary, trailOneStyle]} />

      <Animated.View style={[styles.heartOrb, orbAnimatedStyle]}>
        <Heart size={18} color="#ffffff" fill="#ffffff" strokeWidth={2.2} />
      </Animated.View>

      <Animated.View style={[styles.plusOnePill, plusOneStyle]}>
        <Heart size={9} color="#ffffff" fill="#ffffff" />
        <Text style={styles.plusOneText}>+1</Text>
      </Animated.View>
    </View>
  )
}

export function WishlistFlyOverlay() {
  const flights = useWishlistFlyFlights()
  const { width: screenWidth } = useWindowDimensions()
  const overlayRef = useRef<ViewInstance>(null)
  const [offset, setOffset] = useState<ScreenPoint>({ x: 0, y: 0 })

  const syncOverlayOffset = () => {
    overlayRef.current?.measureInWindow((x: number, y: number) => {
      setOffset((prev) => (prev.x === x && prev.y === y ? prev : { x, y }))
    })
  }

  useEffect(() => {
    if (flights.length > 0) {
      syncOverlayOffset()
    }
  }, [flights.length])

  return (
    <View
      ref={overlayRef}
      collapsable={false}
      onLayout={syncOverlayOffset}
      pointerEvents="none"
      style={styles.overlayRoot}
    >
      {flights.map((flight) => (
        <WishlistFlyItem
          key={flight.id}
          flight={flight}
          offset={offset}
          screenWidth={screenWidth}
        />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  overlayRoot: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 9997,
    elevation: 9997,
  },
  trailDot: {
    position: 'absolute',
    width: TRAIL_SPARKLE_SIZE,
    height: TRAIL_SPARKLE_SIZE,
    borderRadius: TRAIL_SPARKLE_SIZE / 2,
  },
  trailDotPrimary: {
    backgroundColor: '#FF3B6B',
  },
  trailDotSecondary: {
    backgroundColor: '#FDA4AF',
  },
  heartOrb: {
    position: 'absolute',
    width: HEART_ORB_SIZE,
    height: HEART_ORB_SIZE,
    borderRadius: HEART_ORB_SIZE / 2,
    backgroundColor: '#F43F5E',
    borderWidth: 2.5,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#F43F5E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 12,
  },
  plusOnePill: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: '#F43F5E',
    borderWidth: 1.5,
    borderColor: '#ffffff',
    shadowColor: '#E11D48',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 10,
  },
  plusOneText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 0.2,
  },
})
