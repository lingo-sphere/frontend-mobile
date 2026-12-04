// Quản lý hàng đợi hoạt ảnh trái tim bay lên nút yêu thích trên thanh tiêu đề cho ứng dụng di động.
import { useSyncExternalStore } from 'react'
import {
  measureViewCenter,
  type MeasurableViewRef,
  type ScreenPoint,
} from '@/stores/cart.fly.store'

export interface WishlistFlyItemPayload {
  id: string
  startX: number
  startY: number
  endX: number
  endY: number
  targetId: string
  durationMs: number
}

export interface WishlistTargetRegistration {
  id: string
  measure: () => Promise<ScreenPoint | null>
  triggerCatch: () => void
}

interface WishlistFlyStoreState {
  flights: WishlistFlyItemPayload[]
}

const DEFAULT_WISHLIST_FLY_DURATION_MS = 560

let state: WishlistFlyStoreState = {
  flights: [],
}

const listeners = new Set<() => void>()
const targets = new Map<string, WishlistTargetRegistration>()
const targetOrder: string[] = []
let activeTargetId: string | null = null

const emitChange = () => {
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useWishlistFlyFlights(): WishlistFlyItemPayload[] {
  return useSyncExternalStore(
    subscribe,
    () => state.flights,
    () => state.flights,
  )
}

export function registerWishlistTarget(registration: WishlistTargetRegistration): void {
  targets.set(registration.id, registration)
  if (!targetOrder.includes(registration.id)) {
    targetOrder.push(registration.id)
  }
  activeTargetId = registration.id
}

export function setActiveWishlistTarget(targetId: string): void {
  if (targets.has(targetId)) {
    activeTargetId = targetId
  }
}

export function unregisterWishlistTarget(targetId: string): void {
  targets.delete(targetId)
  const idx = targetOrder.indexOf(targetId)
  if (idx >= 0) {
    targetOrder.splice(idx, 1)
  }
  if (activeTargetId === targetId) {
    activeTargetId = targetOrder.length > 0 ? targetOrder[targetOrder.length - 1] : null
  }
}

export function notifyWishlistTargetCaught(targetId: string): void {
  const target = targets.get(targetId)
  target?.triggerCatch()
}

export function removeWishlistFlight(flightId: string): void {
  const nextFlights = state.flights.filter((flight) => flight.id !== flightId)
  if (nextFlights.length === state.flights.length) return
  state = { flights: nextFlights }
  emitChange()
}

export interface TriggerWishlistFlyOptions {
  sourceRef?: MeasurableViewRef
  sourcePoint?: ScreenPoint
  durationMs?: number
}

export async function triggerWishlistFlyAnimation(
  options: TriggerWishlistFlyOptions,
): Promise<{ launched: boolean; durationMs: number }> {
  const target =
    (activeTargetId ? targets.get(activeTargetId) : undefined) ??
    (targetOrder.length > 0 ? targets.get(targetOrder[targetOrder.length - 1]) : undefined)

  if (!target) {
    return { launched: false, durationMs: 0 }
  }

  const [measuredStart, endPoint] = await Promise.all([
    options.sourcePoint ? Promise.resolve(options.sourcePoint) : measureViewCenter(options.sourceRef),
    target.measure(),
  ])

  if (!measuredStart || !endPoint) {
    return { launched: false, durationMs: 0 }
  }

  const durationMs = options.durationMs ?? DEFAULT_WISHLIST_FLY_DURATION_MS
  const flight: WishlistFlyItemPayload = {
    id: `wishlist-fly-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    startX: measuredStart.x,
    startY: measuredStart.y,
    endX: endPoint.x,
    endY: endPoint.y,
    targetId: target.id,
    durationMs,
  }

  state = { flights: [...state.flights, flight] }
  emitChange()

  return { launched: true, durationMs }
}
