import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { remainingAssessmentSeconds } from '../lib/assessment.lifecycle'

export function useAssessmentCountdown(deadline: string | null, enabled: boolean, onExpire: () => void): number {
  const [tickState, setTickState] = useState<{ deadline: string | null; seconds: number }>(() => ({
    deadline,
    seconds: remainingAssessmentSeconds(deadline),
  }))
  const callback = useRef(onExpire)
  useLayoutEffect(() => { callback.current = onExpire })
  const expired = useRef<string | null>(null)

  // Derive synchronously when deadline changes so null -> ISO never flashes 00:00 for 1 frame.
  const currentSeconds =
    tickState.deadline === deadline ? tickState.seconds : remainingAssessmentSeconds(deadline)

  // Reset expiration guard and sync display immediately whenever the server deadline changes.
  useEffect(() => {
    if (expired.current !== deadline) {
      expired.current = null
    }
    const next = remainingAssessmentSeconds(deadline)
    setTickState((prev) =>
      prev.deadline === deadline && prev.seconds === next ? prev : { deadline, seconds: next },
    )
  }, [deadline])

  useEffect(() => {
    if (!deadline || !enabled) return
    const update = () => {
      const next = remainingAssessmentSeconds(deadline)
      setTickState((prev) =>
        prev.deadline === deadline && prev.seconds === next ? prev : { deadline, seconds: next },
      )
      if (next === 0 && expired.current !== deadline) {
        expired.current = deadline
        callback.current()
      }
    }
    update()
    const timer = setInterval(update, 500)
    const app = AppState.addEventListener('change', (status) => {
      if (status === 'active') update()
    })
    return () => {
      clearInterval(timer)
      app.remove()
    }
  }, [deadline, enabled])

  return currentSeconds
}
