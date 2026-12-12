// Chuyển link thông báo (đường dẫn Web hoặc route Mobile) thành route của ứng dụng di động.
export interface NotificationRouteInput {
  action_url?: string | null
  notification_type?: string | null
  notification_category?: string | null
  source_service?: string | null
  source_id?: string | null
  data?: Record<string, unknown> | null
}

const clean = (input?: string | null) => {
  let url = (input || '').trim()
  if (url.startsWith('undefined')) url = url.replace(/^undefined/, '')
  if (/^https?:\/\//.test(url)) url = url.match(/https?:\/\/[^/]+(\/.*)?/)?.[1] || ''
  return url
}

export function resolveNotificationRoute(item: NotificationRouteInput): string | null {
  if (item.notification_type === 'COURSE_GRADE_ADJUSTED' && typeof item.data?.course_id === 'string') {
    return `/course/${encodeURIComponent(item.data.course_id)}`
  }
  if (item.notification_type === 'PRACTICE_REVIEW_RESOLVED' && item.source_id) {
    const screen = item.data?.skill === 'SPEAKING' ? 'speaking-result' : 'writing-result'
    return `/practice/${screen}?submission_id=${encodeURIComponent(item.source_id)}`
  }
  const url = clean(item.action_url)

  // Kết quả một lần thi cụ thể: Web dùng /exams/attempts/:id hoặc /exam-history/:id.
  const attempt = url.match(/\/(?:exams\/attempts|exam-history|toeic\/attempt)\/([a-zA-Z0-9_-]+)/)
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
