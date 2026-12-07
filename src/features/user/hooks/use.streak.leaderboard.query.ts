// Hook React Query lấy bảng xếp hạng chuỗi ngày học (Streak) cao nhất toàn hệ thống
import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { userService, type LeaderboardEntry } from '@/features/user/services/user.service'

function getEffectiveStreak(entry: LeaderboardEntry): number {
  return Math.max(entry.current_streak ?? 0, entry.streak_days ?? 0)
}

export function useTopStreakLeaderboardQuery(limit: number = 50) {
  const query = useQuery({
    queryKey: ['users', 'leaderboard', 'streak', limit],
    queryFn: () => userService.getLeaderboard({ timeframe: 'streak', limit }),
    staleTime: 60 * 1000,
  })

  const rankedLeaders = useMemo(() => {
    const raw = query.data ?? []
    return [...raw]
      .sort((a, b) => {
        const streakDiff = getEffectiveStreak(b) - getEffectiveStreak(a)
        if (streakDiff !== 0) return streakDiff
        const longestDiff = (b.longest_streak ?? 0) - (a.longest_streak ?? 0)
        return longestDiff
      })
      .map((entry, idx) => ({
        ...entry,
        rank: idx + 1,
        current_streak: getEffectiveStreak(entry),
      }))
  }, [query.data])

  const champion = rankedLeaders.length > 0 ? rankedLeaders[0] : null

  return {
    ...query,
    leaders: rankedLeaders,
    champion,
  }
}

export function useMonthlyStudyTimeLeaderboardQuery(limit: number = 50) {
  const query = useQuery({
    queryKey: ['users', 'leaderboard', 'study_time', limit],
    queryFn: () => userService.getLeaderboard({ timeframe: 'study_time', limit }),
    staleTime: 60 * 1000,
  })

  const rankedLeaders = useMemo(() => {
    const raw = query.data ?? []
    return [...raw]
      .sort((a, b) => (b.study_minutes ?? 0) - (a.study_minutes ?? 0))
      .map((entry, idx) => ({
        ...entry,
        rank: idx + 1,
        study_minutes: Math.max(0, Math.round(entry.study_minutes ?? 0)),
      }))
  }, [query.data])

  return {
    ...query,
    leaders: rankedLeaders,
  }
}
