import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { api } from '@/services/api.client'
import { resolveMediaUrl } from '@/lib/media.utils'

/** Resolve metadata IDs to storage keys before using the shared dynamic media URL. */
export function useWritingImage(imageId?: string, enabled = true) {
  const owner = useAuthStore((state) => state.user?.user_id || state.user?.id)
  return useQuery({
    queryKey: ['writing-image', owner, imageId],
    queryFn: async () => {
      if (!imageId) return ''
      if (/^[a-f\d]{24}$/i.test(imageId)) {
        const file = await api.get<{ storage_key?: string }>(
          `/media/files/${imageId}`,
        )
        if (!file.storage_key) throw new Error('Image is unavailable')
        return resolveMediaUrl(file.storage_key)
      }
      return resolveMediaUrl(imageId)
    },
    enabled: enabled && !!imageId,
    staleTime: 300000,
  })
}
