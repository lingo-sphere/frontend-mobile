// Màn hình chi tiết khóa học và danh sách bài giảng giáo trình cho học viên trên ứng dụng di động
import { useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Modal,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  ArrowLeft,
  BookOpen,
  Star,
  Users,
  Award,
  Play,
  CheckCircle2,
  Lock,
  ChevronDown,
  ChevronUp,
  X,
  Clock,
} from 'lucide-react-native'
import { useCourseDetailQuery } from '@/features/courses/hooks/use.courses.query'
import { courseService } from '@/features/courses/services/course.service'
import type { Lesson, CourseModule } from '@/types/api.types'
import { theme } from '@/styles/theme'

export default function CourseDetailScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ courseId: string }>()
  const courseId = params.courseId || ''

  const { data: course, isLoading, isError, refetch } = useCourseDetailQuery(courseId)

  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({})
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null)
  const [isEnrolling, setIsEnrolling] = useState(false)
  const [enrollSuccess, setEnrollSuccess] = useState(false)

  const toggleModule = (moduleId: string) => {
    setExpandedModules((prev) => ({
      ...prev,
      [moduleId]: !prev[moduleId],
    }))
  }

  const handleEnroll = async () => {
    if (!courseId) return
    setIsEnrolling(true)
    try {
      await courseService.enrollCourse(courseId)
      setEnrollSuccess(true)
    } catch {
    } finally {
      setIsEnrolling(false)
    }
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Đang tải nội dung khóa học...</Text>
        </View>
      </SafeAreaView>
    )
  }

  if (isError || !course) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerContainer}>
          <Text style={styles.errorTitle}>Không thể tải khóa học</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
            <Text style={styles.retryButtonText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  const modules: CourseModule[] = course.curriculum || course.modules || []
  const isFree = !course.price || course.price === 0
  const formattedPrice = course.price ? course.price.toLocaleString('vi-VN') + ' đ' : 'Miễn phí'

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {course.title}
        </Text>
        <View style={{ width: 22 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.heroCard}>
          <View style={styles.badgeRow}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryBadgeText}>{course.category || 'TOEIC'}</Text>
            </View>
            {course.target_score ? (
              <View style={styles.scoreBadge}>
                <Award size={12} color={theme.colors.primary} />
                <Text style={styles.scoreBadgeText}>Mục tiêu {course.target_score}+</Text>
              </View>
            ) : null}
          </View>

          <Text style={styles.courseTitle}>{course.title}</Text>
          <Text style={styles.courseDesc}>
            {course.description || 'Chương trình giảng dạy chuyên sâu, tối ưu hóa điểm số.'}
          </Text>

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Star size={16} color="#f59e0b" fill="#f59e0b" />
              <Text style={styles.metaText}>{course.rating_avg || 5} ({course.rating_count || 0})</Text>
            </View>
            <View style={styles.metaItem}>
              <BookOpen size={16} color={theme.colors.primary} />
              <Text style={styles.metaText}>{course.total_lessons} bài học</Text>
            </View>
            <View style={styles.metaItem}>
              <Users size={16} color={theme.colors.textSecondary} />
              <Text style={styles.metaText}>{course.students_count || 0} học viên</Text>
            </View>
          </View>

          {course.instructor_name || course.author_name ? (
            <Text style={styles.instructorText}>
              Giảng viên: <Text style={styles.instructorHighlight}>{course.instructor_name || course.author_name}</Text>
            </Text>
          ) : null}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Giáo trình học tập ({modules.length} chương)</Text>
        </View>

        {modules.map((module, mIdx) => {
          const modKey = module._id || module.id || `mod-${mIdx}`
          const isExpanded = expandedModules[modKey] !== false
          const lessons: Lesson[] = module.lessons || []

          return (
            <View key={modKey} style={styles.moduleBox}>
              <TouchableOpacity
                style={styles.moduleHeader}
                activeOpacity={0.8}
                onPress={() => toggleModule(modKey)}
              >
                <View style={styles.moduleHeaderLeft}>
                  <Text style={styles.moduleOrder}>Chương {mIdx + 1}</Text>
                  <Text style={styles.moduleTitle} numberOfLines={1}>
                    {module.title}
                  </Text>
                </View>
                {isExpanded ? (
                  <ChevronUp size={20} color={theme.colors.textTertiary} />
                ) : (
                  <ChevronDown size={20} color={theme.colors.textTertiary} />
                )}
              </TouchableOpacity>

              {isExpanded && (
                <View style={styles.lessonList}>
                  {lessons.map((lesson, lIdx) => (
                    <TouchableOpacity
                      key={lesson._id || lesson.id || `les-${lIdx}`}
                      style={styles.lessonRow}
                      activeOpacity={0.7}
                      onPress={() => setSelectedLesson(lesson)}
                    >
                      <View style={styles.lessonIconWrapper}>
                        {lesson.is_free_preview || enrollSuccess ? (
                          <Play size={14} color={theme.colors.primary} />
                        ) : (
                          <Lock size={14} color={theme.colors.textDisabled} />
                        )}
                      </View>
                      <View style={styles.lessonInfo}>
                        <Text style={styles.lessonTitle} numberOfLines={1}>
                          {lIdx + 1}. {lesson.title}
                        </Text>
                        <View style={styles.lessonMetaRow}>
                          <Clock size={11} color={theme.colors.textTertiary} />
                          <Text style={styles.lessonDuration}>
                            {Math.round((lesson.duration_seconds || 600) / 60)} phút
                          </Text>
                          {lesson.is_free_preview && (
                            <View style={styles.freePreviewBadge}>
                              <Text style={styles.freePreviewText}>Học thử</Text>
                            </View>
                          )}
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          )
        })}
      </ScrollView>

      <View style={styles.bottomBar}>
        <View style={styles.bottomPriceCol}>
          <Text style={styles.bottomPriceLabel}>Học phí khóa học:</Text>
          <Text style={[styles.bottomPriceValue, isFree && { color: theme.colors.success }]}>
            {formattedPrice}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.enrollButton, isEnrolling && { opacity: 0.7 }]}
          onPress={handleEnroll}
          disabled={isEnrolling}
        >
          {isEnrolling ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <Text style={styles.enrollButtonText}>
              {enrollSuccess ? 'Đã tham gia' : 'Đăng ký học ngay'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <Modal
        visible={Boolean(selectedLesson)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedLesson(null)}
      >
        <SafeAreaView style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalLessonTitle} numberOfLines={1}>
                {selectedLesson?.title}
              </Text>
              <TouchableOpacity onPress={() => setSelectedLesson(null)}>
                <X size={22} color={theme.colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody}>
              <View style={styles.videoPlaceholder}>
                <Play size={44} color="#ffffff" />
                <Text style={styles.videoPlaceholderText}>Trình phát video bài giảng</Text>
              </View>

              <Text style={styles.modalSectionLabel}>Nội dung bài học:</Text>
              <Text style={styles.modalDesc}>
                {selectedLesson?.description || 'Nội dung lý thuyết và bài tập củng cố được đính kèm trong bài giảng.'}
              </Text>

              {selectedLesson?.lesson_notes ? (
                <View style={styles.notesBox}>
                  <Text style={styles.notesLabel}>Ghi chú quan trọng:</Text>
                  <Text style={styles.notesText}>{selectedLesson.lesson_notes}</Text>
                </View>
              ) : null}
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  scrollContent: {
    padding: theme.spacing.lg,
    paddingBottom: 100,
  },
  heroCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.lg,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryBadge: {
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.xs,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  scoreBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  courseTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    lineHeight: 26,
    marginBottom: 6,
  },
  courseDesc: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 19,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 10,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    fontWeight: '600',
  },
  instructorText: {
    fontSize: 12,
    color: theme.colors.textTertiary,
  },
  instructorHighlight: {
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  sectionHeader: {
    marginBottom: theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  moduleBox: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 10,
    overflow: 'hidden',
  },
  moduleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surfaceSubtle,
  },
  moduleHeaderLeft: {
    flex: 1,
    marginRight: 8,
  },
  moduleOrder: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.primary,
    marginBottom: 2,
  },
  moduleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  lessonList: {
    paddingHorizontal: theme.spacing.md,
  },
  lessonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.surfaceSubtle,
  },
  lessonIconWrapper: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  lessonInfo: {
    flex: 1,
  },
  lessonTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  lessonMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  lessonDuration: {
    fontSize: 11,
    color: theme.colors.textTertiary,
    marginRight: 8,
  },
  freePreviewBadge: {
    backgroundColor: theme.colors.successSoft,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 3,
  },
  freePreviewText: {
    fontSize: 10,
    fontWeight: '700',
    color: theme.colors.success,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bottomPriceCol: {
    flex: 1,
  },
  bottomPriceLabel: {
    fontSize: 11,
    color: theme.colors.textTertiary,
  },
  bottomPriceValue: {
    fontSize: 17,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  enrollButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: theme.radius.md,
  },
  enrollButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    height: '75%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  modalLessonTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    flex: 1,
    marginRight: 8,
  },
  modalBody: {
    padding: theme.spacing.lg,
  },
  videoPlaceholder: {
    width: '100%',
    height: 190,
    backgroundColor: '#0f172a',
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.lg,
  },
  videoPlaceholderText: {
    color: '#94a3b8',
    fontSize: 13,
    marginTop: 8,
  },
  modalSectionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginBottom: 4,
  },
  modalDesc: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18,
    marginBottom: theme.spacing.md,
  },
  notesBox: {
    backgroundColor: theme.colors.warningSoft,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: '#fef08a',
  },
  notesLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.warning,
    marginBottom: 2,
  },
  notesText: {
    fontSize: 12,
    color: theme.colors.textPrimary,
    lineHeight: 17,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xl,
  },
  loadingText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginTop: 10,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.error,
    marginBottom: 12,
  },
  retryButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: theme.radius.md,
  },
  retryButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
})
