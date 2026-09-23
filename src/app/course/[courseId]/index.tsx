// Màn hình chi tiết khóa học, giáo trình bài giảng, ghi chú, hỏi đáp và đánh giá cho ứng dụng di động
import { useState, useEffect } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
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
  Zap,
  MessageSquare,
  FileText,
  Send,
  Plus,
} from 'lucide-react-native'
import { useCourseDetailQuery } from '@/features/courses/hooks/use.courses.query'
import { courseService, type CourseReviewItem, type CourseNoteItem, type CourseQnAItem } from '@/features/courses/services/course.service'
import type { Lesson, CourseModule } from '@/types/api.types'
import { theme } from '@/styles/theme'

export default function CourseDetailScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ courseId: string }>()
  const courseId = params.courseId || ''

  const { data: course, isLoading, isError, refetch } = useCourseDetailQuery(courseId)

  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({})
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null)
  const [activeModuleId, setActiveModuleId] = useState<string>('')
  const [isEnrolling, setIsEnrolling] = useState(false)
  const [enrollSuccess, setEnrollSuccess] = useState(false)
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set())
  const [isCompleting, setIsCompleting] = useState(false)

  const [reviews, setReviews] = useState<CourseReviewItem[]>([])
  const [reviewModalVisible, setReviewModalVisible] = useState(false)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewContent, setReviewContent] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)

  const [lessonNotes, setLessonNotes] = useState<CourseNoteItem[]>([])
  const [newNoteContent, setNewNoteContent] = useState('')
  const [lessonQnA, setLessonQnA] = useState<CourseQnAItem[]>([])
  const [newQnATitle, setNewQnATitle] = useState('')
  const [lessonTab, setLessonTab] = useState<'content' | 'notes' | 'qna'>('content')

  useEffect(() => {
    if (courseId) {
      courseService.getCourseReviews(courseId).then((res) => {
        if (res?.reviews) setReviews(res.reviews)
      }).catch(() => {})

      courseService.getCourseProgressDetail(courseId).then((res) => {
        if (res?.completed_lesson_ids) {
          setCompletedLessons(new Set(res.completed_lesson_ids))
        }
      }).catch(() => {})
    }
  }, [courseId])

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

  const handleOpenLesson = (lesson: Lesson, moduleId: string) => {
    setSelectedLesson(lesson)
    setActiveModuleId(moduleId)
    setLessonTab('content')

    const lesId = lesson._id || lesson.id
    if (lesId) {
      courseService.getCourseNotes(courseId, lesId).then(setLessonNotes).catch(() => {})
      courseService.getCourseQnA(courseId, lesId).then(setLessonQnA).catch(() => {})
    }
  }

  const handleCompleteLesson = async () => {
    if (!selectedLesson) return
    const lesId = selectedLesson._id || selectedLesson.id || ''
    setIsCompleting(true)
    try {
      await courseService.completeLesson({
        course_id: courseId,
        module_id: activeModuleId,
        lesson_id: lesId,
        is_completed: true,
      })
      setCompletedLessons((prev) => new Set(prev).add(lesId))
      Alert.alert('Thành công', 'Đã ghi nhận hoàn thành bài học!')
    } catch {
    } finally {
      setIsCompleting(false)
    }
  }

  const handleAddNote = async () => {
    if (!newNoteContent.trim() || !selectedLesson) return
    const lesId = selectedLesson._id || selectedLesson.id || ''
    try {
      const created = await courseService.createCourseNote(courseId, {
        lesson_id: lesId,
        lesson_title: selectedLesson.title,
        timestamp: 0,
        content: newNoteContent.trim(),
      })
      setLessonNotes((prev) => [created, ...prev])
      setNewNoteContent('')
    } catch {}
  }

  const handleAddQnA = async () => {
    if (!newQnATitle.trim() || !selectedLesson) return
    const lesId = selectedLesson._id || selectedLesson.id || ''
    try {
      const created = await courseService.createCourseQnA(courseId, {
        lesson_id: lesId,
        lesson_title: selectedLesson.title,
        title: newQnATitle.trim(),
      })
      setLessonQnA((prev) => [created, ...prev])
      setNewQnATitle('')
    } catch {}
  }

  const handleSubmitReview = async () => {
    if (!reviewContent.trim()) return
    setSubmittingReview(true)
    try {
      const res = await courseService.createCourseReview(courseId, {
        rating: reviewRating,
        content: reviewContent.trim(),
      })
      if (res?.review) {
        setReviews((prev) => [res.review, ...prev])
      }
      setReviewModalVisible(false)
      setReviewContent('')
      Alert.alert('Cảm ơn bạn', 'Đánh giá của bạn đã được đăng thành công!')
    } catch {
    } finally {
      setSubmittingReview(false)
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

        <TouchableOpacity
          style={styles.finalExamBanner}
          activeOpacity={0.85}
          onPress={() =>
            router.push({
              pathname: '/course/[courseId]/exam',
              params: { courseId, type: 'final-test' },
            })
          }
        >
          <View style={styles.finalExamIconBadge}>
            <Award size={24} color={theme.colors.primary} />
          </View>
          <View style={styles.finalExamTextCol}>
            <Text style={styles.finalExamTitle}>Bài thi tốt nghiệp kết khóa</Text>
            <Text style={styles.finalExamSubtitle}>Đánh giá tổng quan năng lực và cấp chứng nhận hoàn thành</Text>
          </View>
          <Text style={styles.finalExamBtnText}>Vào thi</Text>
        </TouchableOpacity>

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
                  <TouchableOpacity
                    style={styles.challengeBar}
                    activeOpacity={0.8}
                    onPress={() =>
                      router.push({
                        pathname: '/course/[courseId]/exam',
                        params: { courseId, moduleId: modKey, type: 'challenge' },
                      })
                    }
                  >
                    <Zap size={15} color={theme.colors.warning} />
                    <Text style={styles.challengeBarText}>Làm bài thử thách vượt cấp chương</Text>
                  </TouchableOpacity>

                  {lessons.map((lesson, lIdx) => {
                    const lesKey = lesson._id || lesson.id || `les-${lIdx}`
                    const isDone = completedLessons.has(lesKey)

                    return (
                      <TouchableOpacity
                        key={lesKey}
                        style={styles.lessonRow}
                        activeOpacity={0.7}
                        onPress={() => handleOpenLesson(lesson, modKey)}
                      >
                        <View style={styles.lessonIconWrapper}>
                          {isDone ? (
                            <CheckCircle2 size={16} color={theme.colors.success} />
                          ) : lesson.is_free_preview || enrollSuccess ? (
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
                            {isDone && (
                              <View style={[styles.freePreviewBadge, { backgroundColor: theme.colors.successSoft }]}>
                                <Text style={[styles.freePreviewText, { color: theme.colors.success }]}>Đã hoàn thành</Text>
                              </View>
                            )}
                          </View>
                        </View>
                      </TouchableOpacity>
                    )
                  })}
                </View>
              )}
            </View>
          )
        })}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Đánh giá từ học viên ({reviews.length})</Text>
          <TouchableOpacity onPress={() => setReviewModalVisible(true)}>
            <Text style={styles.addReviewText}>+ Viết đánh giá</Text>
          </TouchableOpacity>
        </View>

        {reviews.length > 0 ? (
          reviews.slice(0, 3).map((rev) => (
            <View key={rev._id} style={styles.reviewCard}>
              <View style={styles.reviewHeader}>
                <Text style={styles.reviewAuthor}>{rev.user_name}</Text>
                <View style={styles.starRow}>
                  <Star size={13} color="#f59e0b" fill="#f59e0b" />
                  <Text style={styles.reviewRatingNum}>{rev.rating}</Text>
                </View>
              </View>
              <Text style={styles.reviewBody}>{rev.content}</Text>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>Chưa có đánh giá nào. Hãy là người đầu tiên nhận xét!</Text>
        )}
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
          onPress={() => {
            if (!isFree) {
              router.push('/cart')
            } else {
              handleEnroll()
            }
          }}
          disabled={isEnrolling}
        >
          {isEnrolling ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <Text style={styles.enrollButtonText}>
              {enrollSuccess ? 'Đã tham gia' : isFree ? 'Đăng ký học ngay' : 'Thanh toán khóa học'}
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

            <View style={styles.modalTabs}>
              <TouchableOpacity
                style={[styles.modalTab, lessonTab === 'content' && styles.modalTabActive]}
                onPress={() => setLessonTab('content')}
              >
                <Text style={[styles.modalTabText, lessonTab === 'content' && styles.modalTabTextActive]}>Bài học</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalTab, lessonTab === 'notes' && styles.modalTabActive]}
                onPress={() => setLessonTab('notes')}
              >
                <Text style={[styles.modalTabText, lessonTab === 'notes' && styles.modalTabTextActive]}>
                  Ghi chú ({lessonNotes.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalTab, lessonTab === 'qna' && styles.modalTabActive]}
                onPress={() => setLessonTab('qna')}
              >
                <Text style={[styles.modalTabText, lessonTab === 'qna' && styles.modalTabTextActive]}>
                  Hỏi đáp ({lessonQnA.length})
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody}>
              {lessonTab === 'content' && (
                <>
                  <View style={styles.videoPlaceholder}>
                    <Play size={44} color="#ffffff" />
                    <Text style={styles.videoPlaceholderText}>Trình phát video bài giảng</Text>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.completeLessonBtn,
                      selectedLesson && completedLessons.has(selectedLesson._id || selectedLesson.id || '') && {
                        backgroundColor: theme.colors.successSoft,
                      },
                    ]}
                    onPress={handleCompleteLesson}
                    disabled={isCompleting}
                  >
                    {isCompleting ? (
                      <ActivityIndicator size="small" color={theme.colors.primary} />
                    ) : (
                      <>
                        <CheckCircle2 size={18} color={theme.colors.success} />
                        <Text style={styles.completeLessonText}>
                          {selectedLesson && completedLessons.has(selectedLesson._id || selectedLesson.id || '')
                            ? 'Đã hoàn thành bài học này'
                            : 'Đánh dấu đã hoàn thành bài học'}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>

                  <Text style={styles.modalSectionLabel}>Nội dung lý thuyết:</Text>
                  <Text style={styles.modalDesc}>
                    {selectedLesson?.description || 'Nội dung lý thuyết và bài tập củng cố được đính kèm trong bài giảng.'}
                  </Text>

                  {selectedLesson?.lesson_notes ? (
                    <View style={styles.notesBox}>
                      <Text style={styles.notesLabel}>Tóm tắt trọng tâm:</Text>
                      <Text style={styles.notesText}>{selectedLesson.lesson_notes}</Text>
                    </View>
                  ) : null}
                </>
              )}

              {lessonTab === 'notes' && (
                <View>
                  <View style={styles.addInputRow}>
                    <TextInput
                      style={styles.addInput}
                      placeholder="Viết ghi chú cá nhân..."
                      placeholderTextColor={theme.colors.textDisabled}
                      value={newNoteContent}
                      onChangeText={setNewNoteContent}
                    />
                    <TouchableOpacity style={styles.addBtn} onPress={handleAddNote}>
                      <Plus size={18} color="#ffffff" />
                    </TouchableOpacity>
                  </View>
                  {lessonNotes.map((note) => (
                    <View key={note._id} style={styles.noteItem}>
                      <FileText size={16} color={theme.colors.primary} style={{ marginTop: 2 }} />
                      <Text style={styles.noteContent}>{note.content}</Text>
                    </View>
                  ))}
                  {lessonNotes.length === 0 && (
                    <Text style={styles.emptyText}>Chưa có ghi chú nào cho bài này.</Text>
                  )}
                </View>
              )}

              {lessonTab === 'qna' && (
                <View>
                  <View style={styles.addInputRow}>
                    <TextInput
                      style={styles.addInput}
                      placeholder="Đặt câu hỏi thảo luận..."
                      placeholderTextColor={theme.colors.textDisabled}
                      value={newQnATitle}
                      onChangeText={setNewQnATitle}
                    />
                    <TouchableOpacity style={styles.addBtn} onPress={handleAddQnA}>
                      <Send size={16} color="#ffffff" />
                    </TouchableOpacity>
                  </View>
                  {lessonQnA.map((q) => (
                    <View key={q._id} style={styles.qnaItem}>
                      <MessageSquare size={16} color={theme.colors.ai} style={{ marginTop: 2 }} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.qnaTitle}>{q.title}</Text>
                        <Text style={styles.qnaAuthor}>{q.author_name}</Text>
                      </View>
                    </View>
                  ))}
                  {lessonQnA.length === 0 && (
                    <Text style={styles.emptyText}>Chưa có câu hỏi thảo luận nào.</Text>
                  )}
                </View>
              )}
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>

      <Modal
        visible={reviewModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setReviewModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.reviewModalBox}>
            <View style={styles.reviewModalHeader}>
              <Text style={styles.reviewModalTitle}>Đánh giá khóa học</Text>
              <TouchableOpacity onPress={() => setReviewModalVisible(false)}>
                <X size={20} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.starPickerRow}>
              {[1, 2, 3, 4, 5].map((st) => (
                <TouchableOpacity key={st} onPress={() => setReviewRating(st)}>
                  <Star
                    size={28}
                    color="#f59e0b"
                    fill={st <= reviewRating ? '#f59e0b' : 'transparent'}
                  />
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={styles.reviewInput}
              placeholder="Chia sẻ cảm nhận của bạn về khóa học..."
              placeholderTextColor={theme.colors.textDisabled}
              multiline
              numberOfLines={4}
              value={reviewContent}
              onChangeText={setReviewContent}
            />

            <TouchableOpacity
              style={styles.reviewSubmitBtn}
              onPress={handleSubmitReview}
              disabled={submittingReview}
            >
              {submittingReview ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.reviewSubmitText}>Gửi đánh giá</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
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
    marginHorizontal: theme.spacing.md,
  },
  scrollContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    paddingBottom: 100,
  },
  heroCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: theme.spacing.sm,
  },
  categoryBadge: {
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.sm,
  },
  categoryBadgeText: {
    color: theme.colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.surfaceSubtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.sm,
  },
  scoreBadgeText: {
    color: theme.colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  courseTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.xs,
  },
  courseDesc: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18,
    marginBottom: theme.spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: theme.spacing.md,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  instructorText: {
    fontSize: 12,
    color: theme.colors.textTertiary,
  },
  instructorHighlight: {
    color: theme.colors.textPrimary,
    fontWeight: '600',
  },
  finalExamBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primarySoft,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
    gap: 12,
  },
  finalExamIconBadge: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.full,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  finalExamTextCol: {
    flex: 1,
  },
  finalExamTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  finalExamSubtitle: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  finalExamBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  addReviewText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  moduleBox: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.sm,
    overflow: 'hidden',
  },
  moduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.md,
  },
  moduleHeaderLeft: {
    flex: 1,
  },
  moduleOrder: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.textTertiary,
  },
  moduleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginTop: 2,
  },
  lessonList: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceSubtle,
  },
  challengeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.sm,
    backgroundColor: theme.colors.warningSoft,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  challengeBarText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.warning,
  },
  lessonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    gap: 12,
  },
  lessonIconWrapper: {
    width: 28,
    height: 28,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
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
    gap: 6,
    marginTop: 4,
  },
  lessonDuration: {
    fontSize: 11,
    color: theme.colors.textTertiary,
  },
  freePreviewBadge: {
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  freePreviewText: {
    fontSize: 10,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  reviewCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.sm,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  reviewAuthor: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  starRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  reviewRatingNum: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  reviewBody: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    lineHeight: 16,
  },
  emptyText: {
    fontSize: 12,
    color: theme.colors.textTertiary,
    fontStyle: 'italic',
    marginVertical: theme.spacing.sm,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bottomPriceCol: {
    flex: 1,
  },
  bottomPriceLabel: {
    fontSize: 11,
    color: theme.colors.textTertiary,
  },
  bottomPriceValue: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  enrollButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
  },
  enrollButtonText: {
    color: theme.colors.primaryForeground,
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  modalLessonTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    flex: 1,
    marginRight: 10,
  },
  modalTabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceSubtle,
  },
  modalTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  modalTabActive: {
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.primary,
  },
  modalTabText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    fontWeight: '600',
  },
  modalTabTextActive: {
    color: theme.colors.primary,
  },
  modalBody: {
    padding: theme.spacing.lg,
  },
  videoPlaceholder: {
    backgroundColor: '#1e293b',
    borderRadius: theme.radius.lg,
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  videoPlaceholderText: {
    color: '#94a3b8',
    fontSize: 13,
    marginTop: 8,
  },
  completeLessonBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: theme.colors.success,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    marginBottom: theme.spacing.md,
  },
  completeLessonText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.success,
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
    backgroundColor: theme.colors.surfaceSubtle,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  notesLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginBottom: 4,
  },
  notesText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  addInputRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: theme.spacing.md,
  },
  addInput: {
    flex: 1,
    backgroundColor: theme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: 12,
    height: 40,
    fontSize: 13,
  },
  addBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteItem: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: theme.colors.surfaceSubtle,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    marginBottom: 8,
  },
  noteContent: {
    flex: 1,
    fontSize: 12,
    color: theme.colors.textPrimary,
    lineHeight: 16,
  },
  qnaItem: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: theme.colors.surfaceSubtle,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    marginBottom: 8,
  },
  qnaTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  qnaAuthor: {
    fontSize: 11,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  reviewModalBox: {
    width: '100%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  reviewModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  reviewModalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  starPickerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginBottom: theme.spacing.md,
  },
  reviewInput: {
    backgroundColor: theme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    height: 90,
    fontSize: 13,
    color: theme.colors.textPrimary,
    textAlignVertical: 'top',
    marginBottom: theme.spacing.md,
  },
  reviewSubmitBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  reviewSubmitText: {
    color: theme.colors.primaryForeground,
    fontSize: 14,
    fontWeight: '600',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
    marginBottom: 10,
  },
  retryButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: theme.radius.md,
  },
  retryButtonText: {
    color: theme.colors.primaryForeground,
    fontWeight: '600',
  },
})
