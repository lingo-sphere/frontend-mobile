// Ánh xạ cài đặt người dùng giữa màn Cài đặt Mobile và `GET/PUT /users/settings` (cùng DTO với Web).
export const DAILY_GOAL_OPTIONS = [10, 20, 30, 45] as const
export const REMINDER_DAY_OPTIONS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const

export interface SettingsUiState {
  dailyGoal: number
  studyReminder: boolean
  soundEffects: boolean
  reminderTime: string
  reminderDays: string[]
}

export const DEFAULT_SETTINGS_UI: SettingsUiState = {
  dailyGoal: 20,
  studyReminder: true,
  soundEffects: true,
  reminderTime: '20:00',
  reminderDays: [...REMINDER_DAY_OPTIONS],
}

const bool = (value: unknown, fallback: boolean) => (typeof value === 'boolean' ? value : fallback)

/** Chọn mốc mục tiêu gần nhất trong các lựa chọn của giao diện (server cho phép bất kỳ số phút từ 5). */
export function nearestDailyGoal(minutes: unknown): number {
  const value = Number(minutes)
  if (!Number.isFinite(value) || value <= 0) return DEFAULT_SETTINGS_UI.dailyGoal
  return DAILY_GOAL_OPTIONS.reduce((best, option) =>
    Math.abs(option - value) < Math.abs(best - value) ? option : best,
  )
}

export function normalizeReminderTime(value: unknown): string {
  if (typeof value === 'string' && /^\d{2}:\d{2}$/.test(value.trim())) {
    return value.trim()
  }
  return DEFAULT_SETTINGS_UI.reminderTime
}

export function normalizeReminderDays(value: unknown): string[] {
  if (!Array.isArray(value)) return [...DEFAULT_SETTINGS_UI.reminderDays]
  const valid = value.filter(
    (day): day is string =>
      typeof day === 'string' && (REMINDER_DAY_OPTIONS as readonly string[]).includes(day),
  )
  return valid.length > 0 ? valid : [...DEFAULT_SETTINGS_UI.reminderDays]
}

export function settingsFromServer(
  server: Record<string, unknown> | null | undefined,
): SettingsUiState {
  return {
    dailyGoal: nearestDailyGoal(server?.study_duration_minutes),
    studyReminder: bool(server?.is_reminder_enabled, DEFAULT_SETTINGS_UI.studyReminder),
    soundEffects: bool(server?.sound_effects_enabled, DEFAULT_SETTINGS_UI.soundEffects),
    reminderTime: normalizeReminderTime(server?.reminder_time),
    reminderDays: normalizeReminderDays(server?.reminder_days),
  }
}

export function settingsToServer(patch: Partial<SettingsUiState>): Record<string, unknown> {
  const body: Record<string, unknown> = {}
  if (patch.dailyGoal !== undefined) body.study_duration_minutes = patch.dailyGoal
  if (patch.studyReminder !== undefined) body.is_reminder_enabled = patch.studyReminder
  if (patch.soundEffects !== undefined) body.sound_effects_enabled = patch.soundEffects
  if (patch.reminderTime !== undefined) body.reminder_time = patch.reminderTime
  if (patch.reminderDays !== undefined) body.reminder_days = patch.reminderDays
  return body
}
