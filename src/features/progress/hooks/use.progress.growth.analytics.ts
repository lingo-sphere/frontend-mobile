// Quản lý và xử lý dữ liệu 2 biểu đồ tiến độ: điểm bài kiểm tra chương học và tiến trình TOEIC trên ứng dụng di động
import { useState, useMemo } from 'react'
import type { TestAttemptItem } from '@/features/progress/types/progress.types'
import type { Course, CourseEnrollment } from '@/types/api.types'

export interface GrowthChartDataPoint {
  stage: string
  score: number
  dateLabel: string
  fullDate?: string
  metaLabel?: string
  isBaseline?: boolean
  isTarget?: boolean
  tooltipExtra?: string
}

export interface ToeicExamHistoryItem {
  _id?: string
  attempt_id?: string
  exam_id?: string
  exam_title?: string
  exam_code?: string
  exam_type?: string
  is_system_placement?: boolean
  total_questions?: number
  correct_questions?: number
  total_scaled_score?: number
  listening_scaled_score?: number
  reading_scaled_score?: number
  submitted_at?: string
  completed_at?: string
  created_at?: string
}

interface UseProgressGrowthAnalyticsProps {
  enrollments: CourseEnrollment[]
  allCourses: Course[]
  testAttempts?: TestAttemptItem[]
  examHistory?: ToeicExamHistoryItem[]
  baselineScore?: number
  listeningScore?: number
  readingScore?: number
}

function formatDateLabel(isoString?: string): string {
  if (!isoString) return 'Mốc'
  try {
    const d = new Date(isoString)
    return `${d.getDate()}/${d.getMonth() + 1}`
  } catch {
    return 'Mốc'
  }
}

function formatFullDate(isoString?: string): string {
  if (!isoString) return 'Gần đây'
  try {
    const d = new Date(isoString)
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d)
  } catch {
    return isoString || ''
  }
}

