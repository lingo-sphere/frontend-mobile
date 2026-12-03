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
