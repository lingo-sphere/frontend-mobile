// Tiện ích thuần chuẩn hóa quyền VIP Premium và quyền truy cập khóa học đồng bộ với Web.
import type { User, UserProfileResponse } from '@/types/api.types'

type PremiumLike = {
  is_premium?: boolean | null
  subscription_expires_at?: string | null
  role?: string | null
}

/** Xác định gói VIP đang còn hiệu lực theo cờ `is_premium` hoặc mốc `subscription_expires_at` như Web. */
export function hasActiveSubscription(
  user: PremiumLike | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!user) return false
  if (user.is_premium) return true
  if (!user.subscription_expires_at) return false
  const expiresAtMs = Date.parse(user.subscription_expires_at)
  return Number.isFinite(expiresAtMs) && expiresAtMs > now.getTime()
}

/** Người dùng được mở khóa khóa học trực tiếp (VIP còn hạn, Instructor hoặc Admin). */
export function hasCourseAccessPrivileges(
  user: PremiumLike | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!user) return false
  return (
    hasActiveSubscription(user, now) ||
    user.role === 'INSTRUCTOR' ||
    user.role === 'ADMIN'
  )
}

/** Hợp nhất `user` từ auth với `profileRes` từ `/users/profile`, giữ đủ `subscription_expires_at` và `subscription_plan`. */
export function mergeAuthUserWithProfile(
  baseUser: User | null | undefined,
  profileRes: Partial<UserProfileResponse> | null | undefined,
  now: Date = new Date(),
): User | null {
  if (!baseUser && !profileRes?.profile) return null
  const profileUser: Partial<User> = profileRes?.profile ? { ...profileRes.profile } : {}
  if (profileRes?.gamification) {
    profileUser.streak_count =
      profileRes.gamification.current_streak ?? profileUser.streak_count
    profileUser.xp =
      profileRes.gamification.total_xp ?? profileUser.xp
  }

  const subscriptionExpiresAt =
    profileRes?.subscription_expires_at ||
    profileUser.subscription_expires_at ||
    baseUser?.subscription_expires_at ||
    null

  const subscriptionPlan =
    profileRes?.subscription_plan ||
    profileUser.subscription_plan ||
    baseUser?.subscription_plan ||
    null

  const isPremium = Boolean(
    hasActiveSubscription(baseUser, now) ||
      hasActiveSubscription(profileRes, now) ||
      hasActiveSubscription(profileUser, now),
  )

  return {
    ...(baseUser || ({} as User)),
    ...profileUser,
    is_premium: isPremium,
    subscription_expires_at: subscriptionExpiresAt,
    subscription_plan: subscriptionPlan,
  } as User
}
