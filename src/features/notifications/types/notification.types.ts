// Định nghĩa các kiểu dữ liệu thông báo và phân loại thông báo trên ứng dụng di động
import i18n from '@/i18n/i18n.config'

export type NotificationCategory =
  | 'AUTH'
  | 'SUBSCRIPTION'
  | 'USER'
  | 'VOCABULARY'
  | 'PRACTICE'
  | 'EXAM'
  | 'COURSE'
  | 'AI'
  | 'GAMIFICATION'
  | 'MARKETING'
  | 'SYSTEM'

export type NotificationPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT' | 'CRITICAL'

export interface Notification {
  _id: string
  id?: string
  recipient_id: string
  notification_type: string
  notification_category: NotificationCategory
  title: string
  title_vi?: string
  content: string
  content_vi?: string
  data?: Record<string, unknown>
  source_service?: string
  source_id?: string
  action_type?: string
  action_url?: string
  action_params?: Record<string, unknown>
  action_label?: string
  action_label_vi?: string
  priority: NotificationPriority
  is_pinned?: boolean
  is_read: boolean
  read_at?: string
  created_at: string
}

export function getCategoryLabel(category: NotificationCategory): string {
  const catKey = 'cat' + category.charAt(0) + category.slice(1).toLowerCase()
  return i18n.t(`notifications.${catKey}`, { defaultValue: category })
}

export type DevicePlatform = 'IOS' | 'ANDROID' | 'WEB' | 'DESKTOP'

export interface RegisterDevicePayload {
  expected_user_id?: string
  device_id: string
  platform: DevicePlatform
  platform_version?: string
  push_token: string
  push_provider?: string
  device_name?: string
  device_model?: string
  app_version?: string
}
