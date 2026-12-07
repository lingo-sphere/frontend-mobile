import AsyncStorage from '@react-native-async-storage/async-storage'
import type { ExerciseType, TimeMode } from '@/features/practice/types/writing.practice'
import { WRITING_TIME_CONFIGS } from '@/features/practice/types/writing.practice'

// Same calculation as web: the catalogue's estimated duration is the standard pace.
export function writingTimeOptions(
  type: ExerciseType,
  estimatedMinutes?: number,
) {
  const base =
    estimatedMinutes && estimatedMinutes > 0
      ? estimatedMinutes
      : Math.round((WRITING_TIME_CONFIGS[type]?.normal || 600) / 60)
  const fast =
    base <= 8
      ? Math.max(3, base - 3)
      : base <= 12
        ? Math.max(5, base - 5)
        : base <= 16
          ? base - 5
          : Math.round(base * 0.7)
  const slow =
    base <= 8 ? base + 4 : base <= 16 ? base + 5 : Math.round(base * 1.4)
  return {
    fast: fast * 60,
    normal: base * 60,
    slow: slow * 60,
  } satisfies Record<TimeMode, number>
}

const TIME_MODE_KEY = 'lingosphere_writing_time_mode'

// Nhớ mức Nhanh/Trung bình/Chậm đã chọn, cùng khóa và định dạng với Web.
export async function getSavedWritingTimeMode(): Promise<TimeMode | null> {
  try {
    const raw = await AsyncStorage.getItem(TIME_MODE_KEY)
    const mode = raw ? (JSON.parse(raw) as { mode?: string }).mode : null
    return mode === 'fast' || mode === 'normal' || mode === 'slow' ? mode : null
  } catch {
    return null
  }
}

export async function saveWritingTimeMode(
  mode: TimeMode,
  exerciseType: ExerciseType,
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      TIME_MODE_KEY,
      JSON.stringify({ mode, exerciseType, updatedAt: new Date().toISOString() }),
    )
  } catch {
    console.warn('[WritingTimeMode] Failed to save preference')
  }
}
