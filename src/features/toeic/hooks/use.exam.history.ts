import { examScoreSummary, formatExamDuration } from '@/features/toeic/lib/exam.review'
// Hook quản lý và tổng hợp dữ liệu lịch sử thi TOEIC và kiểm tra khóa học cho ứng dụng di động
import { useState, useMemo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { courseService } from '@/features/courses/services/course.service'
import { useToeicExamHistoryQuery } from '@/features/toeic/hooks/use.toeic.query'
import { useAllCoursesQuery } from '@/features/courses/hooks/use.courses.query'
import { toeicKeys } from '@/features/toeic/keys/toeic.keys'
import { progressKeys } from '@/features/progress/keys/progress.keys'

export interface UnifiedTestAttempt {
  teacher_review?: import('@/features/progress/types/teacher-review').TeacherReviewSummary | null
  id: string
  sourceType: 'TOEIC' | 'COURSE'
  testType: string
  title: string
  subtitle?: string
  examId?: string
  courseId?: string
  moduleId?: string
  orderIndex?: number
  totalQuestions: number
  correctCount: number | null
  incorrectCount: number | null
  scoreDisplay: string
  scoreValue: number | null
  isPassed: boolean | null
  submittedAt: string
  durationSeconds?: number
  listeningScore?: number
  speakingScore?: number | null
  writingScore?: number | null
  readingScore?: number
  isBestAttempt?: boolean
  status?: string
}

export type ExamHistoryTab = 'ALL' | 'PLACEMENT' | 'CHAPTER_TEST' | 'FINAL_TEST'

export function useExamHistory() {
  const { t, i18n } = useTranslation()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<ExamHistoryTab>('ALL')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [currentPage, setCurrentPage] = useState<number>(1)
  const pageSize = 10

  const handleTabChange = useCallback((tab: ExamHistoryTab) => {
    setActiveTab(tab)
    setCurrentPage(1)
  }, [])

  const handleSearchChange = useCallback((query: string) => {
    setSearchQuery(query)
    setCurrentPage(1)
  }, [])

  const toeicHistoryQuery = useToeicExamHistoryQuery()
  const courseAttemptsQuery = useQuery({
    queryKey: [...progressKeys.testAttempts(), 'history'],
    queryFn: () => courseService.getCourseTestHistory(),
    refetchOnMount: 'always',
    refetchInterval: query => query.state.data?.some(item => item.score === null) ? 15000 : false,
  })
  const allCoursesQuery = useAllCoursesQuery()

  const toeicAttempts = useMemo(() => toeicHistoryQuery.data || [], [toeicHistoryQuery.data])
  const courseAttempts = useMemo(() => courseAttemptsQuery.data || [], [courseAttemptsQuery.data])
  const allCourses = useMemo(() => allCoursesQuery.data || [], [allCoursesQuery.data])

  const courseTitleMap = useMemo(() => {
    const titleMap: Record<string, string> = {}
    allCourses.forEach((c) => {
      if (c.title && c._id) {
        titleMap[String(c._id)] = c.title
      }
    })
    return titleMap
  }, [allCourses])

  const unifiedList = useMemo<UnifiedTestAttempt[]>(() => {
    const list: UnifiedTestAttempt[] = []

    toeicAttempts.forEach((attempt, idx) => {
      const isPlacement = Boolean(
        attempt.is_system_placement ||
        attempt.attempt_type === 'PLACEMENT' ||
        attempt.exam_type === 'PLACEMENT' ||
        attempt.exam_type === 'DIAGNOSTIC_TEST' ||
        (attempt.exam_code && attempt.exam_code.toLowerCase().includes('placement')) ||
        (Boolean(attempt.exam_title && /(?:placement|\u0111\u1ea7u\s*v\u00e0o)/i.test(attempt.exam_title)))
      )

      const summary = examScoreSummary(attempt as Record<string, unknown>)
      const lrScore = summary.lrTotal ?? 0
      const totalQ = attempt.total_questions || 200
      const correctQ = attempt.correct_questions || 0

      list.push({
        id: String(attempt._id || `toeic_${attempt.exam_id || idx}`),
        sourceType: 'TOEIC',
        testType: isPlacement ? 'PLACEMENT' : (attempt.exam_type || 'FULL_TEST'),
        title: isPlacement
          ? (attempt.exam_title || t('toeic.placementTestTitle'))
          : (attempt.exam_title || t('toeic.toeicTestTitle')),
        subtitle: isPlacement ? t('examHistory.evaluation') : undefined,
        examId: attempt.exam_id || undefined,
        totalQuestions: totalQ,
        correctCount: correctQ,
        incorrectCount: Math.max(0, totalQ - correctQ),
        scoreDisplay: summary.label,
        scoreValue: lrScore,
        isPassed: lrScore >= 450,
        submittedAt: attempt.submitted_at || attempt.created_at || new Date().toISOString(),
        durationSeconds: attempt.total_time_seconds || 0,
        listeningScore: attempt.listening_scaled_score ?? undefined,
        readingScore: attempt.reading_scaled_score ?? undefined,
        speakingScore: attempt.speaking_scaled_score ?? null,
        writingScore: attempt.writing_scaled_score ?? null,
        isBestAttempt: Boolean(attempt.is_best_attempt),
        status: attempt.status ?? undefined,
        teacher_review: attempt.teacher_review,
      })
    })

    courseAttempts.forEach((c, idx) => {
      const testType = c.test_type
      let testName = t('toeic.testGeneric')

      if (c.test_type === 'final-test') {
        testName = t('toeic.exitTestTitle')
      } else {
        testName = c.order_index != null
          ? t('toeic.chapterTestTitle', { order: c.order_index })
          : t('toeic.testGeneric')
      }

      const courseTitle = courseTitleMap[c.course_id] || t('courseExam.defaultCourseTitle')
      const totalQ = c.total_questions
      const correctQ = c.score === null ? null : c.correct_count ?? 0

      list.push({
        id: String(c.attempt_id || `course_${c.module_id || c.course_id || idx}`),
        sourceType: 'COURSE',
        testType,
        title: testName,
        subtitle: courseTitle,
        courseId: c.course_id,
        moduleId: c.module_id,
        orderIndex: c.order_index,
        totalQuestions: totalQ,
        correctCount: correctQ,
        incorrectCount: correctQ === null ? null : Math.max(0, totalQ - correctQ),
        scoreDisplay: c.score === null ? t('examHistory.pendingGrading') : `${c.score}%`,
        scoreValue: c.score,
        isPassed: c.is_passed,
        status: c.status,
        teacher_review: c.teacher_review,
        submittedAt: c.submitted_at || new Date().toISOString(),
        durationSeconds: c.total_time_seconds,
      })
    })

    list.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
    return list
  }, [toeicAttempts, courseAttempts, courseTitleMap, t])

  const filteredList = useMemo(() => {
    let result = [...unifiedList]

    if (activeTab === 'PLACEMENT') {
      result = result.filter((i) => i.testType === 'PLACEMENT')
    } else if (activeTab === 'CHAPTER_TEST') {
      result = result.filter(
        (i) => i.sourceType === 'COURSE' && (i.testType === 'challenge' || i.testType === 'post-mini')
      )
    } else if (activeTab === 'FINAL_TEST') {
      result = result.filter((i) => i.sourceType === 'COURSE' && i.testType === 'final-test')
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      result = result.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          (i.subtitle && i.subtitle.toLowerCase().includes(q))
      )
    }

    return result
  }, [unifiedList, activeTab, searchQuery])

  const stats = useMemo(() => {
    const total = unifiedList.length
    if (total === 0) {
      return { total: 0, passed: 0, passRate: 0, avgScore: 0, totalCorrect: 0 }
    }
    const graded = unifiedList.filter(item => item.scoreValue !== null)
    const passed = graded.filter((i) => i.isPassed).length
    const passRate = graded.length ? Math.round((passed / graded.length) * 100) : 0
    const totalCorrect = graded.reduce((acc, curr) => acc + (curr.correctCount ?? 0), 0)
    const avgScore = Math.round(
      graded.filter(item => item.sourceType === 'COURSE').reduce((acc, curr) => acc + (curr.scoreValue ?? 0), 0) / Math.max(1, graded.filter(item => item.sourceType === 'COURSE').length)
    )

    return { total, passed, passRate, avgScore, totalCorrect }
  }, [unifiedList])

  const counts = useMemo(() => ({
    all: unifiedList.length,
    placement: unifiedList.filter((i) => i.testType === 'PLACEMENT').length,
    chapterTest: unifiedList.filter((i) => i.sourceType === 'COURSE' && (i.testType === 'challenge' || i.testType === 'post-mini')).length,
    finalTest: unifiedList.filter((i) => i.sourceType === 'COURSE' && i.testType === 'final-test').length,
  }), [unifiedList])

  const formatDuration = useCallback((seconds?: number) => {
    return formatExamDuration(seconds) ?? t('examHistory.durationUnavailable')
  }, [t])

  const formatDate = useCallback((dateStr?: string) => {
    if (!dateStr) return t('practice.recent')
    try {
      const d = new Date(dateStr)
      return d.toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    } catch {
      return dateStr
    }
  }, [t, i18n.language])

  const refetch = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: toeicKeys.history() }),
      queryClient.invalidateQueries({ queryKey: progressKeys.testAttempts() }),
      queryClient.invalidateQueries({ queryKey: ['courses'] }),
    ])
  }, [queryClient])

  const totalItems = filteredList.length
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const paginatedList = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize
    return filteredList.slice(startIndex, startIndex + pageSize)
  }, [filteredList, currentPage, pageSize])

  const isLoading =
    (toeicHistoryQuery.isLoading && toeicAttempts.length === 0) ||
    (courseAttemptsQuery.isLoading && courseAttempts.length === 0)

  return {
    isLoading,
    activeTab,
    setActiveTab: handleTabChange,
    searchQuery,
    setSearchQuery: handleSearchChange,
    currentPage,
    setCurrentPage,
    pageSize,
    totalPages,
    totalItems,
    paginatedList,
    stats,
    counts,
    filteredList,
    unifiedList,
    refetch,
    formatDuration,
    formatDate,
  }
}
