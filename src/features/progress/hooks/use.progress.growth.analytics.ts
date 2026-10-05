// Quản lý và xử lý dữ liệu 4 biểu đồ tiến độ: kiểm tra chương 2KN, chương 4KN, TOEIC 2KN và TOEIC 4KN trên ứng dụng di động.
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

export interface CourseFilterItem {
  course_id: string
  title: string
  target_score?: number
}

interface UseProgressGrowthAnalyticsProps {
  enrollments: CourseEnrollment[]
  allCourses: Course[]
  testAttempts?: TestAttemptItem[]
  examHistory?: ToeicExamHistoryItem[]
  baselineScore?: number
  listeningScore?: number
  readingScore?: number
  speakingScore?: number
  writingScore?: number
  placementSkillsType?: string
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

export function isCourse4Skills(course?: Course): boolean {
  if (!course) return false
  const cat = course.category
  if (cat === 'TOEIC_4_SKILLS' || cat === 'IELTS_4_SKILLS' || cat === '4_SKILLS') return true
  const skills = course.skills
  if (Array.isArray(skills) && (skills.includes('SPEAKING') || skills.includes('WRITING') || skills.length >= 4)) return true
  const title = course.title || ''
  if (/4\s*(kỹ\s*năng|skills)/i.test(title)) return true
  return false
}

export function isToeicAttempt4Skills(exam: ToeicExamHistoryItem): boolean {
  const title = exam.exam_title || ''
  const type = exam.exam_type || ''
  if (/4\s*(kỹ\s*năng|skills)/i.test(title) || /speaking|writing/i.test(title)) return true
  if (type === '4_SKILLS' || type === 'SPEAKING_WRITING') return true
  return false
}

export function useProgressGrowthAnalytics({
  enrollments,
  allCourses,
  testAttempts = [],
  examHistory = [],
  baselineScore = 0,
  listeningScore = 0,
  readingScore = 0,
  speakingScore = 0,
  writingScore = 0,
  placementSkillsType = '2SKILLS',
}: UseProgressGrowthAnalyticsProps) {
  const [selectedChapterCourseId, setSelectedChapterCourseId] = useState<string>('all')
  const [selected2SkillsCourseId, setSelected2SkillsCourseId] = useState<string>('all')
  const [selected4SkillsCourseId, setSelected4SkillsCourseId] = useState<string>('all')

  const coursesMap = useMemo(() => {
    const map = new Map<string, Course>()
    allCourses.forEach((c) => {
      if (c._id) map.set(String(c._id), c)
      if (c.slug) map.set(c.slug, c)
    })
    return map
  }, [allCourses])

  const enrolledCourseList = useMemo<CourseFilterItem[]>(() => {
    return enrollments.map((enr) => {
      const courseMeta = coursesMap.get(enr.course_id)
      return {
        course_id: enr.course_id,
        title: courseMeta?.title || 'Khóa học',
        target_score: courseMeta?.target_score,
      }
    })
  }, [enrollments, coursesMap])

  const enrolled2SkillsList = useMemo<CourseFilterItem[]>(() => {
    return enrolledCourseList.filter((item) => !isCourse4Skills(coursesMap.get(item.course_id)))
  }, [enrolledCourseList, coursesMap])

  const enrolled4SkillsList = useMemo<CourseFilterItem[]>(() => {
    return enrolledCourseList.filter((item) => isCourse4Skills(coursesMap.get(item.course_id)))
  }, [enrolledCourseList, coursesMap])

  const mapTestAttemptToPoint = (
    item: TestAttemptItem,
    idx: number,
    isFilterAll: boolean,
    currentAttempt: number = 1,
    totalForChapter: number = 1
  ): GrowthChartDataPoint => {
    const courseMeta = coursesMap.get(item.course_id)
    const courseTitle = courseMeta?.title || 'Khóa học'

    const attemptSuffix = totalForChapter > 1 ? ` (L${currentAttempt})` : ''
    let stageLabel = `Bài ${idx + 1}${attemptSuffix}`
    let meta = item.test_type === 'challenge' ? 'Thử thách chương' : 'Mini-test'
    if (typeof item.order_index === 'number') {
      stageLabel = `Chương ${item.order_index + 1}${attemptSuffix}`
    }
    if (isFilterAll) {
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
  }

  const mapAttemptsWithAttemptCount = (list: TestAttemptItem[], isFilterAll: boolean) => {
    const totalCountPerChapter = new Map<number, number>()
    list.forEach((item, idx) => {
      const orderNum = item.order_index ?? idx
      totalCountPerChapter.set(orderNum, (totalCountPerChapter.get(orderNum) || 0) + 1)
    })

    const runningIndexPerChapter = new Map<number, number>()
    return list.map((item, idx) => {
      const orderNum = item.order_index ?? idx
      const currentAttempt = (runningIndexPerChapter.get(orderNum) || 0) + 1
      runningIndexPerChapter.set(orderNum, currentAttempt)
      const totalForThisChapter = totalCountPerChapter.get(orderNum) || 1

      return mapTestAttemptToPoint(item, idx, isFilterAll, currentAttempt, totalForThisChapter)
    })
  }

  const {
    chapterTimelinePoints,
    chapterStats,
    chapter2SkillsPoints,
    chapter2SkillsStats,
    chapter4SkillsPoints,
    chapter4SkillsStats,
  } = useMemo(() => {
    const chapterAttempts = testAttempts.filter((t) => t.test_type !== 'final-test')
    const sortedAll = [...chapterAttempts].sort(
      (a, b) => new Date(a.submitted_at).getTime() - new Date(b.submitted_at).getTime()
    )

    const allFiltered =
      selectedChapterCourseId === 'all'
        ? sortedAll
        : sortedAll.filter((t) => t.course_id === selectedChapterCourseId)
    const allPts = mapAttemptsWithAttemptCount(allFiltered, selectedChapterCourseId === 'all')

    const attempts2K = sortedAll.filter((t) => !isCourse4Skills(coursesMap.get(t.course_id)))
    const filtered2K =
      selected2SkillsCourseId === 'all'
        ? attempts2K
        : attempts2K.filter((t) => t.course_id === selected2SkillsCourseId)
    const pts2K = mapAttemptsWithAttemptCount(filtered2K, selected2SkillsCourseId === 'all')

    const attempts4K = sortedAll.filter((t) => isCourse4Skills(coursesMap.get(t.course_id)))
    const filtered4K =
      selected4SkillsCourseId === 'all'
        ? attempts4K
        : attempts4K.filter((t) => t.course_id === selected4SkillsCourseId)
    const pts4K = mapAttemptsWithAttemptCount(filtered4K, selected4SkillsCourseId === 'all')

    const computeStats = (pts: GrowthChartDataPoint[]) => {
      if (pts.length === 0) {
        return { maxScore: 0, avgScore: 0, passRate: 0, totalTests: 0, latestScore: 0 }
      }
      const scores = pts.map((p) => p.score)
      const maxScore = Math.max(...scores)
      const avgScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
      const passedCount = pts.filter((p) => p.score >= 70).length
      const passRate = Math.round((passedCount / pts.length) * 100)
      const latestScore = pts[pts.length - 1].score
      return { maxScore, avgScore, passRate, totalTests: pts.length, latestScore }
    }

    return {
      chapterTimelinePoints: allPts,
      chapterStats: computeStats(allPts),
      chapter2SkillsPoints: pts2K,
      chapter2SkillsStats: computeStats(pts2K),
      chapter4SkillsPoints: pts4K,
      chapter4SkillsStats: computeStats(pts4K),
    }
  }, [testAttempts, selectedChapterCourseId, selected2SkillsCourseId, selected4SkillsCourseId, coursesMap])

  const {
    toeicTimelinePoints,
    toeicStats,
    toeic2SkillsPoints,
    toeic2SkillsStats,
    toeic4SkillsPoints,
    toeic4SkillsStats,
  } = useMemo(() => {
    interface PointEntry {
      timestamp: number
      is4Skills: boolean
      point: GrowthChartDataPoint
    }

    const entries: PointEntry[] = []

    examHistory.forEach((attempt) => {
      const timeStr = attempt.submitted_at || attempt.completed_at || attempt.created_at
      const timeMs = timeStr ? new Date(timeStr).getTime() : 1
      const totalScore = attempt.total_scaled_score || 0
      const is4K = isToeicAttempt4Skills(attempt)
      const isPlacement =
        attempt.is_system_placement ||
        attempt.exam_type === 'PLACEMENT' ||
        (attempt.exam_code && attempt.exam_code.includes('placement'))

      if (totalScore > 0) {
        entries.push({
          timestamp: timeMs,
          is4Skills: is4K,
          point: {
            stage: isPlacement ? (is4K ? 'Đầu vào 4KN' : 'Đầu vào 2KN') : (attempt.exam_title || (is4K ? 'Đề thi 4KN' : 'Đề thi TOEIC')),
            score: Math.min(990, Math.max(10, totalScore)),
            dateLabel: formatDateLabel(timeStr),
            fullDate: formatFullDate(timeStr),
            metaLabel: isPlacement ? 'Đánh giá đầu vào' : is4K ? 'Luyện đề 4 Kỹ Năng' : 'Luyện đề TOEIC',
            tooltipExtra:
              attempt.listening_scaled_score || attempt.reading_scaled_score
                ? `Nghe: ${attempt.listening_scaled_score || 0}đ • Đọc: ${attempt.reading_scaled_score || 0}đ`
                : undefined,
          },
        })
      }
    })

    const finalTestAttempts = testAttempts.filter((t) => t.test_type === 'final-test')
    finalTestAttempts.forEach((item) => {
      const timeMs = item.submitted_at ? new Date(item.submitted_at).getTime() : 2
      const courseMeta = coursesMap.get(item.course_id)
      const courseTitle = courseMeta?.title || 'Khóa học'
      const is4K = isCourse4Skills(courseMeta)
      const targetBand = courseMeta?.target_score || 990
      const convertedToeicScore =
        item.score > 100
          ? item.score
          : Math.round((Math.max(0, item.score) / 100) * targetBand)

      if (convertedToeicScore > 0) {
        entries.push({
          timestamp: timeMs,
          is4Skills: is4K,
          point: {
            stage: `Cuối khóa: ${courseTitle}`,
            score: Math.min(990, Math.max(10, convertedToeicScore)),
            dateLabel: formatDateLabel(item.submitted_at),
            fullDate: formatFullDate(item.submitted_at),
            metaLabel: `Tốt nghiệp ${is4K ? '4KN' : '2KN'} (Quy đổi)`,
            tooltipExtra: `Điểm bài thi: ${item.score}% (${item.correct_count}/${item.total_questions} câu)`,
          },
        })
      }
    })

    entries.sort((a, b) => a.timestamp - b.timestamp)

    const entries2K = entries.filter((e) => !e.is4Skills)
    const entries4K = entries.filter((e) => e.is4Skills)

    const baselineScore2K =
      listeningScore > 0 || readingScore > 0
        ? listeningScore + readingScore
        : placementSkillsType !== '4SKILLS' && baselineScore > 0 && !(speakingScore > 0 || writingScore > 0)
          ? baselineScore
          : 0

    const baselineScore4K =
      speakingScore > 0 || writingScore > 0
        ? listeningScore + readingScore + speakingScore + writingScore > 0
          ? listeningScore + readingScore + speakingScore + writingScore
          : baselineScore
        : placementSkillsType === '4SKILLS' && baselineScore > 0
          ? baselineScore
          : 0

    const pts2K: GrowthChartDataPoint[] = []
    if (baselineScore2K > 0) {
      pts2K.push({
        stage: 'Đầu vào 2KN',
        score: Math.min(990, Math.max(10, baselineScore2K)),
        dateLabel: 'Baseline',
        fullDate: 'Bài đánh giá năng lực đầu vào 2 Kỹ Năng',
        metaLabel: 'Khảo sát Listening & Reading',
        isBaseline: true,
        tooltipExtra:
          listeningScore || readingScore
            ? `Nghe: ${listeningScore}đ • Đọc: ${readingScore}đ`
            : undefined,
      })
    }
    entries2K.forEach((e) => pts2K.push(e.point))

    const pts4K: GrowthChartDataPoint[] = []
    if (baselineScore4K > 0) {
      pts4K.push({
        stage: 'Đầu vào 4KN',
        score: Math.min(990, Math.max(10, baselineScore4K)),
        dateLabel: 'Baseline',
        fullDate: 'Bài đánh giá năng lực đầu vào 4 Kỹ Năng',
        metaLabel: 'Khảo sát Full 4 Kỹ Năng',
        isBaseline: true,
        tooltipExtra:
          speakingScore || writingScore
            ? `Nói: ${speakingScore}đ • Viết: ${writingScore}đ`
            : undefined,
      })
    }
    entries4K.forEach((e) => pts4K.push(e.point))

    const computeToeicStats = (pts: GrowthChartDataPoint[], base: number) => {
      if (pts.length === 0) {
        return { startScore: base, currentScore: base, netGrowth: 0, bestTestScore: base, totalTests: 0 }
      }
      const scores = pts.map((p) => p.score)
      const startScore = pts[0].score
      const bestTestScore = Math.max(...scores)
      const currentScore = pts[pts.length - 1].score
      const netGrowth = currentScore - startScore
      return { startScore, currentScore, bestTestScore, netGrowth, totalTests: pts.length }
    }

    const combined = [...pts2K, ...pts4K]

    return {
      toeicTimelinePoints: combined,
      toeicStats: computeToeicStats(combined, baselineScore),
      toeic2SkillsPoints: pts2K,
      toeic2SkillsStats: computeToeicStats(pts2K, baselineScore2K),
      toeic4SkillsPoints: pts4K,
      toeic4SkillsStats: computeToeicStats(pts4K, baselineScore4K),
    }
  }, [
    baselineScore,
    listeningScore,
    readingScore,
    speakingScore,
    writingScore,
    placementSkillsType,
    examHistory,
    testAttempts,
    coursesMap,
  ])

  return {
    selectedChapterCourseId,
    setSelectedChapterCourseId,
    selected2SkillsCourseId,
    setSelected2SkillsCourseId,
    selected4SkillsCourseId,
    setSelected4SkillsCourseId,
    chapterTimelinePoints,
    chapterStats,
    chapter2SkillsPoints,
    chapter2SkillsStats,
    chapter4SkillsPoints,
    chapter4SkillsStats,
    toeicTimelinePoints,
    toeicStats,
    toeic2SkillsPoints,
    toeic2SkillsStats,
    toeic4SkillsPoints,
    toeic4SkillsStats,
    enrolledCourseList,
    enrolled2SkillsList,
    enrolled4SkillsList,
  }
}
