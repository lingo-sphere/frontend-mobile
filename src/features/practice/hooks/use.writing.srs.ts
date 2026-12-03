import { useCallback, useEffect } from 'react'
import { AppState } from 'react-native'
import { useFocusEffect } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { writingSrsService } from '@/features/practice/services/writing.srs.service'
import { writingSrsKey, type WritingSrsFilter } from '@/features/practice/types/writing.srs'
function useRefreshOnActive(refetch: () => unknown, enabled: boolean) {
  useFocusEffect(
    useCallback(() => {
      if (enabled) void refetch()
    }, [refetch, enabled]),
  )
  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active' && enabled) void refetch()
    })
    return () => listener.remove()
  }, [refetch, enabled])
}
export function useWritingSrsQuery(filters: WritingSrsFilter, enabled = true) {
  const user = useAuthStore((state) => state.user?.user_id || state.user?.id)
  const query = useQuery({
    queryKey: [...writingSrsKey, user, 'list', filters],
    queryFn: () => writingSrsService.list(filters),
    enabled: enabled && !!user,
    staleTime: 15000,
  })
  useRefreshOnActive(query.refetch, enabled && !!user)
  return query
}
export function useWritingSrsDetail(id: string | null) {
  const user = useAuthStore((state) => state.user?.user_id || state.user?.id)
  return useQuery({
    queryKey: [...writingSrsKey, user, 'detail', id],
    queryFn: () => writingSrsService.detail(id!),
    enabled: !!id && !!user,
    staleTime: 0,
  })
}
export function useWritingReviewSession(id: string | null) {
  const user = useAuthStore((state) => state.user?.user_id || state.user?.id)
  const query = useQuery({
    queryKey: [...writingSrsKey, user, 'session', id],
    queryFn: () => writingSrsService.session(id!),
    enabled: !!id && !!user,
    staleTime: 0,
    retry: false,
  })
  useRefreshOnActive(query.refetch, !!id && !!user)
  return query
}
