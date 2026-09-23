// Hook truy vấn hồ sơ người dùng, gamification và nhật ký hoạt động bằng TanStack Query
import { useQuery } from '@tanstack/react-query'
import { userService, type GamificationProfile, type UserProfileResponse } from '@/features/user/services/user.service'

export function useUserProfileQuery(enabled = true) {
  return useQuery<UserProfileResponse>({
    queryKey: ['user', 'profile'],
    queryFn: () => userService.getProfile(),
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useGamificationProfileQuery(enabled = true) {
  return useQuery<GamificationProfile>({
    queryKey: ['user', 'gamification'],
    queryFn: () => userService.getGamificationProfile(),
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useMyDailyActivitiesQuery(enabled = true) {
  return useQuery<Array<Record<string, unknown>>>({
    queryKey: ['user', 'daily-activities'],
    queryFn: () => userService.getMyDailyActivities(),
    enabled,
    staleTime: 30 * 1000,
  })
}

export function useMyXpLogsQuery(enabled = true) {
  return useQuery<Array<Record<string, unknown>>>({
    queryKey: ['user', 'xp-logs'],
    queryFn: () => userService.getMyXpLogs(),
    enabled,
    staleTime: 30 * 1000,
  })
}

export function useMyAchievementsQuery(enabled = true) {
  return useQuery<Array<Record<string, unknown>>>({
    queryKey: ['user', 'achievements'],
    queryFn: () => userService.getMyAchievements(),
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useMyDailyGoalsQuery(enabled = true) {
  return useQuery<Array<Record<string, unknown>>>({
    queryKey: ['user', 'daily-goals'],
    queryFn: () => userService.getMyDailyGoals(),
    enabled,
    staleTime: 30 * 1000,
  })
}
