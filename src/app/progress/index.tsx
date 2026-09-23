// Màn hình bảng tiến độ học tập và phân tích năng lực toàn diện của học viên
import { useState, useMemo } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  Dimensions,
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
  Calendar,
  Layers,
  Sparkles,
  RefreshCw,
  Clock,
  Target,
  ChevronRight,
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

const { width } = Dimensions.get('window')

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
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>Tiến độ học tập</Text>
          <Text style={styles.headerSubtitle}>Phân tích năng lực & Mục tiêu TOEIC</Text>
        </View>
        <TouchableOpacity onPress={handleRefreshAll} style={styles.refreshBtn}>
          <RefreshCw size={18} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.targetCard}>
          <View style={styles.targetHeader}>
            <View style={styles.targetIconBox}>
              <Target size={22} color={theme.colors.primary} />
            </View>
            <View style={styles.targetInfo}>
              <Text style={styles.targetTitle}>Mục tiêu điểm số TOEIC</Text>
              <Text style={styles.targetScoreRow}>
                {`Hiện tại: ${metrics.currentScore} / Mục tiêu: ${metrics.targetScore}`}
              </Text>
            </View>
            <View style={styles.badgePct}>
              <Text style={styles.badgePctText}>{`${metrics.scorePct}%`}</Text>
            </View>
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${metrics.scorePct}%` }]} />
          </View>
        </View>

        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <BookOpen size={18} color={theme.colors.primary} />
            <Text style={styles.kpiValue}>{`${metrics.totalCourses}`}</Text>
            <Text style={styles.kpiLabel}>Khóa đã học</Text>
          </View>
          <View style={styles.kpiCard}>
            <CheckCircle2 size={18} color={theme.colors.success} />
            <Text style={styles.kpiValue}>{`${metrics.completedCourses}`}</Text>
            <Text style={styles.kpiLabel}>Đã hoàn thành</Text>
          </View>
          <View style={styles.kpiCard}>
            <Flame size={18} color={theme.colors.warning} />
            <Text style={styles.kpiValue}>{`${metrics.streak} ngày`}</Text>
            <Text style={styles.kpiLabel}>Chuỗi học tập</Text>
          </View>
          <View style={styles.kpiCard}>
            <Award size={18} color={theme.colors.secondary} />
            <Text style={styles.kpiValue}>{`${metrics.xp}`}</Text>
            <Text style={styles.kpiLabel}>Tổng XP</Text>
          </View>
        </View>

        <View style={styles.tabBar}>
          <TouchableOpacity
            onPress={() => setActiveTab('COURSES')}
            style={[styles.tabItem, activeTab === 'COURSES' && styles.tabItemActive]}
          >
            <Text style={[styles.tabText, activeTab === 'COURSES' && styles.tabTextActive]}>
              Khóa học ({courseCards.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('SKILLS')}
            style={[styles.tabItem, activeTab === 'SKILLS' && styles.tabItemActive]}
          >
            <Text style={[styles.tabText, activeTab === 'SKILLS' && styles.tabTextActive]}>
              Kỹ năng
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('TESTS')}
            style={[styles.tabItem, activeTab === 'TESTS' && styles.tabItemActive]}
          >
            <Text style={[styles.tabText, activeTab === 'TESTS' && styles.tabTextActive]}>
              Kiểm tra
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('GROWTH')}
            style={[styles.tabItem, activeTab === 'GROWTH' && styles.tabItemActive]}
          >
            <Text style={[styles.tabText, activeTab === 'GROWTH' && styles.tabTextActive]}>
              Tăng trưởng
            </Text>
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        ) : (
          <>
            {activeTab === 'COURSES' ? (
              <View style={styles.tabSection}>
                {courseCards.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <Layers size={40} color={theme.colors.textMuted} />
                    <Text style={styles.emptyTitle}>Chưa đăng ký khóa học nào</Text>
                    <TouchableOpacity
                      onPress={() => router.push('/(tabs)/courses')}
                      style={styles.exploreBtn}
                    >
                      <Text style={styles.exploreBtnText}>Khám phá khóa học ngay</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  courseCards.map((course) => (
                    <TouchableOpacity
                      key={course.courseId}
                      onPress={() => router.push(`/course/${course.courseId}`)}
                      style={styles.courseCard}
                    >
                      <View style={styles.courseCardHeader}>
                        <View style={styles.courseTag}>
                          <Text style={styles.courseTagText}>{course.category}</Text>
                        </View>
                        {course.targetScore ? (
                          <View style={styles.targetTag}>
                            <Text style={styles.targetTagText}>Mục tiêu {course.targetScore}+</Text>
                          </View>
                        ) : null}
                        <View
                          style={[
                            styles.statusBadge,
                            course.isCompleted && styles.statusBadgeCompleted,
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusBadgeText,
                              course.isCompleted && styles.statusBadgeTextCompleted,
                            ]}
                          >
                            {course.isCompleted ? 'Hoàn thành' : 'Đang học'}
                          </Text>
                        </View>
                      </View>

                      <Text style={styles.courseTitle}>{course.title}</Text>

                      <View style={styles.lessonCountRow}>
                        <Text style={styles.lessonCountText}>
                          Đã hoàn thành {course.completedLessons}/{course.totalLessons} bài học
                        </Text>
                        <Text style={styles.percentText}>{course.progressPercent}%</Text>
                      </View>

                      <View style={styles.progressBarBgSmall}>
                        <View
                          style={[
                            styles.progressBarFillSmall,
                            { width: `${course.progressPercent}%` },
                          ]}
                        />
                      </View>
                    </TouchableOpacity>
                  ))
                )}
              </View>
            ) : null}

            {activeTab === 'SKILLS' ? (
              <View style={styles.tabSection}>
                <View style={styles.skillBox}>
                  <Text style={styles.skillBoxTitle}>Điểm thành phần TOEIC 2 Kỹ năng</Text>
                  <View style={styles.skillRow}>
                    <View style={styles.skillItem}>
                      <Headphones size={24} color={theme.colors.primary} />
                      <Text style={styles.skillName}>Listening</Text>
                      <Text style={styles.skillScore}>
                        {examProfile?.profile?.best_listening_score || 250}/495
                      </Text>
                    </View>
                    <View style={styles.skillDivider} />
                    <View style={styles.skillItem}>
                      <BookMarked size={24} color={theme.colors.secondary} />
                      <Text style={styles.skillName}>Reading</Text>
                      <Text style={styles.skillScore}>
                        {examProfile?.profile?.best_reading_score || 200}/495
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.skillBox}>
                  <Text style={styles.skillBoxTitle}>Năng lực từ vựng & Thẻ nhớ SRS</Text>
                  <View style={styles.vocabGrid}>
                    <View style={styles.vocabStat}>
                      <Text style={styles.vocabStatNumber}>{vocabStats.learned}</Text>
                      <Text style={styles.vocabStatLabel}>Từ đã ghi nhớ</Text>
                    </View>
                    <View style={styles.vocabStat}>
                      <Text style={[styles.vocabStatNumber, { color: theme.colors.warning }]}>
                        {vocabStats.due}
                      </Text>
                      <Text style={styles.vocabStatLabel}>Cần ôn tập hôm nay</Text>
                    </View>
                    <View style={styles.vocabStat}>
                      <Text style={styles.vocabStatNumber}>{vocabStats.total}</Text>
                      <Text style={styles.vocabStatLabel}>Tổng số thẻ</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={() => router.push('/(tabs)/vocabulary')}
                    style={styles.vocabActionBtn}
                  >
                    <Text style={styles.vocabActionBtnText}>Mở bộ thẻ SRS ôn tập ngay</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}

            {activeTab === 'TESTS' ? (
              <View style={styles.tabSection}>
                {testAttempts.length === 0 && examHistory.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <Clock size={40} color={theme.colors.textMuted} />
                    <Text style={styles.emptyTitle}>Chưa có bài kiểm tra nào</Text>
                    <Text style={styles.emptySubtitle}>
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
                      <View key={exam._id || exam.id} style={styles.testCard}>
                        <View style={styles.testHeader}>
                          <Text style={styles.testTitle}>{exam.exam_title || 'Đề thi TOEIC'}</Text>
                          <View style={styles.testScoreBadge}>
                            <Text style={styles.testScoreText}>
                              {exam.total_scaled_score || 0} điểm
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.testSub}>
                          Số câu đúng: {exam.correct_questions || 0}/{exam.total_questions || 200}
                        </Text>
                        <Text style={styles.testDate}>{formatDate(exam.submitted_at)}</Text>
                      </View>
                    ))}
                    {testAttempts.slice(0, 5).map((att: TestAttemptItem) => (
                      <View key={att.attempt_id} style={styles.testCard}>
                        <View style={styles.testHeader}>
                          <Text style={styles.testTitle}>
                            {att.test_type === 'final-test'
                              ? 'Exit Test Tốt nghiệp'
                              : `Kiểm tra chương ${att.order_index ?? ''}`}
                          </Text>
                          <View
                            style={[
                              styles.testScoreBadge,
                              att.is_passed ? styles.passedBadge : styles.failedBadge,
                            ]}
                          >
                            <Text style={styles.testScoreText}>{att.score}%</Text>
                          </View>
                        </View>
                        <Text style={styles.testSub}>
                          Số câu đúng: {att.correct_count}/{att.total_questions} -{' '}
                          {att.is_passed ? 'Đạt' : 'Chưa đạt'}
                        </Text>
                        <Text style={styles.testDate}>{formatDate(att.submitted_at)}</Text>
                      </View>
                    ))}
                  </>
                )}
              </View>
            ) : null}

            {activeTab === 'GROWTH' ? (
              <View style={styles.tabSection}>
                <View style={styles.growthCard}>
                  <View style={styles.growthHeader}>
                    <TrendingUp size={22} color={theme.colors.primary} />
                    <Text style={styles.growthTitle}>Mốc tăng trưởng năng lực TOEIC</Text>
                  </View>
                  <Text style={styles.growthDesc}>
                    Theo dõi sự bứt phá điểm số qua từng chặng đường từ lúc bắt đầu (Baseline) đến khi tốt nghiệp.
                  </Text>

                  <View style={styles.timeline}>
                    <View style={styles.timelineItem}>
                      <View style={styles.timelineDot} />
                      <View style={styles.timelineContent}>
                        <Text style={styles.stageTitle}>1. Khởi động (Baseline Test)</Text>
                        <Text style={styles.stageDesc}>Đánh giá mức sàn năng lực ban đầu</Text>
                        <Text style={styles.stageScore}>Điểm mốc: 450</Text>
                      </View>
                    </View>
                    <View style={styles.timelineLine} />
                    <View style={styles.timelineItem}>
                      <View style={[styles.timelineDot, styles.timelineDotActive]} />
                      <View style={styles.timelineContent}>
                        <Text style={styles.stageTitle}>2. Hoàn thành Chương 1-4</Text>
                        <Text style={styles.stageDesc}>Củng cố ngữ pháp và từ vựng nền tảng</Text>
                        <Text style={styles.stageScore}>{`Điểm hiện tại: ${metrics.currentScore}`}</Text>
                      </View>
                    </View>
                    <View style={styles.timelineLine} />
                    <View style={styles.timelineItem}>
                      <View style={styles.timelineDot} />
                      <View style={styles.timelineContent}>
                        <Text style={styles.stageTitle}>3. Tốt nghiệp & Mục tiêu cuối</Text>
                        <Text style={styles.stageDesc}>Bứt phá hướng tới mức mục tiêu</Text>
                        <Text style={[styles.stageScore, { color: theme.colors.primary }]}>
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backBtn: {
    padding: 6,
    marginRight: 8,
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  refreshBtn: {
    padding: 8,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  targetCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 16,
  },
  targetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  targetIconBox: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: theme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  targetInfo: {
    flex: 1,
  },
  targetTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  targetScoreRow: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 3,
  },
  boldScore: {
    fontWeight: '700',
    color: theme.colors.primary,
  },
  boldTarget: {
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  badgePct: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgePctText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.white,
  },
  progressBarBg: {
    height: 8,
    backgroundColor: theme.colors.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: 4,
  },
  kpiGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 12,
    alignItems: 'center',
  },
  kpiValue: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginTop: 6,
  },
  kpiLabel: {
    fontSize: 10,
    color: theme.colors.textMuted,
    marginTop: 2,
    textAlign: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: theme.colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 4,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabItemActive: {
    backgroundColor: theme.colors.primary,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  tabTextActive: {
    color: theme.colors.white,
  },
  tabSection: {
    gap: 12,
  },
  centerContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  emptySubtitle: {
    fontSize: 13,
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
  exploreBtn: {
    marginTop: 10,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  exploreBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.white,
  },
  courseCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
  },
  courseCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  courseTag: {
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  courseTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  targetTag: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  targetTagText: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  statusBadge: {
    marginLeft: 'auto',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusBadgeCompleted: {
    backgroundColor: '#ecfdf5',
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.textMuted,
  },
  statusBadgeTextCompleted: {
    color: theme.colors.success,
  },
  courseTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginBottom: 8,
  },
  lessonCountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  lessonCountText: {
    fontSize: 12,
    color: theme.colors.textMuted,
  },
  percentText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  progressBarBgSmall: {
    height: 6,
    backgroundColor: theme.colors.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFillSmall: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: 3,
  },
  skillBox: {
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 16,
  },
  skillBoxTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginBottom: 14,
  },
  skillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  skillItem: {
    alignItems: 'center',
    gap: 6,
  },
  skillName: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  skillScore: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  skillDivider: {
    width: 1,
    height: 48,
    backgroundColor: theme.colors.border,
  },
  vocabGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  vocabStat: {
    flex: 1,
    backgroundColor: theme.colors.background,
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
  },
  vocabStatNumber: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  vocabStatLabel: {
    fontSize: 10,
    color: theme.colors.textMuted,
    marginTop: 2,
    textAlign: 'center',
  },
  vocabActionBtn: {
    backgroundColor: theme.colors.primaryLight,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  vocabActionBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  testCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 12,
  },
  testHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  testTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  testScoreBadge: {
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  passedBadge: {
    backgroundColor: '#ecfdf5',
  },
  failedBadge: {
    backgroundColor: '#fef2f2',
  },
  testScoreText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  testSub: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: 4,
  },
  testDate: {
    fontSize: 11,
    color: theme.colors.textMuted,
  },
  growthCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 16,
  },
  growthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  growthTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  growthDesc: {
    fontSize: 12,
    color: theme.colors.textMuted,
    lineHeight: 18,
    marginBottom: 16,
  },
  timeline: {
    paddingLeft: 6,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: theme.colors.border,
    marginTop: 4,
    marginRight: 12,
  },
  timelineDotActive: {
    backgroundColor: theme.colors.primary,
  },
  timelineLine: {
    width: 2,
    height: 24,
    backgroundColor: theme.colors.border,
    marginLeft: 5,
  },
  timelineContent: {
    flex: 1,
  },
  stageTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  stageDesc: {
    fontSize: 11,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  stageScore: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.secondary,
    marginTop: 2,
  },
})
