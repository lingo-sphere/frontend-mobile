// Chuyển link thông báo (đường dẫn Web hoặc route Mobile) thành route của ứng dụng di động.
import type { QueryClient } from '@tanstack/react-query'
export interface NotificationRouteInput {
  action_url?: string | null
  notification_type?: string | null
  notification_category?: string | null
  source_service?: string | null
  source_id?: string | null
  data?: Record<string, unknown> | null
}

export function refreshReviewedResult(client: Pick<QueryClient, 'invalidateQueries'>, notification: NotificationRouteInput) {
  if (!['COURSE_GRADE_ADJUSTED', 'COURSE_TEST_GRADED', 'EXAM_SCORE_UPDATED', 'PRACTICE_REVIEW_RESOLVED'].includes(notification.notification_type || '')) return
  const data = notification.data || {}
  const ids = new Set([notification.source_id, data.session_id, data.attempt_id, data.submission_id]
    .filter((value): value is string => typeof value === 'string' && Boolean(value)))
  const historyParts = ['history', 'course-attempts', 'test-attempts', 'exam-history', 'attempts', 'submissions', 'my-submissions']
  void client.invalidateQueries({ predicate: ({ queryKey }) =>
    queryKey.some(key => typeof key === 'string' && ids.has(key)) ||
    (['toeic', 'progress', 'speaking', 'writing'].includes(String(queryKey[0])) ||
      (queryKey[0] === 'practice' && (queryKey.includes('speaking') || queryKey.includes('writing')))) &&
    queryKey.some(key => typeof key === 'string' && historyParts.includes(key)) })
}

const clean = (input?: string | null) => {
  let url = (input || '').trim()
  if (url.startsWith('undefined')) url = url.replace(/^undefined/, '')
  if (/^https?:\/\//.test(url)) url = url.match(/https?:\/\/[^/]+(\/.*)?/)?.[1] || ''
  return url
}

export function resolveNotificationRoute(item: NotificationRouteInput): string | null {
  const url = clean(item.action_url)
  const data = item.data || {}
  const params = new URLSearchParams(url.split('?')[1]?.split('#')[0] || '')
  const attempt = url.match(/\/(?:exams\/attempts|exam-history|toeic\/attempt)\/([a-zA-Z0-9_-]+)/)
  const courseReview = ['COURSE_GRADE_ADJUSTED', 'COURSE_TEST_GRADED'].includes(item.notification_type || '')
  if (courseReview || params.get('sourceType') === 'COURSE') {
    const sessionId = typeof data.session_id === 'string' ? data.session_id : attempt?.[1]
    if (sessionId) {
      const query = new URLSearchParams({ sourceType: 'COURSE' })
      const courseId = typeof data.course_id === 'string' ? data.course_id : params.get('courseId')
      if (courseId) query.set('courseId', courseId)
      return `/exam-history/${encodeURIComponent(sessionId)}?${query}`
    }
    if (typeof data.course_id === 'string') return `/course/${encodeURIComponent(data.course_id)}`
  }
  const practiceResult = url.match(/^\/(speaking|writing)\/result\/([^/?#]+)/)
  const nativeResult = url.match(/^\/practice\/(speaking|writing)-result(?:\?|$)/)
  if (item.notification_type === 'PRACTICE_REVIEW_RESOLVED' || practiceResult || nativeResult) {
    const skill = typeof data.skill === 'string' ? data.skill.toLowerCase() : practiceResult?.[1] || nativeResult?.[1]
    const id = typeof data.submission_id === 'string' ? data.submission_id
      : practiceResult?.[2] || params.get('submission_id') || item.source_id
    if (id && (skill === 'speaking' || skill === 'writing')) {
      return `/practice/${skill}-result?submission_id=${encodeURIComponent(id)}`
    }
  }

  // Kết quả một lần thi cụ thể: Web dùng /exams/attempts/:id hoặc /exam-history/:id.
  if (attempt?.[1]) return `/toeic/attempt/${attempt[1]}`

  const course = url.match(/\/course\/([a-zA-Z0-9_-]+)/)
  if (course?.[1]) return `/course/${course[1]}`
  if (url === '/courses' || url.startsWith('/courses/')) return '/(tabs)/courses'

  if (url.startsWith('/toeic') || url.startsWith('/exams')) return '/toeic'
  if (url.startsWith('/placement')) return '/placement-test'

  if (url.startsWith('/vocabulary')) {
    if (url.includes('notebook')) return '/vocabulary/notebook'
    if (url.includes('review')) return '/vocabulary/srs-review'
    return '/(tabs)/vocabulary'
  }

  if (url.startsWith('/practice') || url.startsWith('/reading') || url.startsWith('/grammar') || url.startsWith('/listening') || url.startsWith('/writing') || url.startsWith('/speaking')) {
    if (url.startsWith('/practice/mistakes')) return '/practice/mistakes'
    if (url.startsWith('/practice/grammar') || url.startsWith('/grammar')) return '/practice/grammar'
    if (url.startsWith('/practice/listening') || url.startsWith('/listening')) return '/practice/listening'
    if (url.startsWith('/practice/writing') || url.startsWith('/writing')) return '/practice/writing'
    if (url.startsWith('/practice/reading') || url.startsWith('/reading')) return '/practice/reading'
    if (url.startsWith('/practice/speaking') || url.startsWith('/speaking')) return '/practice/speaking'
    return '/(tabs)/practice'
  }

  if (url.startsWith('/progress') || url.startsWith('/gamification') || url.startsWith('/achievements')) return '/progress'
  if (url.startsWith('/subscription') || url.startsWith('/upgrade') || url.startsWith('/pricing')) return '/upgrade'
  if (url.startsWith('/settings') || url.startsWith('/auth')) return '/settings'
  if (url.startsWith('/profile')) return '/(tabs)/profile'
  if (url.startsWith('/cart')) return '/cart'
  if (url.startsWith('/ai')) return '/ai/chat'

  if (item.source_id && (item.notification_category === 'COURSE' || item.source_service === 'COURSE'))
    return `/course/${item.source_id}`
  if (item.notification_category === 'GAMIFICATION') return '/progress'
  return null
}
