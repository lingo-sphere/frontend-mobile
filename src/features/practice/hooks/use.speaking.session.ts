// Phiên thu âm Speaking: server cấp chính sách và đếm lượt thu (giống Web).
import { useCallback, useRef, useState } from 'react'
import { randomUUID } from 'expo-crypto'
import { practiceService, type SpeakingPolicy } from '@/features/practice/services/practice.service'
import type { DifficultyLevel } from '@/features/practice/types/speaking'

export interface RecordingSubmission {
  recording_session_id: string
  recording_take_id: string
}

interface SessionRef {
  key: string
  id: string
  pending?: Promise<void>
  ready?: boolean
  policy?: SpeakingPolicy
}

export function useSpeakingSession(exerciseId: string, difficulty: DifficultyLevel) {
  const sessionRef = useRef<SessionRef | null>(null)
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [serverPolicy, setServerPolicy] = useState<{ key: string; value: SpeakingPolicy } | null>(null)

  const ensure = useCallback(async () => {
    const key = `${exerciseId}:${difficulty}`
    if (sessionRef.current?.key !== key) {
      sessionRef.current = { key, id: randomUUID() }
      setCounts({})
    }
    const session = sessionRef.current!
    if (!session.ready) {
      session.pending ??= practiceService
        .startSpeakingSession({
          exercise_id: exerciseId,
          difficulty_chosen: difficulty,
          recording_session_id: session.id,
        })
        .then((result) => {
          session.ready = true
          session.policy = result.policy
          if (sessionRef.current === session) {
            setCounts(result.counts)
            setServerPolicy({ key: session.key, value: result.policy })
          }
        })
        .finally(() => {
          session.pending = undefined
        })
      await session.pending
    }
    return session.id
  }, [exerciseId, difficulty])

  const reserve = useCallback(
    async (turn = 0): Promise<RecordingSubmission> => {
      const id = await ensure()
      const take = randomUUID()
      const result = await practiceService.reserveSpeakingTake(id, {
        recording_take_id: take,
        turn_number: turn,
      })
      setCounts((prev) => ({ ...prev, [`turn_${turn}`]: result.count }))
      return { recording_session_id: id, recording_take_id: take }
    },
    [ensure],
  )

  /** Bắt đầu phiên mới (sau khi đã nộp bài hoặc muốn làm lại từ đầu). */
  const reset = useCallback(() => {
    sessionRef.current = null
    setCounts({})
    setServerPolicy(null)
  }, [])

  const getPolicy = useCallback(() => sessionRef.current?.policy, [])

  return {
    ensure,
    reserve,
    reset,
    counts,
    getPolicy,
    policy: serverPolicy?.key === `${exerciseId}:${difficulty}` ? serverPolicy.value : null,
  }
}
