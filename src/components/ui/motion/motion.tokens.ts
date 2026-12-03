// Bộ hằng số chuẩn hóa thời lượng, đường cong easing, thông số spring và hỗ trợ Reduce Motion toàn ứng dụng di động
import { Easing, useReducedMotion, type WithSpringConfig, type WithTimingConfig } from 'react-native-reanimated'

export const MOTION_DURATION = {
  instant: 0,
  micro: 140,
  fast: 180,
  normal: 240,
  moderate: 300,
  sheet: 320,
  shimmer: 1100,
} as const

export const MOTION_EASING = {
  standard: Easing.bezier(0.25, 0.1, 0.25, 1),
  enter: Easing.bezier(0.22, 1, 0.36, 1),
  exit: Easing.bezier(0.4, 0, 1, 1),
  smooth: Easing.out(Easing.cubic),
} as const

export const MOTION_SPRING = {
  snappy: { damping: 20, stiffness: 360, mass: 0.85 } satisfies WithSpringConfig,
  gentle: { damping: 22, stiffness: 240, mass: 0.9 } satisfies WithSpringConfig,
  sheet: { damping: 26, stiffness: 280, mass: 0.92 } satisfies WithSpringConfig,
  tab: { damping: 18, stiffness: 280, mass: 0.85 } satisfies WithSpringConfig,
  toggle: { damping: 18, stiffness: 320, mass: 0.78 } satisfies WithSpringConfig,
} as const

export const MOTION_SCALE = {
  pressButton: 0.96,
  pressCard: 0.975,
  pressChip: 0.935,
  pressIcon: 0.9,
} as const

export function getTimingConfig(
  duration: number,
  easing = MOTION_EASING.enter,
  reducedMotion = false,
): WithTimingConfig {
  return {
    duration: reducedMotion ? MOTION_DURATION.instant : duration,
    easing,
  }
}

export function useMotionReduced(): boolean {
  return Boolean(useReducedMotion())
}
