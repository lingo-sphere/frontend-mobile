// Quản lý Query Keys tập trung cho phân hệ bảng xếp hạng trên ứng dụng di động

export const leaderboardKeys = {
  all: ['leaderboard'] as const,
  byPeriod: (period: 'weekly' | 'all-time' | 'monthly' = 'weekly') =>
    [...leaderboardKeys.all, period] as const,
}