export function useProgressGrowthAnalytics({
  enrollments,
  allCourses,
  testAttempts = [],
  examHistory = [],
  baselineScore = 0,
  listeningScore = 0,
  readingScore = 0,
}: UseProgressGrowthAnalyticsProps) {
  const [selectedChapterCourseId, setSelectedChapterCourseId] = useState<string>('all')

  const coursesMap = useMemo(() => {
    const map = new Map<string, Course>()
    allCourses.forEach((c) => {
      if (c._id) map.set(String(c._id), c)
      if (c.slug) map.set(c.slug, c)
    })
    return map
  }, [allCourses])

  const chapterTimelinePoints = useMemo<GrowthChartDataPoint[]>(() => {
    const chapterAttempts = testAttempts.filter((t) => t.test_type !== 'final-test')
    const filtered =
      selectedChapterCourseId === 'all'
        ? chapterAttempts
        : chapterAttempts.filter((t) => t.course_id === selectedChapterCourseId)

    const sorted = [...filtered].sort(
      (a, b) => new Date(a.submitted_at).getTime() - new Date(b.submitted_at).getTime()
    )

    return sorted.map((item, idx) => {
      const courseMeta = coursesMap.get(item.course_id)
      const courseTitle = courseMeta?.title || 'Khóa học'
      const isAllCourses = selectedChapterCourseId === 'all'

      let stageLabel = `Bài ${idx + 1}`
      let meta = item.test_type === 'challenge' ? 'Thử thách chương' : 'Mini-test'
      if (typeof item.order_index === 'number') {
        stageLabel = `Chương ${item.order_index + 1}`
      }
      if (isAllCourses) {
        meta = `${courseTitle} • ${meta}`
      }

      return {
        stage: stageLabel,
        score: Math.min(100, Math.max(0, Math.round(item.score))),
        dateLabel: formatDateLabel(item.submitted_at),
        fullDate: formatFullDate(item.submitted_at),
        metaLabel: meta,
        tooltipExtra: `${item.correct_count}/${item.total_questions} câu đúng (${item.is_passed ? 'Đạt' : 'Chưa đạt'})`,
      }
    })
  }, [testAttempts, selectedChapterCourseId, coursesMap])

  const chapterStats = useMemo(() => {
    if (chapterTimelinePoints.length === 0) {
      return { maxScore: 0, avgScore: 0, passRate: 0, totalTests: 0 }
    }
    const scores = chapterTimelinePoints.map((p) => p.score)
    const maxScore = Math.max(...scores)
    const avgScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
    const passedCount = chapterTimelinePoints.filter((p) => p.score >= 70).length
    const passRate = Math.round((passedCount / chapterTimelinePoints.length) * 100)
    return {
      maxScore,
      avgScore,
      passRate,
      totalTests: chapterTimelinePoints.length,
    }
  }, [chapterTimelinePoints])

  const toeicTimelinePoints = useMemo<GrowthChartDataPoint[]>(() => {
    const points: Array<GrowthChartDataPoint & { timestamp: number }> = []

    if (baselineScore > 0) {
      points.push({
        stage: 'Đầu vào',
        score: Math.min(990, Math.max(10, baselineScore)),
        dateLabel: 'Baseline',
        fullDate: 'Bài đánh giá năng lực đầu vào',
        metaLabel: 'Khảo sát năng lực ban đầu',
        isBaseline: true,
        tooltipExtra:
          listeningScore || readingScore
            ? `Nghe: ${listeningScore}đ • Đọc: ${readingScore}đ`
            : undefined,
        timestamp: 0,
      })
    }

    examHistory.forEach((attempt) => {
      const timeStr = attempt.submitted_at || attempt.completed_at || attempt.created_at
      const timeMs = timeStr ? new Date(timeStr).getTime() : 1
      const totalScore = attempt.total_scaled_score || 0
      const isPlacement =
        attempt.is_system_placement ||
        attempt.exam_type === 'PLACEMENT' ||
        (attempt.exam_code && attempt.exam_code.includes('placement'))

      if (totalScore > 0) {
        points.push({
          stage: isPlacement ? 'Thi đầu vào' : (attempt.exam_title || 'Đề thi TOEIC'),
          score: Math.min(990, Math.max(10, totalScore)),
          dateLabel: formatDateLabel(timeStr),
          fullDate: formatFullDate(timeStr),
          metaLabel: isPlacement ? 'Đánh giá đầu vào' : 'Luyện đề TOEIC',
          tooltipExtra:
            attempt.listening_scaled_score || attempt.reading_scaled_score
              ? `Nghe: ${attempt.listening_scaled_score || 0}đ • Đọc: ${attempt.reading_scaled_score || 0}đ`
              : undefined,
          timestamp: timeMs,
        })
      }
    })

    const finalTestAttempts = testAttempts.filter((t) => t.test_type === 'final-test')
    finalTestAttempts.forEach((item) => {
      const timeMs = item.submitted_at ? new Date(item.submitted_at).getTime() : 2
      const courseMeta = coursesMap.get(item.course_id)
      const courseTitle = courseMeta?.title || 'Khóa học'
      const targetBand = courseMeta?.target_score || 990
      const convertedToeicScore =
        item.score > 100
          ? item.score
          : Math.round((Math.max(0, item.score) / 100) * targetBand)

      if (convertedToeicScore > 0) {
        points.push({
          stage: `Cuối khóa: ${courseTitle}`,
          score: Math.min(990, Math.max(10, convertedToeicScore)),
          dateLabel: formatDateLabel(item.submitted_at),
          fullDate: formatFullDate(item.submitted_at),
          metaLabel: `Tốt nghiệp ${courseTitle} (Quy đổi)`,
          tooltipExtra: `Điểm gốc bài thi: ${item.score}% (${item.correct_count}/${item.total_questions} câu)`,
          timestamp: timeMs,
        })
      }
    })

    const sorted = points.sort((a, b) => a.timestamp - b.timestamp)
    return sorted.map(({ stage, score, dateLabel, fullDate, metaLabel, isBaseline, tooltipExtra }) => ({
      stage,
      score,
      dateLabel,
      fullDate,
      metaLabel,
      isBaseline,
      tooltipExtra,
    }))
  }, [baselineScore, listeningScore, readingScore, examHistory, testAttempts, coursesMap])

  const toeicStats = useMemo(() => {
    if (toeicTimelinePoints.length === 0) {
      return { startScore: baselineScore, currentScore: baselineScore, netGrowth: 0, bestTestScore: 0 }
    }
    const scores = toeicTimelinePoints.map((p) => p.score)
    const startScore = toeicTimelinePoints[0].score
    const bestTestScore = Math.max(...scores)
    const currentScore = toeicTimelinePoints[toeicTimelinePoints.length - 1].score
    const netGrowth = currentScore - startScore

    return {
      startScore,
      currentScore,
      bestTestScore,
      netGrowth,
    }
  }, [toeicTimelinePoints, baselineScore])

  const enrolledCourseList = useMemo(() => {
    return enrollments.map((enr) => {
      const courseMeta = coursesMap.get(enr.course_id)
      return {
        course_id: enr.course_id,
        title: courseMeta?.title || 'Khóa học',
        target_score: courseMeta?.target_score,
      }
    })
  }, [enrollments, coursesMap])

  return {
    selectedChapterCourseId,
    setSelectedChapterCourseId,
    chapterTimelinePoints,
    chapterStats,
    toeicTimelinePoints,
    toeicStats,
    enrolledCourseList,
  }
}
