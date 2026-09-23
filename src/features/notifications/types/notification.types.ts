// Định nghĩa các kiểu dữ liệu thông báo và phân loại thông báo trên ứng dụng di động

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
  action_type?: string
  action_url?: string
  priority: NotificationPriority
  is_pinned?: boolean
  is_read: boolean
  read_at?: string
  created_at: string
}

export function getCategoryLabel(category: NotificationCategory): string {
  const labelsVi: Record<NotificationCategory, string> = {
    AUTH: 'Bảo mật',
    SUBSCRIPTION: 'Gói VIP',
    USER: 'Tài khoản',
    VOCABULARY: 'Từ vựng',
    PRACTICE: 'Luyện tập',
    EXAM: 'Bài thi',
    COURSE: 'Khóa học',
    AI: 'Gia sư AI',
    GAMIFICATION: 'Nhiệm vụ',
    MARKETING: 'Ưu đãi',
    SYSTEM: 'Hệ thống',
  }
  return labelsVi[category] || category
}
