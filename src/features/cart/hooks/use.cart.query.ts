// Custom hook quản lý truy vấn và đồng bộ giỏ hàng cho ứng dụng di động bằng TanStack Query
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { cartService } from '@/features/cart/services/cart.service'
import { cartKeys } from '@/features/cart/keys/cart.keys'
import type { Cart } from '@/features/cart/types/cart.types'
import { useAuthStore } from '@/features/auth/store/auth.store'

export function useCartQuery(enabled = true) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  return useQuery<Cart>({
    queryKey: cartKeys.mine(),
    queryFn: () => cartService.getCart(),
    enabled: isAuthenticated && enabled,
    staleTime: 30 * 1000,
  })
}

export function useAddToCartMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (courseId: string) => cartService.addToCart(courseId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKeys.all })
    },
  })
}
