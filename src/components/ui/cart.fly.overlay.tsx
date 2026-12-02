// Lớp phủ toàn cục render hiệu ứng thẻ khóa học bật nhảy theo đường cong Parabol vào giỏ hàng
import { useEffect, useRef, useState } from 'react'
import { View, type ViewInstance, Text, StyleSheet, useWindowDimensions } from 'react-native'
import { Image as ExpoImage } from 'expo-image'
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated'
import { BookOpen, ShoppingBag } from 'lucide-react-native'
import {
  notifyCartTargetCaught,
  removeCartFlight,
  useCartFlyFlights,
  type CartFlyItemPayload,
  type ScreenPoint,
} from '@/stores/cart.fly.store'
import { theme } from '@/styles/theme'

const FLY_CARD_SIZE = 54
const TRAIL_DOT_SIZE = 18

function quadraticBezier(t: number, p0: number, p1: number, p2: number): number {
  'worklet'
  const inv = 1 - t
  return inv * inv * p0 + 2 * inv * t * p1 + t * t * p2
}

interface CartFlyItemProps {
  flight: CartFlyItemPayload
  offset: ScreenPoint
  screenWidth: number
}

function CartFlyItem({ flight, offset, screenWidth }: CartFlyItemProps) {
  const progress = useSharedValue(0)
  const launchPulse = useSharedValue(0)
  const landPulse = useSharedValue(0)

  const sx = flight.startX - offset.x
  const sy = flight.startY - offset.y
  const ex = flight.endX - offset.x
  const ey = flight.endY - offset.y

  const horizontalShift =
    sx > ex - 60 ? -92 : -Math.min(82, Math.max(38, Math.abs(ex - sx) * 0.45))
  const cx = Math.max(44, Math.min(screenWidth - 44, Math.min(sx, ex) + horizontalShift))
  const cy = sy >= ey ? ey - 68 : Math.min(sy, ey) - 68

  useEffect(() => {
    const catchDelayMs = Math.round(flight.durationMs * 0.84)
    const cleanupDelayMs = flight.durationMs + 460

    progress.set(
      withTiming(1, {
        duration: flight.durationMs,
        easing: Easing.bezier(0.24, 0.72, 0.34, 1),
      }),
    )

    launchPulse.set(
      withTiming(1, {
        duration: 340,
        easing: Easing.out(Easing.cubic),
      }),
    )

    landPulse.set(
      withDelay(
        catchDelayMs,
        withTiming(1, {
          duration: 440,
          easing: Easing.out(Easing.cubic),
        }),
      ),
    )

    const catchTimer = setTimeout(() => {
      notifyCartTargetCaught(flight.targetId)
    }, catchDelayMs)

    const removeTimer = setTimeout(() => {
      removeCartFlight(flight.id)
    }, cleanupDelayMs)

    return () => {
      clearTimeout(catchTimer)
      clearTimeout(removeTimer)
    }
  }, [flight.durationMs, flight.id, flight.targetId, launchPulse, landPulse, progress])

  const cardAnimatedStyle = useAnimatedStyle(() => {
    const t = progress.value
    const x = quadraticBezier(t, sx, cx, ex)
    const y = quadraticBezier(t, sy, cy, ey)
    const scale = interpolate(
      t,
      [0, 0.14, 0.52, 0.86, 1],
      [0.42, 1.18, 0.96, 0.46, 0.22],
      Extrapolation.CLAMP,
    )
    const rotate = interpolate(
      t,
      [0, 0.22, 0.65, 1],
      [-10, -15, 9, 22],
      Extrapolation.CLAMP,
    )
    const opacity = interpolate(
      t,
      [0, 0.06, 0.86, 1],
      [0, 1, 1, 0.1],
      Extrapolation.CLAMP,
    )

    return {
      opacity,
      transform: [
        { translateX: x - FLY_CARD_SIZE / 2 },
        { translateY: y - FLY_CARD_SIZE / 2 },
        { scale },
        { rotate: `${rotate}deg` },
      ],
    }
  })

  const trailOneStyle = useAnimatedStyle(() => {
    const t = Math.max(0, progress.value - 0.055)
    const x = quadraticBezier(t, sx, cx, ex)
    const y = quadraticBezier(t, sy, cy, ey)
    const scale = interpolate(
      progress.value,
      [0, 0.15, 0.82, 1],
      [0, 1, 0.55, 0],
      Extrapolation.CLAMP,
    )
    const opacity = interpolate(
      progress.value,
      [0, 0.12, 0.78, 1],
      [0, 0.55, 0.3, 0],
      Extrapolation.CLAMP,
    )

    return {
      opacity,
      transform: [
        { translateX: x - TRAIL_DOT_SIZE / 2 },
        { translateY: y - TRAIL_DOT_SIZE / 2 },
        { scale },
      ],
    }
  })

  const trailTwoStyle = useAnimatedStyle(() => {
    const t = Math.max(0, progress.value - 0.115)
    const x = quadraticBezier(t, sx, cx, ex)
    const y = quadraticBezier(t, sy, cy, ey)
    const scale = interpolate(
      progress.value,
      [0, 0.2, 0.82, 1],
      [0, 0.78, 0.35, 0],
      Extrapolation.CLAMP,
    )
    const opacity = interpolate(
      progress.value,
      [0, 0.18, 0.75, 1],
      [0, 0.35, 0.18, 0],
      Extrapolation.CLAMP,
    )

    return {
      opacity,
      transform: [
        { translateX: x - TRAIL_DOT_SIZE / 2 },
        { translateY: y - TRAIL_DOT_SIZE / 2 },
        { scale },
      ],
    }
  })

  const launchRingStyle = useAnimatedStyle(() => {
    const scale = interpolate(launchPulse.value, [0, 1], [0.45, 2.1], Extrapolation.CLAMP)
    const opacity = interpolate(launchPulse.value, [0, 0.25, 1], [0.8, 0.5, 0], Extrapolation.CLAMP)
    return {
      opacity,
      transform: [{ translateX: sx - 22 }, { translateY: sy - 22 }, { scale }],
    }
  })

  const plusOneStyle = useAnimatedStyle(() => {
    const translateY = interpolate(landPulse.value, [0, 1], [4, -26], Extrapolation.CLAMP)
    const scale = interpolate(landPulse.value, [0, 0.28, 0.75, 1], [0.5, 1.15, 1, 0.85], Extrapolation.CLAMP)
    const opacity = interpolate(landPulse.value, [0, 0.18, 0.72, 1], [0, 1, 1, 0], Extrapolation.CLAMP)
    return {
      opacity,
      transform: [
        { translateX: ex - 16 },
        { translateY: ey - 24 + translateY },
        { scale },
      ],
    }
  })

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.launchRing, launchRingStyle]} />
      <Animated.View style={[styles.trailDot, styles.trailDotSecondary, trailTwoStyle]} />
      <Animated.View style={[styles.trailDot, styles.trailDotPrimary, trailOneStyle]} />

      <Animated.View style={[styles.flyingCard, cardAnimatedStyle]}>
        {flight.thumbnailUrl ? (
          <ExpoImage
            source={{ uri: flight.thumbnailUrl }}
            style={styles.flyingImage}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
        ) : (
          <View style={styles.flyingFallback}>
            <BookOpen size={22} color="#ffffff" />
          </View>
        )}
        <View style={styles.miniBagBadge}>
          <ShoppingBag size={9} color="#ffffff" strokeWidth={2.5} />
        </View>
      </Animated.View>

      <Animated.View style={[styles.plusOnePill, plusOneStyle]}>
        <Text style={styles.plusOneText}>+1</Text>
      </Animated.View>
    </View>
  )
}

