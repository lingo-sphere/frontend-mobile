// Quản lý hàng đợi hoạt ảnh khóa học bay vào giỏ hàng và đồng bộ tọa độ đích trên toàn ứng dụng di động
import { type RefObject, useSyncExternalStore } from 'react'
import type { ViewInstance } from 'react-native'

export type MeasurableViewRef = RefObject<ViewInstance | null>

export interface ScreenPoint {
  x: number
  y: number
}

export interface CartFlyItemPayload {
  id: string
  startX: number
  startY: number
  endX: number
  endY: number
  targetId: string
  thumbnailUrl?: string
  durationMs: number
}

export interface CartTargetRegistration {
  id: string
  measure: () => Promise<ScreenPoint | null>
  triggerCatch: () => void
}

interface CartFlyStoreState {
  flights: CartFlyItemPayload[]
}

const DEFAULT_FLY_DURATION_MS = 640

let state: CartFlyStoreState = {
  flights: [],
}

const listeners = new Set<() => void>()
const targets = new Map<string, CartTargetRegistration>()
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

export function useCartFlyFlights(): CartFlyItemPayload[] {
  return useSyncExternalStore(
    subscribe,
    () => state.flights,
    () => state.flights,
  )
}

export function measureViewCenter(ref?: MeasurableViewRef): Promise<ScreenPoint | null> {
  return new Promise((resolve) => {
    const node = ref?.current
    if (!node || typeof node.measureInWindow !== 'function') {
      resolve(null)
      return
    }
    node.measureInWindow((x, y, width, height) => {
      if (width > 0 && height > 0) {
        resolve({ x: x + width / 2, y: y + height / 2 })
        return
      }
      resolve(null)
    })
  })
}

export function registerCartTarget(registration: CartTargetRegistration) {
  targets.set(registration.id, registration)
  if (!targetOrder.includes(registration.id)) {
    targetOrder.push(registration.id)
  }
  activeTargetId = registration.id
}

export function setActiveCartTarget(targetId: string) {
  if (targets.has(targetId)) {
    activeTargetId = targetId
  }
}

export function unregisterCartTarget(targetId: string) {
  targets.delete(targetId)
  const idx = targetOrder.indexOf(targetId)
  if (idx >= 0) {
    targetOrder.splice(idx, 1)
  }
  if (activeTargetId === targetId) {
    activeTargetId = targetOrder.length > 0 ? targetOrder[targetOrder.length - 1] : null
  }
}

export function notifyCartTargetCaught(targetId: string) {
  const target = targets.get(targetId)
  target?.triggerCatch()
}

export function removeCartFlight(flightId: string) {
  const nextFlights = state.flights.filter((flight) => flight.id !== flightId)
  if (nextFlights.length === state.flights.length) return
  state = { flights: nextFlights }
  emitChange()
}

export interface TriggerCartFlyOptions {
  sourceRef?: MeasurableViewRef
  sourcePoint?: ScreenPoint
  thumbnailUrl?: string
  durationMs?: number
}

export async function triggerCartFlyAnimation(
  options: TriggerCartFlyOptions,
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

  const durationMs = options.durationMs ?? DEFAULT_FLY_DURATION_MS
  const flight: CartFlyItemPayload = {
    id: `cart-fly-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    startX: measuredStart.x,
    startY: measuredStart.y,
    endX: endPoint.x,
    endY: endPoint.y,
    targetId: target.id,
    thumbnailUrl: options.thumbnailUrl,
    durationMs,
  }

  state = { flights: [...state.flights, flight] }
  emitChange()

  return { launched: true, durationMs }
}
