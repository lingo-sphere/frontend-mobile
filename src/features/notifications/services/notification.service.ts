// Dịch vụ API xử lý danh sách thông báo và đánh dấu đã đọc trên ứng dụng di động
import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import type { Notification, RegisterDevicePayload } from '@/features/notifications/types/notification.types'

export interface NotificationPreferences {
  push_enabled?: boolean
  email_enabled?: boolean
  in_app_enabled?: boolean
  quiet_hours_enabled?: boolean
  quiet_hours_start?: string
  quiet_hours_end?: string
}

export const notificationService = {
  async getMyNotifications(params?: { is_read?: boolean; category?: string }): Promise<Notification[]> {
    try {
      const queryParts: string[] = []
      if (params?.is_read !== undefined) queryParts.push(`is_read=${params.is_read}`)
      if (params?.category) queryParts.push(`category=${params.category}`)
      const query = queryParts.length > 0 ? `?${queryParts.join('&')}` : ''

      const res = await api.get<Notification[]>(`${API_CONFIG.ENDPOINTS.NOTIFICATIONS.MY}${query}`)
      return Array.isArray(res) ? res : []
    } catch {
      return []
    }
  },

  async markAsRead(notificationId: string): Promise<Notification | null> {
    try {
      return await api.put<Notification>(API_CONFIG.ENDPOINTS.NOTIFICATIONS.MARK_READ(notificationId))
    } catch {
      return null
    }
  },

  async markAllAsRead(): Promise<boolean> {
    try {
      await api.put(API_CONFIG.ENDPOINTS.NOTIFICATIONS.MARK_ALL_READ)
      return true
    } catch {
      return false
    }
  },

  async registerDevice(payload: RegisterDevicePayload): Promise<boolean> {
    try {
      await api.post(API_CONFIG.ENDPOINTS.NOTIFICATIONS.REGISTER_DEVICE, payload)
      return true
    } catch {
      return false
    }
  },

  async unregisterDevice(deviceId: string): Promise<boolean> {
    try {
      await api.delete(API_CONFIG.ENDPOINTS.NOTIFICATIONS.UNREGISTER_DEVICE(deviceId))
      return true
    } catch {
      return false
    }
  },

  async getPreferences(): Promise<NotificationPreferences | null> {
    try {
      return await api.get<NotificationPreferences>(API_CONFIG.ENDPOINTS.NOTIFICATIONS.PREFERENCES)
    } catch {
      return null
    }
  },

  async updatePreferences(
    payload: NotificationPreferences,
  ): Promise<NotificationPreferences | null> {
    return api.put<NotificationPreferences>(API_CONFIG.ENDPOINTS.NOTIFICATIONS.PREFERENCES, payload)
  },
}

