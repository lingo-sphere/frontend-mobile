// Hook quản lý và tổng hợp dữ liệu lịch sử thi TOEIC và kiểm tra khóa học cho ứng dụng di động
import { useState, useMemo, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useToeicExamHistoryQuery } from '@/features/toeic/hooks/use.toeic.query'
import { useTestAttemptsQuery } from '@/features/progress/hooks/use.progress.query'
import { useAllCoursesQuery } from '@/features/courses/hooks/use.courses.query'
import { toeicKeys } from '@/features/toeic/keys/toeic.keys'
import { progressKeys } from '@/features/progress/keys/progress.keys'

export interface UnifiedTestAttempt {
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
  correctCount: number
  incorrectCount: number
  scoreDisplay: string
  scoreValue: number
  isPassed: boolean
  submittedAt: string
  durationSeconds?: number
  listeningScore?: number
  readingScore?: number
  isBestAttempt?: boolean
}

export type ExamHistoryTab = 'ALL' | 'PLACEMENT' | 'TOEIC' | 'CHAPTER_TEST' | 'FINAL_TEST'

export function useExamHistory() {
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
  const courseAttemptsQuery = useTestAttemptsQuery()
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

    toeicAttempts.forEach((t) => {
      const isPlacement = Boolean(
        t.is_system_placement ||
        t.attempt_type === 'PLACEMENT' ||
        t.exam_type === 'PLACEMENT' ||
        t.exam_type === 'DIAGNOSTIC_TEST' ||
        (t.exam_code && t.exam_code.toLowerCase().includes('placement')) ||
        (t.exam_title && t.exam_title.toLowerCase().includes('đầu vào')) ||
        (t.exam_title && t.exam_title.toLowerCase().includes('placement'))
      )

      list.push({
        id: String(t._id || `toeic_${t.exam_id || Math.random()}`),
        sourceType: 'TOEIC',
        testType: isPlacement ? 'PLACEMENT' : (t.exam_type || 'FULL_TEST'),
        title: isPlacement
          ? (t.exam_title || 'Bài thi đánh giá năng lực đầu vào (Placement Test)')
          : (t.exam_title || 'Đề thi TOEIC'),
        subtitle: isPlacement
          ? (t.exam_code ? `Mã bài test: ${t.exam_code}` : 'Đánh giá năng lực TOEIC')
          : (t.exam_code ? `Mã đề: ${t.exam_code}` : undefined),
        examId: t.exam_id,
        totalQuestions: t.total_questions || 200,
        correctCount: t.correct_questions || 0,
        incorrectCount: Math.max(0, (t.total_questions || 200) - (t.correct_questions || 0)),
        scoreDisplay: `${t.total_scaled_score || 0}/990`,
        scoreValue: t.total_scaled_score || 0,
        isPassed: (t.total_scaled_score || 0) >= 450,
        submittedAt: t.submitted_at || t.created_at || new Date().toISOString(),
        durationSeconds: t.total_time_seconds || 0,
        listeningScore: t.listening_scaled_score,
        readingScore: t.reading_scaled_score,
        isBestAttempt: t.is_best_attempt,
      })
    })

    courseAttempts.forEach((c) => {
      let testType = c.test_type
      let testName = 'Kiểm tra'

      if (c.test_type === 'final-test') {
        testName = 'Bài thi tốt nghiệp Exit Test'
      } else {
        testName = `Kiểm tra chương ${c.order_index ?? ''}`.trim()
      }

      const courseTitle = courseTitleMap[c.course_id] || 'Khóa học'
      const totalQ = c.total_questions || 10
      const correctQ = c.correct_count ?? Math.round(((c.score || 0) / 100) * totalQ)

      list.push({
        id: String(c.attempt_id || `course_${c.module_id || c.course_id || Math.random()}`),
        sourceType: 'COURSE',
        testType,
        title: testName,
        subtitle: courseTitle,
        courseId: c.course_id,
        moduleId: c.module_id,
        orderIndex: c.order_index,
        totalQuestions: totalQ,
        correctCount: correctQ,
        incorrectCount: Math.max(0, totalQ - correctQ),
        scoreDisplay: `${c.score ?? 0}%`,
        scoreValue: typeof c.score === 'number' ? c.score : 0,
        isPassed: Boolean(c.is_passed),
        submittedAt: c.submitted_at || new Date().toISOString(),
        durationSeconds: 0,
      })
    })

    list.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
    return list
  }, [toeicAttempts, courseAttempts, courseTitleMap])

  const filteredList = useMemo(() => {
    let result = [...unifiedList]

    if (activeTab === 'PLACEMENT') {
      result = result.filter((i) => i.testType === 'PLACEMENT')
    } else if (activeTab === 'TOEIC') {
      result = result.filter((i) => i.sourceType === 'TOEIC' && i.testType !== 'PLACEMENT')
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
    const passed = unifiedList.filter((i) => i.isPassed).length
    const passRate = Math.round((passed / total) * 100)
    const totalCorrect = unifiedList.reduce((acc, curr) => acc + curr.correctCount, 0)
    const avgScore = Math.round(
      unifiedList.reduce((acc, curr) => acc + curr.scoreValue, 0) / total
    )

    return { total, passed, passRate, avgScore, totalCorrect }
  }, [unifiedList])

  const counts = useMemo(() => ({
    all: unifiedList.length,
    placement: unifiedList.filter((i) => i.testType === 'PLACEMENT').length,
    toeic: unifiedList.filter((i) => i.sourceType === 'TOEIC' && i.testType !== 'PLACEMENT').length,
    chapterTest: unifiedList.filter((i) => i.sourceType === 'COURSE' && (i.testType === 'challenge' || i.testType === 'post-mini')).length,
    finalTest: unifiedList.filter((i) => i.sourceType === 'COURSE' && i.testType === 'final-test').length,
  }), [unifiedList])

  const formatDuration = useCallback((seconds?: number) => {
    if (!seconds || seconds <= 0) return '30 phút'
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}p ${secs > 0 ? `${secs}s` : ''}`.trim()
  }, [])

  const formatDate = useCallback((dateStr?: string) => {
    if (!dateStr) return 'Vừa xong'
    try {
      const d = new Date(dateStr)
      return d.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    } catch {
      return dateStr
    }
  }, [])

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
