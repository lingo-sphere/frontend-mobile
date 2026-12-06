// Chính sách thời gian/lượt thu Speaking, nhớ độ khó đã chọn và chuỗi ngày luyện (đồng bộ với Web).
import AsyncStorage from '@react-native-async-storage/async-storage'
import type { SpeakingPolicy } from '@/features/practice/services/practice.service'
import type { DifficultyLevel } from '@/features/practice/types/speaking'

const STORAGE_KEY = 'lingosphere_speaking_time_mode'

export async function getSavedSpeakingTimeModePreference(): Promise<DifficultyLevel> {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY)
    return saved === 'EASY' || saved === 'MEDIUM' || saved === 'HARD' ? saved : 'MEDIUM'
  } catch {
    return 'MEDIUM'
  }
}

export async function saveSpeakingTimeModePreference(mode: DifficultyLevel): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, mode)
  } catch {
    console.warn('[SpeakingTimeMode] Failed to save preference')
  }
}

interface TieredExercise {
  preparation_time_seconds?: number
  response_time_seconds?: number
  tiered_time_limits?: Partial<
    Record<'easy' | 'medium' | 'hard', Partial<SpeakingPolicy> | null | undefined>
  > | null
}

/** Phải khớp `speakingPolicy` ở backend: thiếu tier thì dùng giới hạn chung của bài. */
export function resolveSpeakingPolicy(
  exercise: TieredExercise,
  difficulty: DifficultyLevel,
): SpeakingPolicy {
  const tier = exercise.tiered_time_limits?.[difficulty.toLowerCase() as 'easy' | 'medium' | 'hard']
  return {
    preparation_time_seconds: tier?.preparation_time_seconds ?? exercise.preparation_time_seconds ?? 30,
    response_time_seconds: tier?.response_time_seconds ?? exercise.response_time_seconds ?? 45,
    show_hints: tier?.show_hints ?? true,
    max_record_attempts: tier?.max_record_attempts ?? 3,
  }
}

export function longestSpeakingStreak(
  attempts: Array<{ completed_at?: string; created_at?: string }>,
): number {
  const days = [
    ...new Set(
      attempts
        .map((row) => {
          const date = new Date(row.completed_at || row.created_at || '')
          return Number.isFinite(date.getTime())
            ? Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
            : NaN
        })
        .filter(Number.isFinite),
    ),
  ].sort((a, b) => a - b)
  let best = 0
  let current = 0
  let previous = -Infinity
  for (const day of days) {
    current = day - previous === 86400000 ? current + 1 : 1
    best = Math.max(best, current)
    previous = day
  }
  return best
}
