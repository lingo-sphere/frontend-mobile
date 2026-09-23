// Màn hình chi tiết khóa học, giáo trình bài giảng, ghi chú, hỏi đáp và đánh giá cho ứng dụng di động
import { useState, useEffect } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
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
  Heart,
  Calendar,
  ChevronRight,
  ShoppingBag,
} from 'lucide-react-native'
import {
  useCourseDetailQuery,
  useCourseEnrollmentStatusQuery,
  useUserEnrollments,
} from '@/features/courses/hooks/use.courses.query'
import { courseKeys } from '@/features/courses/keys/course.keys'
import { getQueryClient } from '@/config/query.config'
import {
  courseService,
  type CourseReviewItem,
  type CourseNoteItem,
  type CourseQnAItem,
  type CourseStudySchedule,
} from '@/features/courses/services/course.service'
import { useWishlist } from '@/features/cart/hooks/use.wishlist.query'
import { cartService } from '@/features/cart/services/cart.service'
import { useAuthStore } from '@/features/auth/store/auth.store'
import type { Lesson, CourseModule } from '@/types/api.types'
import { theme } from '@/styles/theme'

export default function CourseDetailScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const params = useLocalSearchParams<{ courseId: string }>()
  const courseId = params.courseId || ''
  const currentUser = useAuthStore((s) => s.user)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  const { data: course, isLoading, isError, refetch } = useCourseDetailQuery(courseId)
  const { isInWishlist, toggleWishlist } = useWishlist()
  const isWishlisted = isInWishlist(courseId)

  const { isEnrolled: checkIsEnrolledByList } = useUserEnrollments(isAuthenticated)
  const isEnrolledInList = checkIsEnrolledByList(courseId) || (course?.slug ? checkIsEnrolledByList(course.slug) : false)

  const { data: enrollmentStatusRes } = useCourseEnrollmentStatusQuery(
    courseId,
    isAuthenticated && !isEnrolledInList
  )

  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({})
  const [isEnrolling, setIsEnrolling] = useState(false)
  const [enrollSuccess, setEnrollSuccess] = useState(false)
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set())

  const isEnrolled =
    isEnrolledInList ||
    Boolean(enrollmentStatusRes?.is_enrolled) ||
    enrollSuccess

  const [reviews, setReviews] = useState<CourseReviewItem[]>([])
  const [reviewModalVisible, setReviewModalVisible] = useState(false)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewContent, setReviewContent] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)

  const [schedule, setSchedule] = useState<CourseStudySchedule | null>(null)
  const [scheduleModalVisible, setScheduleModalVisible] = useState(false)
  const [isReminderEnabled, setIsReminderEnabled] = useState(true)
  const [reminderTime, setReminderTime] = useState('20:00')
  const [selectedDays, setSelectedDays] = useState<string[]>(['T2', 'T4', 'T6'])
  const [isSavingSchedule, setIsSavingSchedule] = useState(false)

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

      courseService.getCourseSchedule(courseId).then((res) => {
        if (res?.schedule) {
          setSchedule(res.schedule)
          setIsReminderEnabled(res.schedule.is_reminder_enabled)
          setReminderTime(res.schedule.reminder_time || '20:00')
          if (res.schedule.reminder_days) {
            setSelectedDays(res.schedule.reminder_days)
          }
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
      const qc = getQueryClient()
      qc.invalidateQueries({ queryKey: courseKeys.enrollments() })
      qc.invalidateQueries({ queryKey: courseKeys.enrollmentStatus(courseId) })
    } catch {
    } finally {
      setIsEnrolling(false)
    }
  }

  const handleOpenLesson = (lesson: Lesson, moduleId: string) => {
    const lesId = lesson._id || lesson.id || ''
    router.push({
      pathname: '/course/[courseId]/learn',
      params: { courseId, lessonId: lesId, moduleId },
    })
  }

  const handleAddToCart = async () => {
    try {
      await cartService.addToCart(courseId)
      Alert.alert('Thành công', 'Đã thêm khóa học vào giỏ hàng!', [
        { text: 'Ở lại', style: 'cancel' },
        { text: 'Xem giỏ hàng', onPress: () => router.push('/cart') },
      ])
    } catch {
      Alert.alert('Lỗi', 'Không thể thêm khóa học vào giỏ hàng.')
    }
  }

  const handleSaveSchedule = async () => {
    setIsSavingSchedule(true)
    try {
      const res = await courseService.updateCourseSchedule(courseId, {
        is_reminder_enabled: isReminderEnabled,
        reminder_time: reminderTime,
        reminder_days: selectedDays,
      })
      if (res?.schedule) setSchedule(res.schedule)
      setScheduleModalVisible(false)
      Alert.alert('Thành công', 'Đã lưu cài đặt lịch học & nhắc nhở!')
    } catch {
      Alert.alert('Lỗi', 'Không thể lưu cài đặt lịch học lúc này.')
    } finally {
      setIsSavingSchedule(false)
    }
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
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="text-sm text-textSecondary mt-2.5">Đang tải nội dung khóa học...</Text>
        </View>
      </SafeAreaView>
    )
  }

  if (isError || !course) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center">
          <Text className="text-base font-semibold text-error mb-2.5">Không thể tải khóa học</Text>
          <TouchableOpacity className="bg-primary px-4 py-2 rounded-lg" onPress={() => refetch()}>
            <Text className="text-primaryForeground font-semibold">Thử lại</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  const modules: CourseModule[] = course.curriculum || course.modules || []
  const isFree = !course.price || course.price === 0
  const formattedPrice = course.price ? course.price.toLocaleString('vi-VN') + ' đ' : 'Miễn phí'

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-6 py-4 bg-surface border-b border-border">
        <TouchableOpacity
          className="p-1"
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text className="text-base font-bold text-textPrimary flex-1 text-center mx-4" numberOfLines={1}>
          {course.title}
        </Text>
        <TouchableOpacity
          onPress={() => toggleWishlist(courseId)}
          className="p-1"
          activeOpacity={0.7}
        >
          <Heart
            size={22}
            color={isWishlisted ? theme.colors.error : theme.colors.textPrimary}
            fill={isWishlisted ? theme.colors.error : 'transparent'}
          />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerClassName="px-6 pt-4 pb-[100px]">
        <View className="bg-surface rounded-2xl p-6 border border-border mb-4">
          <View className="flex-row items-center gap-2 mb-2">
            <View className="bg-primarySoft px-2 py-0.5 rounded-sm">
              <Text className="text-primary text-[11px] font-bold">{course.category || 'TOEIC'}</Text>
            </View>
            {course.target_score ? (
              <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2 py-0.5 rounded-sm">
                <Award size={12} color={theme.colors.primary} />
                <Text className="text-textSecondary text-[11px] font-semibold">Mục tiêu {course.target_score}+</Text>
              </View>
            ) : null}
          </View>

          <Text className="text-xl font-bold text-textPrimary mb-1">{course.title}</Text>
          <Text className="text-[13px] text-textSecondary leading-[18px] mb-4">
            {course.description || 'Chương trình giảng dạy chuyên sâu, tối ưu hóa điểm số.'}
          </Text>

          <View className="flex-row items-center gap-4 mb-4">
            <View className="flex-row items-center gap-1">
              <Star size={16} color="#f59e0b" fill="#f59e0b" />
              <Text className="text-xs text-textSecondary">{course.rating_avg || 5} ({course.rating_count || 0})</Text>
            </View>
            <View className="flex-row items-center gap-1">
              <BookOpen size={16} color={theme.colors.primary} />
              <Text className="text-xs text-textSecondary">{course.total_lessons} bài học</Text>
            </View>
            <View className="flex-row items-center gap-1">
              <Users size={16} color={theme.colors.textSecondary} />
              <Text className="text-xs text-textSecondary">{course.students_count || 0} học viên</Text>
            </View>
          </View>

          {course.instructor_name || course.author_name ? (
            <Text className="text-xs text-textTertiary">
              Giảng viên: <Text className="text-textPrimary font-semibold">{course.instructor_name || course.author_name}</Text>
            </Text>
          ) : null}
        </View>

        <TouchableOpacity
          className="flex-row items-center bg-primarySoft border border-primary rounded-xl p-4 mb-6 gap-3"
          activeOpacity={0.85}
          onPress={() =>
            router.push({
              pathname: '/course/[courseId]/exam',
              params: { courseId, type: 'final-test' },
            })
          }
        >
          <View className="w-11 h-11 rounded-full bg-white items-center justify-center">
            <Award size={24} color={theme.colors.primary} />
          </View>
          <View className="flex-1">
            <Text className="text-sm font-bold text-primary">Bài thi tốt nghiệp kết khóa</Text>
            <Text className="text-[11px] text-textSecondary mt-0.5">Đánh giá tổng quan năng lực và cấp chứng nhận hoàn thành</Text>
          </View>
          <Text className="text-[13px] font-bold text-primary">Vào thi</Text>
        </TouchableOpacity>

        <TouchableOpacity
          className="bg-surface rounded-xl p-4 border border-border flex-row items-center justify-between mb-4"
          activeOpacity={0.8}
          onPress={() => setScheduleModalVisible(true)}
        >
          <View className="flex-row items-center gap-3 flex-1">
            <View className="w-10 h-10 rounded-full bg-primarySoft items-center justify-center">
              <Calendar size={20} color={theme.colors.primary} />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-bold text-textPrimary">Lịch học & Nhắc nhở thông minh</Text>
              <Text className="text-xs text-textSecondary mt-0.5">
                {schedule?.is_reminder_enabled
                  ? `Nhắc lúc ${schedule.reminder_time} (${schedule.reminder_days?.join(', ')})`
                  : 'Cài đặt thời gian và ngày nhắc học'}
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={theme.colors.textTertiary} />
        </TouchableOpacity>

        <View className="flex-row justify-between items-center mb-2 mt-2">
          <Text className="text-base font-bold text-textPrimary">Giáo trình học tập ({modules.length} chương)</Text>
        </View>

        {modules.map((module, mIdx) => {
          const modKey = module._id || module.id || `mod-${mIdx}`
          const isExpanded = expandedModules[modKey] !== false
          const lessons: Lesson[] = module.lessons || []

          return (
            <View key={modKey} className="bg-surface rounded-xl border border-border mb-2 overflow-hidden">
              <TouchableOpacity
                className="flex-row items-center justify-between p-4"
                activeOpacity={0.8}
                onPress={() => toggleModule(modKey)}
              >
                <View className="flex-1">
                  <Text className="text-[11px] font-semibold text-textTertiary">Chương {mIdx + 1}</Text>
                  <Text className="text-sm font-bold text-textPrimary mt-0.5" numberOfLines={1}>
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
                <View className="border-t border-border bg-surfaceSubtle">
                  <TouchableOpacity
                    className="flex-row items-center p-2.5 bg-warningSoft gap-2 border-b border-border"
                    activeOpacity={0.8}
                    onPress={() =>
                      router.push({
                        pathname: '/course/[courseId]/exam',
                        params: { courseId, moduleId: modKey, type: 'challenge' },
                      })
                    }
                  >
                    <Zap size={15} color={theme.colors.warning} />
                    <Text className="text-xs font-bold text-warning">Làm bài thử thách vượt cấp chương</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    className="flex-row items-center p-2.5 bg-indigo-50 gap-2 border-b border-border"
                    activeOpacity={0.8}
                    onPress={() =>
                      router.push({
                        pathname: '/course/[courseId]/exam',
                        params: { courseId, moduleId: modKey, type: 'post-mini' },
                      })
                    }
                  >
                    <Award size={15} color="#4f46e5" />
                    <Text className="text-xs font-bold text-indigo-700">Làm bài Post-mini Test cuối chương</Text>
                  </TouchableOpacity>

                  {lessons.map((lesson, lIdx) => {
                    const lesKey = lesson._id || lesson.id || `les-${lIdx}`
                    const isDone = completedLessons.has(lesKey)

                    return (
                      <TouchableOpacity
                        key={lesKey}
                        className="flex-row items-center p-4 border-b border-border gap-3"
                        activeOpacity={0.7}
                        onPress={() => {
                          if (isEnrolled || lesson.is_free_preview || isFree) {
                            handleOpenLesson(lesson, modKey)
                          } else {
                            Alert.alert(
                              'Khóa học tính phí',
                              'Vui lòng đăng ký hoặc mua khóa học để mở khóa toàn bộ bài giảng.',
                              [
                                { text: 'Đóng', style: 'cancel' },
                                { text: 'Mua ngay', onPress: () => router.push('/cart') },
                              ]
                            )
                          }
                        }}
                      >
                        <View className="w-7 h-7 rounded-full bg-surface items-center justify-center">
                          {isDone ? (
                            <CheckCircle2 size={16} color={theme.colors.success} />
                          ) : lesson.is_free_preview || isEnrolled ? (
                            <Play size={14} color={theme.colors.primary} />
                          ) : (
                            <Lock size={14} color={theme.colors.textDisabled} />
                          )}
                        </View>
                        <View className="flex-1">
                          <Text className="text-[13px] font-semibold text-textPrimary" numberOfLines={1}>
                            {lIdx + 1}. {lesson.title}
                          </Text>
                          <View className="flex-row items-center gap-1.5 mt-1">
                            <Clock size={11} color={theme.colors.textTertiary} />
                            <Text className="text-[11px] text-textTertiary">
                              {Math.round((lesson.duration_seconds || 600) / 60)} phút
                            </Text>
                            {lesson.is_free_preview && (
                              <View className="bg-primarySoft px-1.5 py-0.5 rounded">
                                <Text className="text-[10px] font-semibold text-primary">Học thử</Text>
                              </View>
                            )}
                            {isDone && (
                              <View className="bg-successSoft px-1.5 py-0.5 rounded">
                                <Text className="text-[10px] font-semibold text-success">Đã hoàn thành</Text>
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

        <View className="flex-row justify-between items-center mb-2 mt-2">
          <Text className="text-base font-bold text-textPrimary">Đánh giá từ học viên ({reviews.length})</Text>
          <TouchableOpacity onPress={() => setReviewModalVisible(true)}>
            <Text className="text-[13px] font-semibold text-primary">+ Viết đánh giá</Text>
          </TouchableOpacity>
        </View>

        {reviews.length > 0 ? (
          reviews.slice(0, 3).map((rev) => (
            <View key={rev._id} className="bg-surface rounded-lg p-4 border border-border mb-2">
              <View className="flex-row justify-between items-center mb-1">
                <Text className="text-[13px] font-bold text-textPrimary">{rev.user_name}</Text>
                <View className="flex-row items-center gap-1">
                  <Star size={13} color="#f59e0b" fill="#f59e0b" />
                  <Text className="text-xs font-semibold text-textPrimary">{rev.rating}</Text>
                </View>
              </View>
              <Text className="text-xs text-textSecondary leading-4">{rev.content}</Text>
            </View>
          ))
        ) : (
          <Text className="text-xs text-textTertiary italic my-2">Chưa có đánh giá nào. Hãy là người đầu tiên nhận xét!</Text>
        )}
      </ScrollView>

      <View 
        className="absolute bottom-0 left-0 right-0 bg-surface border-t border-border px-6 pt-3 flex-row items-center justify-between"
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
      >
        <View className="flex-1">
          <Text className="text-[11px] text-textTertiary">
            {isEnrolled ? 'Trạng thái học tập:' : 'Học phí khóa học:'}
          </Text>
          <Text className={`text-base font-bold ${isEnrolled ? 'text-success' : isFree ? 'text-success' : 'text-primary'}`}>
            {isEnrolled ? 'Đã sở hữu khóa học' : formattedPrice}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          {!isFree && !isEnrolled && (
            <TouchableOpacity
              className="bg-primarySoft px-3.5 py-2.5 rounded-lg border border-primary/20 flex-row items-center gap-1"
              onPress={handleAddToCart}
              activeOpacity={0.8}
            >
              <ShoppingBag size={15} color={theme.colors.primary} />
              <Text className="text-primary text-xs font-bold">Thêm giỏ</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            className={`bg-primary px-5 py-2.5 rounded-lg ${isEnrolling ? 'opacity-70' : ''}`}
            onPress={() => {
              if (isEnrolled) {
                router.push({
                  pathname: '/course/[courseId]/learn',
                  params: { courseId },
                })
              } else if (!isFree) {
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
              <Text className="text-primaryForeground text-sm font-semibold">
                {isEnrolled ? 'Tiếp tục học' : isFree ? 'Đăng ký học ngay' : 'Mua ngay'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>



      <Modal
        visible={reviewModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setReviewModalVisible(false)}
      >
        <View className="flex-1 bg-black/50 justify-center items-center p-6">
          <View className="w-full bg-surface rounded-2xl p-6 border border-border">
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-base font-bold text-textPrimary">Đánh giá khóa học</Text>
              <TouchableOpacity onPress={() => setReviewModalVisible(false)}>
                <X size={20} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View className="flex-row justify-center gap-2.5 mb-4">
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
              className="bg-surfaceSubtle border border-border rounded-lg p-4 h-[90px] text-[13px] text-textPrimary mb-4"
              placeholder="Chia sẻ cảm nhận của bạn về khóa học..."
              placeholderTextColor={theme.colors.textDisabled}
              multiline
              numberOfLines={4}
              value={reviewContent}
              onChangeText={setReviewContent}
            />

            <TouchableOpacity
              className="bg-primary rounded-lg py-2.5 items-center"
              onPress={handleSubmitReview}
              disabled={submittingReview}
            >
              {submittingReview ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text className="text-primaryForeground text-sm font-semibold">Gửi đánh giá</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={scheduleModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setScheduleModalVisible(false)}
      >
        <View className="flex-1 bg-black/50 justify-center items-center p-6">
          <View className="w-full bg-surface rounded-2xl p-6 border border-border">
            <View className="flex-row justify-between items-center mb-4">
              <View className="flex-row items-center gap-2">
                <Calendar size={20} color={theme.colors.primary} />
                <Text className="text-base font-bold text-textPrimary">Cài đặt lịch nhắc học</Text>
              </View>
              <TouchableOpacity onPress={() => setScheduleModalVisible(false)}>
                <X size={20} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => setIsReminderEnabled(!isReminderEnabled)}
              className="flex-row justify-between items-center bg-surfaceSubtle p-3 rounded-xl mb-4 border border-border"
            >
              <Text className="text-xs font-semibold text-textPrimary">Bật thông báo nhắc nhở</Text>
              <View
                className={`w-5 h-5 rounded-md items-center justify-center ${
                  isReminderEnabled ? 'bg-primary' : 'bg-surface border border-border'
                }`}
              >
                {isReminderEnabled && <CheckCircle2 size={16} color="#fff" />}
              </View>
            </TouchableOpacity>

            <Text className="text-xs font-semibold text-textSecondary mb-1.5">Giờ nhắc học (HH:mm):</Text>
            <TextInput
              className="bg-surfaceSubtle border border-border rounded-lg px-3 py-2 text-sm text-textPrimary mb-4 font-mono"
              placeholder="VD: 20:00"
              placeholderTextColor={theme.colors.textDisabled}
              value={reminderTime}
              onChangeText={setReminderTime}
            />

            <Text className="text-xs font-semibold text-textSecondary mb-2">Các ngày trong tuần:</Text>
            <View className="flex-row justify-between mb-5">
              {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => {
                const isSelected = selectedDays.includes(d)
                return (
                  <TouchableOpacity
                    key={d}
                    onPress={() => {
                      setSelectedDays((prev) =>
                        isSelected ? prev.filter((x) => x !== d) : [...prev, d]
                      )
                    }}
                    className={`w-9 h-9 rounded-full items-center justify-center border ${
                      isSelected ? 'bg-primary border-primary' : 'bg-surfaceSubtle border-border'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        isSelected ? 'text-white' : 'text-textSecondary'
                      }`}
                    >
                      {d}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>

            <TouchableOpacity
              className="bg-primary rounded-xl py-3 items-center"
              onPress={handleSaveSchedule}
              disabled={isSavingSchedule}
            >
              {isSavingSchedule ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text className="text-primaryForeground text-sm font-semibold">Lưu lịch học</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}
