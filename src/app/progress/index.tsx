// Màn hình bảng tiến độ học tập và phân tích năng lực toàn diện của học viên
import { useState, useMemo } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  TrendingUp,
  BookOpen,
  Award,
  Flame,
  CheckCircle2,
  Layers,
  RefreshCw,
  Clock,
  Target,
  Headphones,
  BookMarked,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  useCoursesProgressQuery,
  useExamProfileQuery,
  useGamificationProfileQuery,
  useTestAttemptsQuery,
  useExamHistoryQuery,
  useVocabProgressQuery,
} from '@/features/progress/hooks/use.progress.query'
import { useMyEnrollmentsQuery, useAllCoursesQuery } from '@/features/courses/hooks/use.courses.query'
import type { UserCourseProgressItem, TestAttemptItem } from '@/features/progress/types/progress.types'
import type { Course, CourseEnrollment } from '@/types/api.types'

type ProgressTab = 'COURSES' | 'SKILLS' | 'TESTS' | 'GROWTH'

export default function ProgressScreen() {
  const user = useAuthStore((state) => state.user)
  const [activeTab, setActiveTab] = useState<ProgressTab>('COURSES')

  const coursesProgressQuery = useCoursesProgressQuery()
  const enrollmentsQuery = useMyEnrollmentsQuery()
  const allCoursesQuery = useAllCoursesQuery()
  const examProfileQuery = useExamProfileQuery()
  const gamificationQuery = useGamificationProfileQuery()
  const testAttemptsQuery = useTestAttemptsQuery()
  const examHistoryQuery = useExamHistoryQuery()
  const vocabProgressQuery = useVocabProgressQuery()

  const isLoading =
    coursesProgressQuery.isLoading ||
    enrollmentsQuery.isLoading ||
    examProfileQuery.isLoading

  const handleRefreshAll = () => {
    coursesProgressQuery.refetch()
    enrollmentsQuery.refetch()
    allCoursesQuery.refetch()
    examProfileQuery.refetch()
    gamificationQuery.refetch()
    testAttemptsQuery.refetch()
    examHistoryQuery.refetch()
    vocabProgressQuery.refetch()
  }

  const courseProgresses: UserCourseProgressItem[] = coursesProgressQuery.data || []
  const enrollments: CourseEnrollment[] = enrollmentsQuery.data || []
  const allCourses: Course[] = allCoursesQuery.data || []
  const testAttempts = testAttemptsQuery.data || []
  const examHistory = examHistoryQuery.data || []
  const gamification = gamificationQuery.data
  const examProfile = examProfileQuery.data
  const vocabRaw = vocabProgressQuery.data as Record<string, unknown> | undefined

  const metrics = useMemo(() => {
    const totalCourses = enrollments.length
    const completedCourses = enrollments.filter(
      (e: CourseEnrollment) => (e.progress_percent || 0) >= 100 || e.status === 'COMPLETED'
    ).length
    const avgProgress = totalCourses
      ? Math.round(
          enrollments.reduce((acc: number, curr: CourseEnrollment) => acc + (curr.progress_percent || 0), 0) / totalCourses
        )
      : 0
    const totalLessons = courseProgresses.reduce(
      (acc: number, curr: UserCourseProgressItem) => acc + (curr.completed_lessons_count || 0),
      0
    )

    const totalAttempts = testAttempts.length + examHistory.length
    const passedAttempts =
      testAttempts.filter((t) => t.is_passed).length +
      examHistory.filter((t: { total_scaled_score?: number }) => (t.total_scaled_score || 0) >= 450).length
    const passRate = totalAttempts ? Math.round((passedAttempts / totalAttempts) * 100) : 0

    const currentScore = Number(
      user?.current_estimated_score ||
      examProfile?.profile?.estimated_score ||
      450
    )
    const targetScore = Number(
      user?.target_toeic_score ||
      examProfile?.profile?.target_score ||
      750
    )
    const scorePct = targetScore > 0 ? Math.min(100, Math.round((currentScore / targetScore) * 100)) : 0

    return {
      totalCourses,
      completedCourses,
      avgProgress,
      totalLessons,
      totalAttempts,
      passRate,
      currentScore,
      targetScore,
      scorePct,
      streak: gamification?.streak ?? user?.streak_count ?? 0,
      xp: gamification?.total_xp ?? user?.xp ?? 0,
      level: gamification?.level ?? user?.level ?? 1,
    }
  }, [enrollments, courseProgresses, testAttempts, examHistory, user, examProfile, gamification])

  const vocabStats = useMemo(() => {
    if (!vocabRaw) return { learned: 0, due: 0, total: 0 }
    return {
      learned: Number(vocabRaw.learned_words || vocabRaw.total_learned || 0),
      due: Number(vocabRaw.review_due || vocabRaw.due_cards || 0),
      total: Number(vocabRaw.total_cards || 0),
    }
  }, [vocabRaw])

  const courseCards = useMemo(() => {
    const courseMap = new Map<string, Course>()
    allCourses.forEach((c) => {
      if (c.id) courseMap.set(c.id, c)
      if (c._id) courseMap.set(c._id, c)
    })

    const progressMap = new Map<string, UserCourseProgressItem>()
    courseProgresses.forEach((p) => {
      if (p.course_id) progressMap.set(p.course_id, p)
    })

    return enrollments.map((enr: CourseEnrollment) => {
      const courseId = enr.course_id
      const meta = courseMap.get(courseId) || enr.course
      const p = progressMap.get(courseId)
      const progressPercent = p?.progress_percentage ?? enr.progress_percent ?? 0
      const completedLessons = p?.completed_lessons_count ?? 0
      const totalLessons = p?.total_lessons_count || meta?.total_lessons || 1
      const isCompleted = progressPercent >= 100 || enr.status === 'COMPLETED'

      return {
        courseId,
        title: meta?.title || 'Khóa học tiếng Anh',
        category: meta?.category || 'TOEIC',
        targetScore: meta?.target_score,
        progressPercent,
        completedLessons,
        totalLessons,
        isCompleted,
        enrolledAt: enr.enrolled_at,
      }
    })
  }, [enrollments, allCourses, courseProgresses])

  const formatDate = (iso?: string) => {
    if (!iso) return ''
    try {
      const d = new Date(iso)
      return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`
    } catch {
      return ''
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      <View className="flex-row items-center px-4 py-3 border-b border-[#e2e8f0] bg-white">
        <TouchableOpacity
          onPress={() => router.back()}
          className="p-1.5 mr-2"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-lg font-bold text-[#0f172a]">Tiến độ học tập</Text>
          <Text className="text-xs text-[#94a3b8] mt-0.5">Phân tích năng lực & Mục tiêu TOEIC</Text>
        </View>
        <TouchableOpacity onPress={handleRefreshAll} className="p-2">
          <RefreshCw size={18} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="p-4 gap-4">
        <View className="bg-white rounded-2xl border border-[#e2e8f0] p-4">
          <View className="flex-row items-center mb-3">
            <View className="w-10 h-10 rounded-full bg-[#f0f9ff] items-center justify-center mr-3">
              <Target size={22} color={theme.colors.primary} />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-bold text-[#0f172a]">Mục tiêu điểm số TOEIC</Text>
              <Text className="text-xs text-[#475569] mt-0.5">
                {`Hiện tại: ${metrics.currentScore} / Mục tiêu: ${metrics.targetScore}`}
              </Text>
            </View>
            <View className="bg-[#0284c7] px-2.5 py-1 rounded-xl">
              <Text className="text-xs font-bold text-white">{`${metrics.scorePct}%`}</Text>
            </View>
          </View>
          <View className="h-2 bg-[#e2e8f0] rounded-full overflow-hidden">
            <View className="h-full bg-[#0284c7] rounded-full" style={{ width: `${metrics.scorePct}%` }} />
          </View>
        </View>

        <View className="flex-row gap-2">
          <View className="flex-1 bg-white rounded-xl border border-[#e2e8f0] p-3 items-center">
            <BookOpen size={18} color={theme.colors.primary} />
            <Text className="text-sm font-bold text-[#0f172a] mt-1.5">{`${metrics.totalCourses}`}</Text>
            <Text className="text-[10px] text-[#94a3b8] mt-0.5 text-center">Khóa đã học</Text>
          </View>
          <View className="flex-1 bg-white rounded-xl border border-[#e2e8f0] p-3 items-center">
            <CheckCircle2 size={18} color={theme.colors.success} />
            <Text className="text-sm font-bold text-[#0f172a] mt-1.5">{`${metrics.completedCourses}`}</Text>
            <Text className="text-[10px] text-[#94a3b8] mt-0.5 text-center">Đã hoàn thành</Text>
          </View>
          <View className="flex-1 bg-white rounded-xl border border-[#e2e8f0] p-3 items-center">
            <Flame size={18} color={theme.colors.warning} />
            <Text className="text-sm font-bold text-[#0f172a] mt-1.5">{`${metrics.streak} ngày`}</Text>
            <Text className="text-[10px] text-[#94a3b8] mt-0.5 text-center">Chuỗi học tập</Text>
          </View>
          <View className="flex-1 bg-white rounded-xl border border-[#e2e8f0] p-3 items-center">
            <Award size={18} color={theme.colors.secondary} />
            <Text className="text-sm font-bold text-[#0f172a] mt-1.5">{`${metrics.xp}`}</Text>
            <Text className="text-[10px] text-[#94a3b8] mt-0.5 text-center">Tổng XP</Text>
          </View>
        </View>

        <View className="flex-row bg-white rounded-xl border border-[#e2e8f0] p-1">
          <TouchableOpacity
            onPress={() => setActiveTab('COURSES')}
            className={`flex-1 py-2 items-center rounded-lg ${activeTab === 'COURSES' ? 'bg-[#0284c7]' : ''}`}
          >
            <Text className={`text-xs ${activeTab === 'COURSES' ? 'font-bold text-white' : 'font-semibold text-[#475569]'}`}>
              Khóa học ({courseCards.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('SKILLS')}
            className={`flex-1 py-2 items-center rounded-lg ${activeTab === 'SKILLS' ? 'bg-[#0284c7]' : ''}`}
          >
            <Text className={`text-xs ${activeTab === 'SKILLS' ? 'font-bold text-white' : 'font-semibold text-[#475569]'}`}>
              Kỹ năng
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('TESTS')}
            className={`flex-1 py-2 items-center rounded-lg ${activeTab === 'TESTS' ? 'bg-[#0284c7]' : ''}`}
          >
            <Text className={`text-xs ${activeTab === 'TESTS' ? 'font-bold text-white' : 'font-semibold text-[#475569]'}`}>
              Kiểm tra
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('GROWTH')}
            className={`flex-1 py-2 items-center rounded-lg ${activeTab === 'GROWTH' ? 'bg-[#0284c7]' : ''}`}
          >
            <Text className={`text-xs ${activeTab === 'GROWTH' ? 'font-bold text-white' : 'font-semibold text-[#475569]'}`}>
              Tăng trưởng
            </Text>
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <View className="py-10 items-center">
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        ) : (
          <>
            {activeTab === 'COURSES' ? (
              <View className="gap-3">
                {courseCards.length === 0 ? (
                  <View className="items-center py-8 gap-2">
                    <Layers size={40} color={theme.colors.textMuted} />
                    <Text className="text-[15px] font-bold text-[#0f172a]">Chưa đăng ký khóa học nào</Text>
                    <TouchableOpacity
                      onPress={() => router.push('/(tabs)/courses')}
                      className="mt-2.5 bg-[#0284c7] px-4 py-2.5 rounded-xl"
                    >
                      <Text className="text-[13px] font-bold text-white">Khám phá khóa học ngay</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  courseCards.map((course) => (
                    <TouchableOpacity
                      key={course.courseId}
                      onPress={() => router.push(`/course/${course.courseId}`)}
                      className="bg-white rounded-2xl border border-[#e2e8f0] p-3.5"
                    >
                      <View className="flex-row items-center gap-2 mb-2">
                        <View className="bg-[#f0f9ff] px-2 py-0.5 rounded-md">
                          <Text className="text-[11px] font-bold text-[#0284c7]">{course.category}</Text>
                        </View>
                        {course.targetScore ? (
                          <View className="bg-[#f1f5f9] px-2 py-0.5 rounded-md">
                            <Text className="text-[11px] font-semibold text-[#475569]">Mục tiêu {course.targetScore}+</Text>
                          </View>
                        ) : null}
                        <View
                          className={`ml-auto px-2 py-0.5 rounded-md ${
                            course.isCompleted ? 'bg-[#ecfdf5]' : 'bg-[#f1f5f9]'
                          }`}
                        >
                          <Text
                            className={`text-[11px] font-semibold ${
                              course.isCompleted ? 'text-[#10b981]' : 'text-[#94a3b8]'
                            }`}
                          >
                            {course.isCompleted ? 'Hoàn thành' : 'Đang học'}
                          </Text>
                        </View>
                      </View>

                      <Text className="text-[15px] font-bold text-[#0f172a] mb-2">{course.title}</Text>

                      <View className="flex-row justify-between mb-1.5">
                        <Text className="text-xs text-[#94a3b8]">
                          Đã hoàn thành {course.completedLessons}/{course.totalLessons} bài học
                        </Text>
                        <Text className="text-xs font-bold text-[#0284c7]">{course.progressPercent}%</Text>
                      </View>

                      <View className="h-1.5 bg-[#e2e8f0] rounded-full overflow-hidden">
                        <View
                          className="h-full bg-[#0284c7] rounded-full"
                          style={{ width: `${course.progressPercent}%` }}
                        />
                      </View>
                    </TouchableOpacity>
                  ))
                )}
              </View>
            ) : null}

            {activeTab === 'SKILLS' ? (
              <View className="gap-3">
                <View className="bg-white rounded-2xl border border-[#e2e8f0] p-4">
                  <Text className="text-sm font-bold text-[#0f172a] mb-3.5">Điểm thành phần TOEIC 2 Kỹ năng</Text>
                  <View className="flex-row items-center justify-around">
                    <View className="items-center gap-1.5">
                      <Headphones size={24} color={theme.colors.primary} />
                      <Text className="text-[13px] font-semibold text-[#475569]">Listening</Text>
                      <Text className="text-base font-extrabold text-[#0f172a]">
                        {examProfile?.profile?.best_listening_score || 250}/495
                      </Text>
                    </View>
                    <View className="w-[1px] h-12 bg-[#e2e8f0]" />
                    <View className="items-center gap-1.5">
                      <BookMarked size={24} color={theme.colors.secondary} />
                      <Text className="text-[13px] font-semibold text-[#475569]">Reading</Text>
                      <Text className="text-base font-extrabold text-[#0f172a]">
                        {examProfile?.profile?.best_reading_score || 200}/495
                      </Text>
                    </View>
                  </View>
                </View>

                <View className="bg-white rounded-2xl border border-[#e2e8f0] p-4">
                  <Text className="text-sm font-bold text-[#0f172a] mb-3.5">Năng lực từ vựng & Thẻ nhớ SRS</Text>
                  <View className="flex-row gap-2 mb-3.5">
                    <View className="flex-1 bg-[#f8fafc] rounded-xl p-2.5 items-center">
                      <Text className="text-base font-extrabold text-[#0f172a]">{vocabStats.learned}</Text>
                      <Text className="text-[10px] text-[#94a3b8] mt-0.5 text-center">Từ đã ghi nhớ</Text>
                    </View>
                    <View className="flex-1 bg-[#f8fafc] rounded-xl p-2.5 items-center">
                      <Text className="text-base font-extrabold text-[#f59e0b]">
                        {vocabStats.due}
                      </Text>
                      <Text className="text-[10px] text-[#94a3b8] mt-0.5 text-center">Cần ôn tập hôm nay</Text>
                    </View>
                    <View className="flex-1 bg-[#f8fafc] rounded-xl p-2.5 items-center">
                      <Text className="text-base font-extrabold text-[#0f172a]">{vocabStats.total}</Text>
                      <Text className="text-[10px] text-[#94a3b8] mt-0.5 text-center">Tổng số thẻ</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={() => router.push('/(tabs)/vocabulary')}
                    className="bg-[#f0f9ff] py-2.5 rounded-xl items-center"
                  >
                    <Text className="text-[13px] font-bold text-[#0284c7]">Mở bộ thẻ SRS ôn tập ngay</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}

            {activeTab === 'TESTS' ? (
              <View className="gap-3">
                {testAttempts.length === 0 && examHistory.length === 0 ? (
                  <View className="items-center py-8 gap-2">
                    <Clock size={40} color={theme.colors.textMuted} />
                    <Text className="text-[15px] font-bold text-[#0f172a]">Chưa có bài kiểm tra nào</Text>
                    <Text className="text-[13px] text-[#94a3b8] text-center">
                      Hãy thử sức với các bài thi Full Test TOEIC hoặc bài kiểm tra chương!
                    </Text>
                  </View>
                ) : (
                  <>
                    {examHistory.slice(0, 5).map((exam: {
                      _id?: string
                      id?: string
                      exam_title?: string
                      total_scaled_score?: number
                      correct_questions?: number
                      total_questions?: number
                      submitted_at?: string
                    }) => (
                      <View key={exam._id || exam.id} className="bg-white rounded-xl border border-[#e2e8f0] p-3">
                        <View className="flex-row justify-between items-center mb-1">
                          <Text className="text-sm font-bold text-[#0f172a]">{exam.exam_title || 'Đề thi TOEIC'}</Text>
                          <View className="bg-[#f0f9ff] px-2 py-0.5 rounded-md">
                            <Text className="text-xs font-bold text-[#0284c7]">
                              {exam.total_scaled_score || 0} điểm
                            </Text>
                          </View>
                        </View>
                        <Text className="text-xs text-[#475569] mb-1">
                          Số câu đúng: {exam.correct_questions || 0}/{exam.total_questions || 200}
                        </Text>
                        <Text className="text-[11px] text-[#94a3b8]">{formatDate(exam.submitted_at)}</Text>
                      </View>
                    ))}
                    {testAttempts.slice(0, 5).map((att: TestAttemptItem) => (
                      <View key={att.attempt_id} className="bg-white rounded-xl border border-[#e2e8f0] p-3">
                        <View className="flex-row justify-between items-center mb-1">
                          <Text className="text-sm font-bold text-[#0f172a]">
                            {att.test_type === 'final-test'
                              ? 'Exit Test Tốt nghiệp'
                              : `Kiểm tra chương ${att.order_index ?? ''}`}
                          </Text>
                          <View
                            className={`px-2 py-0.5 rounded-md ${
                              att.is_passed ? 'bg-[#ecfdf5]' : 'bg-[#fef2f2]'
                            }`}
                          >
                            <Text className="text-xs font-bold text-[#0284c7]">{att.score}%</Text>
                          </View>
                        </View>
                        <Text className="text-xs text-[#475569] mb-1">
                          Số câu đúng: {att.correct_count}/{att.total_questions} -{' '}
                          {att.is_passed ? 'Đạt' : 'Chưa đạt'}
                        </Text>
                        <Text className="text-[11px] text-[#94a3b8]">{formatDate(att.submitted_at)}</Text>
                      </View>
                    ))}
                  </>
                )}
              </View>
            ) : null}

            {activeTab === 'GROWTH' ? (
              <View className="gap-3">
                <View className="bg-white rounded-2xl border border-[#e2e8f0] p-4">
                  <View className="flex-row items-center gap-2 mb-1.5">
                    <TrendingUp size={22} color={theme.colors.primary} />
                    <Text className="text-[15px] font-bold text-[#0f172a]">Mốc tăng trưởng năng lực TOEIC</Text>
                  </View>
                  <Text className="text-xs text-[#94a3b8] leading-[18px] mb-4">
                    Theo dõi sự bứt phá điểm số qua từng chặng đường từ lúc bắt đầu (Baseline) đến khi tốt nghiệp.
                  </Text>

                  <View className="pl-1.5">
                    <View className="flex-row items-start">
                      <View className="w-3 h-3 rounded-full bg-[#e2e8f0] mt-1 mr-3" />
                      <View className="flex-1">
                        <Text className="text-[13px] font-bold text-[#0f172a]">1. Khởi động (Baseline Test)</Text>
                        <Text className="text-[11px] text-[#94a3b8] mt-0.5">Đánh giá mức sàn năng lực ban đầu</Text>
                        <Text className="text-xs font-semibold text-[#8b5cf6] mt-0.5">Điểm mốc: 450</Text>
                      </View>
                    </View>
                    <View className="w-[2px] h-6 bg-[#e2e8f0] ml-[5px]" />
                    <View className="flex-row items-start">
                      <View className="w-3 h-3 rounded-full bg-[#0284c7] mt-1 mr-3" />
                      <View className="flex-1">
                        <Text className="text-[13px] font-bold text-[#0f172a]">2. Hoàn thành Chương 1-4</Text>
                        <Text className="text-[11px] text-[#94a3b8] mt-0.5">Củng cố ngữ pháp và từ vựng nền tảng</Text>
                        <Text className="text-xs font-semibold text-[#8b5cf6] mt-0.5">{`Điểm hiện tại: ${metrics.currentScore}`}</Text>
                      </View>
                    </View>
                    <View className="w-[2px] h-6 bg-[#e2e8f0] ml-[5px]" />
                    <View className="flex-row items-start">
                      <View className="w-3 h-3 rounded-full bg-[#e2e8f0] mt-1 mr-3" />
                      <View className="flex-1">
                        <Text className="text-[13px] font-bold text-[#0f172a]">3. Tốt nghiệp & Mục tiêu cuối</Text>
                        <Text className="text-[11px] text-[#94a3b8] mt-0.5">Bứt phá hướng tới mức mục tiêu</Text>
                        <Text className="text-xs font-semibold text-[#0284c7] mt-0.5">
                          {`Mục tiêu kỳ vọng: ${metrics.targetScore}`}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
