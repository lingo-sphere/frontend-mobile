// Custom hook thêm khóa học vào giỏ hàng kèm hiệu ứng nhảy vào giỏ hàng và đồng bộ trạng thái truy vấn
import { type RefObject, useCallback, useEffect, useRef } from 'react'
import type { ViewInstance } from 'react-native'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { cartService } from '@/features/cart/services/cart.service'
import { cartKeys } from '@/features/cart/keys/cart.keys'
import { resolveMediaUrl } from '@/lib/media.utils'
import { measureViewCenter, triggerCartFlyAnimation } from '@/stores/cart.fly.store'

export interface AddToCartWithFlyOptions {
  courseId: string
  thumbnailUrl?: string | null
  sourceRef?: RefObject<ViewInstance | null>
  isInCart?: boolean
  onRequireAuth?: () => void
  onAlreadyInCart?: () => void
  onAdded?: (flyDurationMs: number) => void
  onError?: (errorMessage: string) => void
}

export function useAddToCartWithFly() {
  const queryClient = useQueryClient()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const inFlightIdsRef = useRef<Set<string>>(new Set())
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([])

  useEffect(() => {
    return () => {
      timersRef.current.forEach((timer) => clearTimeout(timer))
      timersRef.current = []
    }
  }, [])

  const scheduleTimer = useCallback((fn: () => void, delayMs: number) => {
    if (delayMs <= 0) {
      fn()
      return
    }
    const timer = setTimeout(() => {
      timersRef.current = timersRef.current.filter((item) => item !== timer)
      fn()
    }, delayMs)
    timersRef.current.push(timer)
  }, [])

  const addToCartWithFly = useCallback(
    async ({
      courseId,
      thumbnailUrl,
      sourceRef,
      isInCart = false,
      onRequireAuth,
      onAlreadyInCart,
      onAdded,
      onError,
    }: AddToCartWithFlyOptions): Promise<boolean> => {
      if (!isAuthenticated) {
        onRequireAuth?.()
        return false
      }

      if (!courseId) return false

      if (isInCart) {
        onAlreadyInCart?.()
        return false
      }

      if (inFlightIdsRef.current.has(courseId)) {
        return false
      }

      inFlightIdsRef.current.add(courseId)
      const initialPoint = sourceRef ? await measureViewCenter(sourceRef) : null

      try {
        await cartService.addToCart(courseId)

        const currentPoint = sourceRef ? await measureViewCenter(sourceRef) : null
        const resolvedThumbnail = thumbnailUrl ? resolveMediaUrl(thumbnailUrl) : undefined

        const { launched, durationMs } = await triggerCartFlyAnimation({
          sourcePoint: currentPoint ?? initialPoint ?? undefined,
          thumbnailUrl: resolvedThumbnail,
        })

        const cacheSyncDelayMs = launched ? Math.round(durationMs * 0.84) : 0
        scheduleTimer(() => {
          void queryClient.invalidateQueries({ queryKey: cartKeys.all })
        }, cacheSyncDelayMs)

        scheduleTimer(() => {
          onAdded?.(launched ? durationMs : 0)
        }, launched ? durationMs : 0)

        return true
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : ''
        const lowerMsg = msg.toLowerCase()
        const alreadyExists =
          lowerMsg.includes('đã có trong giỏ') ||
          lowerMsg.includes('already in cart') ||
          lowerMsg.includes('conflict')

        if (alreadyExists) {
          void queryClient.invalidateQueries({ queryKey: cartKeys.all })
          onAlreadyInCart?.()
        } else {
          onError?.(msg)
        }
        return false
      } finally {
        inFlightIdsRef.current.delete(courseId)
      }
    },
    [isAuthenticated, queryClient, scheduleTimer],
  )

  return { addToCartWithFly }
}
