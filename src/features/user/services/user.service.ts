// Dịch vụ xử lý các tương tác API liên quan đến thông tin người dùng và gamification cho ứng dụng di động
import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import type { UpdateUserProfilePayload } from '@/types/api.types'
import {
  UserSchema,
  UserProfileResponseSchema,
  GamificationProfileSchema,
  LeaderboardListSchema,
  type User,
  type UserProfileResponse,
  type GamificationProfile,
  type LeaderboardEntry,
} from '@/features/user/schemas/user.schema'

export type { User, UserProfileResponse, GamificationProfile, LeaderboardEntry }

export const userService = {
  async getProfile(): Promise<UserProfileResponse> {
    return api.get<UserProfileResponse>(API_CONFIG.ENDPOINTS.USERS.PROFILE, undefined, UserProfileResponseSchema)
  },

  async updateProfile(data: UpdateUserProfilePayload): Promise<User> {
    return api.put<User>(API_CONFIG.ENDPOINTS.USERS.PROFILE, data, UserSchema)
  },

  async uploadAvatar(fileUri: string, mimeType: string = 'image/jpeg'): Promise<string> {
    const rawName = fileUri.split('/').pop() || 'avatar.jpg'
    const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg'
    const filename = rawName.includes('.') ? rawName : `avatar.${ext}`
    const formData = new FormData()
    formData.append('file', {
      uri: fileUri,
      name: filename,
      type: mimeType,
    } as never)
    formData.append('folder', 'users/avatars')
    formData.append('source_context', 'USER_AVATAR')

    const res = await api.upload<{ file_url?: string; storage_key?: string; url?: string }>(
      '/media/upload',
      formData,
    )
    return res.file_url || res.storage_key || res.url || ''
  },

  async getGamificationProfile(): Promise<GamificationProfile> {
    return api.get<GamificationProfile>(API_CONFIG.ENDPOINTS.USERS.GAMIFICATION, undefined, GamificationProfileSchema)
  },

  async getLeaderboard(params?: {
    timeframe?: 'all' | 'weekly' | 'monthly' | 'streak' | 'study_time'
    limit?: number
  }): Promise<LeaderboardEntry[]> {
    return api.get<LeaderboardEntry[]>(
      API_CONFIG.ENDPOINTS.USERS.LEADERBOARD,
      // api.get đã tự bọc tham số thành axios params; bọc thêm { params } làm backend không nhận được timeframe/limit.
      params as Record<string, unknown> | undefined,
      LeaderboardListSchema,
    )
  },

  async getMyDailyActivities(): Promise<Array<Record<string, unknown>>> {
    return api.get<Array<Record<string, unknown>>>(API_CONFIG.ENDPOINTS.USERS.DAILY_ACTIVITIES)
  },

  async getMySettings(): Promise<Record<string, unknown>> {
    return api.get<Record<string, unknown>>(API_CONFIG.ENDPOINTS.USERS.SETTINGS)
  },

  async updateMySettings(settings: Record<string, unknown>): Promise<Record<string, unknown>> {
    return api.put<Record<string, unknown>>(API_CONFIG.ENDPOINTS.USERS.SETTINGS, settings)
  },

  async useStreakFreeze(): Promise<{ success: boolean }> {
    return api.post<{ success: boolean }>(API_CONFIG.ENDPOINTS.USERS.STREAK_FREEZE)
  },

  async getMyAchievements(): Promise<Array<Record<string, unknown>>> {
    return api.get<Array<Record<string, unknown>>>(API_CONFIG.ENDPOINTS.USERS.ACHIEVEMENTS)
  },

  async claimAchievementReward(achievementId: string): Promise<Record<string, unknown>> {
    return api.post<Record<string, unknown>>(`/users/achievements/${achievementId}/claim`)
  },

  async getMyDailyGoals(): Promise<Array<Record<string, unknown>>> {
    return api.get<Array<Record<string, unknown>>>(API_CONFIG.ENDPOINTS.USERS.DAILY_GOALS)
  },

  async setMyDailyGoal(goalData: Record<string, unknown>): Promise<Record<string, unknown>> {
    return api.post<Record<string, unknown>>(API_CONFIG.ENDPOINTS.USERS.DAILY_GOALS, goalData)
  },
}
