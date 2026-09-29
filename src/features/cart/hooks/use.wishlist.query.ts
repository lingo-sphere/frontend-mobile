// Custom hook quản lý truy vấn và đồng bộ danh sách khóa học yêu thích trên ứng dụng di động
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { wishlistService } from '@/features/cart/services/wishlist.service'
import { wishlistKeys } from '@/features/cart/keys/wishlist.keys'
import type { Wishlist } from '@/features/cart/types/wishlist.types'
import { useAuthStore } from '@/features/auth/store/auth.store'

export function useWishlistQuery(enabled = true) {
  return useQuery<Wishlist>({
    queryKey: wishlistKeys.mine(),
    queryFn: () => wishlistService.getWishlist(),
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useToggleWishlistMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (courseId: string) => wishlistService.toggleWishlist(courseId),
    onMutate: async (courseId: string) => {
      await queryClient.cancelQueries({ queryKey: wishlistKeys.mine() })
      const previousWishlist = queryClient.getQueryData<Wishlist>(wishlistKeys.mine())
      if (previousWishlist) {
        const exists = previousWishlist.items.some((i) => i.course_id === courseId)
        const updatedItems = exists
          ? previousWishlist.items.filter((i) => i.course_id !== courseId)
          : [...previousWishlist.items, { course_id: courseId, title: '', price: 0 }]
        queryClient.setQueryData<Wishlist>(wishlistKeys.mine(), {
          ...previousWishlist,
          items: updatedItems,
          total_items: updatedItems.length,
        })
      }
      return { previousWishlist }
    },
    onError: (_err, _courseId, context) => {
      if (context?.previousWishlist !== undefined) {
        queryClient.setQueryData(wishlistKeys.mine(), context.previousWishlist)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: wishlistKeys.all })
    },
  })
}

export function useRemoveWishlistMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (courseId: string) => wishlistService.removeFromWishlist(courseId),
    onMutate: async (courseId: string) => {
      await queryClient.cancelQueries({ queryKey: wishlistKeys.mine() })
      const previousWishlist = queryClient.getQueryData<Wishlist>(wishlistKeys.mine())
      if (previousWishlist) {
        const updatedItems = previousWishlist.items.filter((i) => i.course_id !== courseId)
        queryClient.setQueryData<Wishlist>(wishlistKeys.mine(), {
          ...previousWishlist,
          items: updatedItems,
          total_items: updatedItems.length,
        })
      }
      return { previousWishlist }
    },
    onError: (_err, _courseId, context) => {
      if (context?.previousWishlist !== undefined) {
        queryClient.setQueryData(wishlistKeys.mine(), context.previousWishlist)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: wishlistKeys.all })
    },
  })
}

export function useWishlist(enabled = true) {
  const currentUser = useAuthStore((s) => s.user)
  const isQueryEnabled = Boolean(currentUser) && enabled
  const query = useWishlistQuery(isQueryEnabled)
  const toggleMutation = useToggleWishlistMutation()
  const removeMutation = useRemoveWishlistMutation()

  const wishlist = query.data ?? null
  const items = wishlist?.items ?? []
  const totalItems = wishlist?.total_items ?? items.length

  const isInWishlist = (courseId: string) => {
    if (!currentUser) return false
    return items.some((i) => i.course_id === courseId)
  }

  return {
    ...query,
    wishlist,
    items,
    totalItems,
    isInWishlist,
    toggleWishlist: toggleMutation.mutateAsync,
    removeFromWishlist: removeMutation.mutateAsync,
    isToggling: toggleMutation.isPending,
    isRemoving: removeMutation.isPending,
  }
}