export function CartFlyOverlay() {
  const flights = useCartFlyFlights()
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
        <CartFlyItem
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
    zIndex: 9998,
    elevation: 9998,
  },
  launchRing: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2.5,
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
  },
  trailDot: {
    position: 'absolute',
    width: TRAIL_DOT_SIZE,
    height: TRAIL_DOT_SIZE,
    borderRadius: TRAIL_DOT_SIZE / 2,
  },
  trailDotPrimary: {
    backgroundColor: theme.colors.primary,
  },
  trailDotSecondary: {
    backgroundColor: '#10B981',
  },
  flyingCard: {
    position: 'absolute',
    width: FLY_CARD_SIZE,
    height: FLY_CARD_SIZE,
    borderRadius: 16,
    backgroundColor: '#1E1B4B',
    borderWidth: 2.5,
    borderColor: '#ffffff',
    overflow: 'visible',
    shadowColor: '#2B35CE',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.38,
    shadowRadius: 14,
    elevation: 14,
  },
  flyingImage: {
    width: '100%',
    height: '100%',
    borderRadius: 13,
  },
  flyingFallback: {
    width: '100%',
    height: '100%',
    borderRadius: 13,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBagBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#10B981',
    borderWidth: 1.5,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusOnePill: {
    position: 'absolute',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: '#10B981',
    borderWidth: 1.5,
    borderColor: '#ffffff',
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 10,
  },
  plusOneText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 0.2,
  },
})
