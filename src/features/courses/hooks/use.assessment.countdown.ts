// Đồng hồ bài thi theo hạn máy chủ, dừng tại thời điểm nộp bài.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { remainingAssessmentSeconds } from '@/features/courses/lib/assessment.lifecycle'

export function useAssessmentCountdown(deadline: string | null, enabled: boolean, onExpire: () => void, submittedAt?: string | null, serverClockOffsetMs = 0): number {
  const [now, setNow] = useState(() => Date.now())
  const callback = useRef(onExpire)
  const enabledRef = useRef(enabled)
  useLayoutEffect(() => { enabledRef.current = enabled })
  useLayoutEffect(() => { callback.current = onExpire })
  const expired = useRef<string | null>(null)

  useEffect(() => {
    if (!deadline || !enabled) return
    let active = true
    const update = () => {
      if (!active || !enabledRef.current) return
      const timestamp = Date.now()
      const next = remainingAssessmentSeconds(deadline, timestamp + serverClockOffsetMs)
      setNow(timestamp)
      if (next === 0 && expired.current !== deadline) {
        expired.current = deadline
        callback.current()
      }
    }
    queueMicrotask(update)
    const timer = setInterval(update, 500)
    const app = AppState.addEventListener('change', (status) => {
      if (status === 'active') update()
    })
    return () => {
      active = false
      clearInterval(timer)
      app.remove()
    }
  }, [deadline, enabled, serverClockOffsetMs])

  return remainingAssessmentSeconds(deadline, submittedAt ? Date.parse(submittedAt) : now + serverClockOffsetMs)
}
