// Nộp đáp án hiện tại khi rời màn hình thi, đưa ứng dụng ra nền hoặc tải lại bản web.
import { useEffect, useLayoutEffect, useRef } from 'react'
import { AppState, Platform } from 'react-native'
import { courseService, type CourseTestAnswerPayload } from '@/features/courses/services/course.service'

export function useCourseAssessmentExit(options: {
  sessionId: string | null
  active: boolean
  answers: CourseTestAnswerPayload[]
  submitInBackground: () => Promise<boolean>
}) {
  const latest = useRef(options)
  const mounted = useRef(false)
  const sent = useRef(false)
  useLayoutEffect(() => { latest.current = options })
  useEffect(() => { sent.current = false }, [options.sessionId])
  useEffect(() => {
    mounted.current = true
    const submitOnLeave = () => {
      const current = latest.current
      if (!current.active || !current.sessionId || sent.current) return
      sent.current = true
      void courseService.submitCourseAssessmentOnLeave(current.sessionId, current.answers)
        .catch(() => { sent.current = false })
    }
    const listener = AppState.addEventListener('change', (state) => {
      const current = latest.current
      if (state !== 'background' || !current.active || !current.sessionId || sent.current) return
      sent.current = true
      void courseService.submitCourseAssessmentOnLeave(current.sessionId, current.answers)
        .then(() => current.submitInBackground())
        .then((saved) => { if (!saved) sent.current = false })
        .catch(() => { sent.current = false })
    })
    if (Platform.OS === 'web') window.addEventListener('pagehide', submitOnLeave)
    return () => {
      mounted.current = false
      listener.remove()
      if (Platform.OS === 'web') window.removeEventListener('pagehide', submitOnLeave)
      queueMicrotask(() => { if (!mounted.current) submitOnLeave() })
    }
  }, [])
}
