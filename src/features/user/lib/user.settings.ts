// Ánh xạ cấu hình tài khoản Mobile với hợp đồng GET/PUT /users/settings.
export const DAILY_GOAL_OPTIONS = [10, 20, 30, 45] as const
export const REMINDER_DAY_OPTIONS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const

export interface SettingsUiState {
  dailyGoal: number
  studyReminder: boolean
  soundEffects: boolean
  autoPlayAudio: boolean
  pushEnabled: boolean
  emailEnabled: boolean
  examNotification: boolean
  allNotificationsEnabled: boolean
  reminderTime: string
  reminderDays: string[]
  reminderTimezone: string
}

export function settingsFromServer(server: Record<string, unknown>): SettingsUiState {
  if (typeof server.study_duration_minutes !== 'number' || server.study_duration_minutes < 5) throw new Error('Invalid daily goal')
  const boolean = (key: string): boolean => {
    if (typeof server[key] !== 'boolean') throw new Error(`Invalid setting: ${key}`)
    return server[key]
  }
  return {
    dailyGoal: server.study_duration_minutes,
    studyReminder: boolean('is_reminder_enabled'),
    soundEffects: boolean('sound_effects_enabled'),
    autoPlayAudio: boolean('auto_play_audio'),
    pushEnabled: boolean('is_push_notification_enabled'),
    emailEnabled: boolean('is_email_notification_enabled'),
    examNotification: boolean('exam_notification_enabled'),
    allNotificationsEnabled: boolean('all_notifications_enabled'),
    reminderTime: typeof server.reminder_time === 'string' ? server.reminder_time : '20:00',
    reminderDays: Array.isArray(server.reminder_days) && server.reminder_days.length > 0
      ? server.reminder_days.filter((day): day is string => typeof day === 'string')
      : [...REMINDER_DAY_OPTIONS],
    reminderTimezone: typeof server.reminder_timezone === 'string' ? server.reminder_timezone : 'Asia/Ho_Chi_Minh',
  }
}

export function settingsToServer(patch: Partial<SettingsUiState>): Record<string, unknown> {
  const mapping: Partial<Record<keyof SettingsUiState, string>> = {
    dailyGoal: 'study_duration_minutes', studyReminder: 'is_reminder_enabled',
    soundEffects: 'sound_effects_enabled', autoPlayAudio: 'auto_play_audio',
    pushEnabled: 'is_push_notification_enabled', emailEnabled: 'is_email_notification_enabled',
    examNotification: 'exam_notification_enabled', reminderTime: 'reminder_time',
    reminderDays: 'reminder_days', reminderTimezone: 'reminder_timezone',
  }
  return Object.fromEntries(Object.entries(patch).flatMap(([key, value]) => {
    const target = mapping[key as keyof SettingsUiState]
    return target && value !== undefined ? [[target, value]] : []
  }))
}
